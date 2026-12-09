const catalog = require("../public/products.json");

function findPoster(slug) {
  return catalog.posters.find((p) => p.slug === slug && !p.hidden) || null;
}

function findZone(id) {
  return catalog.shipping.find((z) => z.id === id) || null;
}

function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return `https://${host}`;
}

async function readRaw(req) {
  const chunks = [];
  for await (const c of req) chunks.push(typeof c === "string" ? Buffer.from(c) : c);
  return Buffer.concat(chunks);
}

module.exports = { catalog, findPoster, findZone, siteUrl, readRaw };
