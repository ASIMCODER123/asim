const crypto = require("crypto");
const { catalog, findPoster, siteUrl, readRaw } = require("./_shared");

const PRINT_DIR = "/print/327963e66b2dab89";

function verify(raw, header, secret) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=")).filter((p) => p.length === 2 && p[0] === "t").map((p) => [p[0], p[1]]));
  const sigs = header.split(",").filter((kv) => kv.startsWith("v1=")).map((kv) => kv.slice(3));
  const t = parts.t;
  if (!t || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex");
  return sigs.some((s) => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  const raw = (await readRaw(req)).toString("utf8");
  if (!verify(raw, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET)) {
    return res.status(400).send("bad signature");
  }
  const event = JSON.parse(raw);
  if (event.type !== "checkout.session.completed") return res.status(200).json({ ignored: event.type });

  const s = event.data.object;
  if (s.payment_status !== "paid") return res.status(200).json({ ignored: "unpaid" });
  const poster = findPoster(s.metadata && s.metadata.slug);
  const item = poster ? { poster, size: catalog.size } : null;
  if (!item) {
    console.error("order with unknown item", s.id, s.metadata);
    return res.status(200).json({ error: "unknown item" });
  }
  if (!process.env.GELATO_API_KEY) {
    console.error("GELATO_API_KEY missing: order not sent to printer", s.id);
    return res.status(500).json({ error: "printer not configured" });
  }

  const ship = (s.collected_information && s.collected_information.shipping_details) || s.shipping_details || {};
  const addr = ship.address || (s.customer_details && s.customer_details.address) || {};
  const fullName = (ship.name || (s.customer_details && s.customer_details.name) || "Customer").trim();
  const [firstName, ...rest] = fullName.split(/\s+/);

  const order = {
    orderType: process.env.GELATO_ORDER_TYPE === "order" ? "order" : "draft",
    orderReferenceId: s.id,
    customerReferenceId: (s.customer_details && s.customer_details.email) || s.id,
    currency: "AUD",
    items: [{
      itemReferenceId: `${s.id}-1`,
      productUid: item.size.gelatoUid,
      files: [{ type: "default", url: `${siteUrl(req)}${PRINT_DIR}/${item.poster.slug}.jpg` }],
      quantity: 1,
    }],
    shipmentMethodUid: "normal",
    shippingAddress: {
      firstName: firstName || "Customer",
      lastName: rest.join(" ") || "-",
      addressLine1: addr.line1 || "",
      addressLine2: addr.line2 || "",
      city: addr.city || "",
      state: addr.state || "",
      postCode: addr.postal_code || "",
      country: addr.country || "AU",
      email: (s.customer_details && s.customer_details.email) || "",
      phone: (s.customer_details && s.customer_details.phone) || "",
    },
  };

  const r = await fetch("https://order.gelatoapis.com/v4/orders", {
    method: "POST",
    headers: { "X-API-KEY": process.env.GELATO_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
  const text = await r.text();
  if (!r.ok) {
    console.error("gelato order failed", r.status, text.slice(0, 500));
    return res.status(500).json({ error: "printer rejected order" });
  }
  console.log("gelato order created", s.id, text.slice(0, 200));
  res.status(200).json({ ok: true });
};
