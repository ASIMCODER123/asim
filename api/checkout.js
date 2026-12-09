const { catalog, findPoster, findZone, siteUrl, readRaw } = require("./_shared");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return res.status(503).json({ error: "The shop opens very soon. Checkout isn't switched on yet, please check back shortly." });
  }

  let body = {};
  try { body = JSON.parse((await readRaw(req)).toString() || "{}"); } catch {}
  const poster = findPoster(body.slug);
  const zone = findZone(body.ship);
  if (!poster || !zone) return res.status(400).json({ error: "That print or shipping option isn't available." });
  const size = catalog.size;

  const base = siteUrl(req);
  const f = new URLSearchParams();
  f.set("mode", "payment");
  f.set("success_url", `${base}/thanks.html?session_id={CHECKOUT_SESSION_ID}`);
  f.set("cancel_url", `${base}/poster.html#${poster.slug}`);
  f.set("line_items[0][quantity]", "1");
  f.set("line_items[0][price_data][currency]", catalog.currency);
  f.set("line_items[0][price_data][unit_amount]", String(Math.round(size.price * 100)));
  f.set("line_items[0][price_data][product_data][name]", `${poster.title} print (${size.label})`);
  f.set("line_items[0][price_data][product_data][description]", poster.quote);
  f.set("line_items[0][price_data][product_data][images][0]", `${base}/img/${poster.slug}-sm.jpg`);
  // Only addresses in the chosen zone can be entered, so the shipping price always matches.
  zone.countries.forEach((c, i) => f.set(`shipping_address_collection[allowed_countries][${i}]`, c));
  f.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
  f.set("shipping_options[0][shipping_rate_data][display_name]", `${zone.price ? "Shipping" : "Free shipping"} (${zone.note.replace(/^Free · /, "")})`);
  f.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(Math.round(zone.price * 100)));
  f.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", catalog.currency);
  f.set("phone_number_collection[enabled]", "true");
  f.set("metadata[slug]", poster.slug);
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
