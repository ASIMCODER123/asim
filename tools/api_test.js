// Checks for the payment code: api/checkout.js (starts a Stripe checkout) and api/stripe-webhook.js
// (turns a paid order into a Gelato order). It calls them with made-up requests and a fake fetch,
// so it needs no keys, no network and no npm packages:
//   node tools/api_test.js
// Prints, prices and shipping come from public/products.json, so the checks still fit after the catalog changes.
const crypto = require("crypto");
const path = require("path");

for (const k of ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "GELATO_API_KEY", "GELATO_ORDER_TYPE", "SITE_URL"]) delete process.env[k];
const api = path.join(__dirname, "..", "api");
const checkout = require(path.join(api, "checkout.js"));
const webhook = require(path.join(api, "stripe-webhook.js"));
const { catalog } = require(path.join(api, "_shared.js"));

let pass = 0, fail = 0;
const ok = (cond, name, extra = "") => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  (" + extra + ")" : ""}`); };

// The fake fetch keeps what would have gone to Stripe or Gelato, and answers with `reply`.
let sent = [];
let reply = {};
global.fetch = async (url, opts) => {
  sent.push({ url, body: String(opts.body) });
  return { ok: reply.ok, status: reply.status, json: async () => reply.body, text: async () => JSON.stringify(reply.body) };
};
const answer = (status, body) => { reply = { ok: status < 400, status, body }; };

const HOST = "kami.example";
const request = (body, headers = {}) => {
  const buf = Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
  return { method: "POST", headers: { host: HOST, ...headers }, async *[Symbol.asyncIterator]() { yield buf; } };
};
// Calls a function with its own logging muted, and returns { code, out }.
async function call(fn, body, headers) {
  const res = { code: 0, out: null };
  res.status = (c) => { res.code = c; return res; };
  res.json = res.send = (o) => { res.out = o; return res; };
  res.end = () => res;
  const keep = [console.log, console.error, console.warn];
  console.log = console.error = console.warn = () => {};
  try { await fn(request(body, headers), res); } finally { [console.log, console.error, console.warn] = keep; }
  return res;
}
const lastForm = () => new URLSearchParams(sent[sent.length - 1].body);
const countries = (f) => [...f.entries()].filter(([k]) => k.startsWith("shipping_address_collection[allowed_countries]")).map(([, v]) => v);

const shown = catalog.posters.filter((p) => !p.hidden);
// The hidden-print checks need a hidden print. When the catalog has none, a made-up one is added to it
// in memory only (the API code reads this same object), so those checks always run.
let hidden = catalog.posters.find((p) => p.hidden);
if (!hidden) catalog.posters.push(hidden = { slug: "test-hidden-print", no: "00", title: "Test", quote: "Test", hidden: true });
const [a, b] = shown;
const cents = (n) => String(Math.round(n * 100));
const au = catalog.shipping.find((z) => z.id === "au");
const world = catalog.shipping.find((z) => z.id === "world");

(async () => {
  // ---------- checkout.js ----------
  let r = await call(checkout, { slug: a.slug, ship: "au" });
  ok(r.code === 503 && /isn't switched on/.test(r.out.error), "without a Stripe key, checkout says it isn't switched on yet");

  process.env.STRIPE_SECRET_KEY = "not-a-real-key";
  answer(200, { url: "https://checkout.example/session" });

  sent = []; r = await call(checkout, { slug: a.slug, ship: "au" });
  let f = sent.length && lastForm();
  ok(r.code === 200 && r.out.url === "https://checkout.example/session", "one print (Buy now): checkout starts");
  ok(f && f.get("line_items[0][quantity]") === "1" && !f.has("line_items[1][quantity]"), "one print: one line, quantity 1");
  ok(f && f.get("cancel_url") === `https://${HOST}/poster.html#${a.slug}`, "one print: leaving checkout goes back to the print");
  ok(f && f.get("success_url") === `https://${HOST}/thanks.html?session_id={CHECKOUT_SESSION_ID}`, "paying goes to the thanks page");
  ok(f && f.get("metadata[items]") === `${a.slug}:1` && f.get("metadata[ship]") === "au", "one print: the order list is saved with the payment");
  ok(f && f.get("shipping_options[0][shipping_rate_data][fixed_amount][amount]") === cents(au.price), "Australia: shipping price from products.json");
  ok(f && countries(f).join() === au.countries.join(), "Australia: only Australian addresses");

  sent = []; r = await call(checkout, { items: [{ slug: a.slug, qty: 2 }, { slug: b.slug, qty: 1 }], ship: "world" });
  f = sent.length && lastForm();
  ok(r.code === 200, "basket: checkout starts");
  ok(f && f.get("line_items[0][quantity]") === "2" && f.get("line_items[1][quantity]") === "1", "basket: one line per print, with its quantity");
  ok(f && f.get("line_items[1][price_data][product_data][name]") === `${b.title} print (${catalog.size.label})`, "basket: lines are named after the prints");
  ok(f && f.get("line_items[0][price_data][unit_amount]") === cents(catalog.size.price) && f.get("line_items[0][price_data][currency]") === catalog.currency, "basket: each print costs the price in products.json");
  ok(f && f.get("shipping_options[0][shipping_rate_data][fixed_amount][amount]") === cents(world.price) && !f.has("shipping_options[1][shipping_rate_data][type]"), "rest of the world: one shipping fee for the whole order");
  ok(f && !countries(f).includes("AU") && countries(f).length === world.countries.length, "rest of the world: no Australian addresses");
  ok(f && f.get("metadata[items]") === `${a.slug}:2,${b.slug}:1`, "basket: the order list is saved with the payment");
  ok(f && f.get("cancel_url") === `https://${HOST}/#basket`, "basket: leaving checkout goes back to the basket");

  sent = []; r = await call(checkout, { items: [{ slug: a.slug, qty: 6 }, { slug: a.slug, qty: 4 }], ship: "au" });
  f = sent.length && lastForm();
  ok(r.code === 200 && f.get("line_items[0][quantity]") === "10" && !f.has("line_items[1][quantity]"), "the same print twice is merged into one line");

  sent = [];
  const refused = [
    ["11 of one print", { items: [{ slug: a.slug, qty: 6 }, { slug: a.slug, qty: 5 }], ship: "au" }],
    ["an unknown print", { items: [{ slug: "no-such-print", qty: 1 }], ship: "au" }],
    ["quantity 0", { items: [{ slug: a.slug, qty: 0 }], ship: "au" }],
    ["quantity 1.5", { items: [{ slug: a.slug, qty: 1.5 }], ship: "au" }],
    ["an empty basket", { items: [], ship: "au" }],
    ["an unknown shipping zone", { items: [{ slug: a.slug, qty: 1 }], ship: "moon" }],
    ["a body that isn't JSON", "{oops"],
  ];
  refused.push(["a hidden print", { items: [{ slug: hidden.slug, qty: 1 }], ship: "au" }]);
  for (const [name, body] of refused) { r = await call(checkout, body); ok(r.code === 400 && typeof r.out.error === "string", `refuses ${name}`); }
  ok(sent.length === 0, "nothing refused reaches Stripe");

  answer(400, { error: { message: "No such thing" } });
  r = await call(checkout, { slug: a.slug, ship: "au" });
  ok(r.code === 502 && typeof r.out.error === "string", "a Stripe error becomes a short message");

  // ---------- stripe-webhook.js ----------
  const secret = "not-a-real-signing-secret";
  process.env.STRIPE_WEBHOOK_SECRET = secret;
  process.env.GELATO_API_KEY = "not-a-real-key";
  answer(200, { id: "order-1" });
  const sign = (raw) => {
    const t = Math.floor(Date.now() / 1000);
    return `t=${t},v1=${crypto.createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex")}`;
  };
  const paid = (metadata, extra = {}) => JSON.stringify({ type: "checkout.session.completed", data: { object: {
    id: "cs_test_1", payment_status: "paid", metadata,
    customer_details: { email: "buyer@example.com", name: "Sam Lee Buyer", phone: "+61400000000", address: { line1: "1 Test St", city: "Sydney", state: "NSW", postal_code: "2000", country: "AU" } },
    ...extra,
  } } });
  const deliver = (raw, signature = sign(raw)) => call(webhook, raw, { "stripe-signature": signature });

  sent = []; r = await deliver(paid({ items: `${a.slug}:2,${b.slug}:1`, ship: "au" }));
  const order = sent.length ? JSON.parse(sent[0].body) : null;
  ok(r.code === 200 && order && sent[0].url === "https://order.gelatoapis.com/v4/orders", "a paid basket becomes a Gelato order");
  ok(order && order.items.length === 2 && order.items[0].quantity === 2 && order.items[1].quantity === 1, "the order has one item per print, with its quantity");
  ok(order && order.items[1].files[0].url === `https://${HOST}/print/327963e66b2dab89/${b.slug}.jpg`, "each item points at its full-size print file");
  ok(order && order.items.every((it) => it.productUid === catalog.size.gelatoUid), "each item is the 30 × 30 cm print from products.json");
  ok(order && order.items[0].itemReferenceId === "cs_test_1-1" && order.items[1].itemReferenceId === "cs_test_1-2", "items are numbered after the payment");
  ok(order && order.orderType === "draft", "orders are drafts unless GELATO_ORDER_TYPE is order");
  ok(order && order.shippingAddress.firstName === "Sam" && order.shippingAddress.lastName === "Lee Buyer" && order.shippingAddress.postCode === "2000", "the buyer's name and address are passed on");

  sent = []; r = await deliver(paid({ slug: b.slug, ship: "au" }));
  const old = sent.length ? JSON.parse(sent[0].body) : null;
  ok(r.code === 200 && old && old.items.length === 1 && old.items[0].quantity === 1 && old.items[0].files[0].url.endsWith(`/${b.slug}.jpg`), "a one-print payment from before baskets still gets printed");

  sent = []; r = await deliver(paid({ items: `${hidden.slug}:1` }));
  ok(r.code === 200 && sent.length === 1, "a print hidden after it was paid for still gets printed");

  sent = []; r = await deliver(paid({ items: `${a.slug}:2,no-such-print:1` }));
  ok(r.code === 200 && r.out.error && sent.length === 0, "an order with an unknown print is logged and not sent");

  sent = []; r = await deliver(paid({ items: `${a.slug}:1` }, { payment_status: "unpaid" }));
  ok(r.code === 200 && sent.length === 0, "an unpaid checkout is not sent");

  sent = []; r = await deliver(paid({ items: `${a.slug}:1` }), "t=1,v1=0000");
  ok(r.code === 400 && sent.length === 0, "a message without Stripe's signature is refused");

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
