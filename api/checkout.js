const { catalog, findPoster, findZone, siteUrl, readRaw } = require("./_shared");

// The most of one print, and the most different prints, that one order can hold.
const MAX_QTY = 10;
const MAX_LINES = 20;

// A basket from the new site ({ items: [{ slug, qty }], ship }) or one print ({ slug, ship }).
// Returns [{ poster, qty }], or null if anything in it isn't for sale.
function readItems(body) {
  const raw = Array.isArray(body.items) ? body.items : body.slug ? [{ slug: body.slug, qty: 1 }] : [];
  if (!raw.length || raw.length > MAX_LINES) return null;
  const lines = new Map();
  for (const it of raw) {
    const poster = findPoster(it && it.slug);
    const qty = Number(it && it.qty);
    if (!poster || !Number.isInteger(qty) || qty < 1) return null;
    const total = (lines.has(poster.slug) ? lines.get(poster.slug).qty : 0) + qty;
    if (total > MAX_QTY) return null;
    lines.set(poster.slug, { poster, qty: total });
  }
  return [...lines.values()];
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return res.status(503).json({ error: "The shop opens very soon. Checkout isn't switched on yet, please check back shortly." });
  }

  let body = {};
  try { body = JSON.parse((await readRaw(req)).toString() || "{}"); } catch {}
  const items = readItems(body);
  const zone = findZone(body.ship);
  if (!items || !zone) return res.status(400).json({ error: "That print or shipping option isn't available." });
  const size = catalog.size;
  // What to print, for the webhook: "slug:qty,slug:qty". Stripe keeps up to 500 characters.
  const list = items.map(({ poster, qty }) => `${poster.slug}:${qty}`).join(",");
  if (list.length > 500) return res.status(400).json({ error: "That's too many different prints for one order. Please split it into two." });

  const base = siteUrl(req);
  const f = new URLSearchParams();
  f.set("mode", "payment");
  f.set("success_url", `${base}/thanks.html?session_id={CHECKOUT_SESSION_ID}`);
  // Leaving checkout goes back to the basket, or to the print it was started from.
  f.set("cancel_url", Array.isArray(body.items) ? `${base}/#basket` : `${base}/poster.html#${items[0].poster.slug}`);
  items.forEach(({ poster, qty }, i) => {
    const li = `line_items[${i}]`;
    f.set(`${li}[quantity]`, String(qty));
    f.set(`${li}[price_data][currency]`, catalog.currency);
    f.set(`${li}[price_data][unit_amount]`, String(Math.round(size.price * 100)));
    f.set(`${li}[price_data][product_data][name]`, `${poster.title} print (${size.label})`);
    f.set(`${li}[price_data][product_data][description]`, poster.quote);
    f.set(`${li}[price_data][product_data][images][0]`, `${base}/img/${poster.slug}-sm.jpg`);
  });
  // Only addresses in the chosen zone can be entered, so the shipping price always matches.
  // One shipping fee covers the whole order, however many prints are in it.
  zone.countries.forEach((c, i) => f.set(`shipping_address_collection[allowed_countries][${i}]`, c));
  f.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
  f.set("shipping_options[0][shipping_rate_data][display_name]", `${zone.price ? "Shipping" : "Free shipping"} (${zone.note.replace(/^Free · /, "")})`);
  f.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(Math.round(zone.price * 100)));
  f.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", catalog.currency);
  f.set("phone_number_collection[enabled]", "true");
  f.set("metadata[items]", list);
  f.set("metadata[ship]", zone.id);

  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: f,
  });
  const j = await r.json();
  if (!r.ok) {
    console.error("stripe checkout error", j.error && j.error.message);
    return res.status(502).json({ error: "Checkout is having a moment. Please try again." });
  }
  res.status(200).json({ url: j.url });
};
