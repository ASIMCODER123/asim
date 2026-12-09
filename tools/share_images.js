// Redraws every poster's share image (public/img/<slug>-og.jpg, 1200x630) in the Manga look:
// the print in one panel, the title in a narration box on dot shading, and the yellow price burst.
// Needs the local preview running:  node tools/share_images.js http://localhost:8000
const { launch } = require("./_browser");
const path = require("path");
const BASE = process.argv[2] || "http://localhost:8000";
const OUT = path.join(__dirname, "..", "public", "img");

const html = (p, n, price) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Zen+Kaku+Gothic+New:wght@700;900&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#fff;font-family:"Zen Kaku Gothic New",sans-serif;display:grid;grid-template-columns:574px 1fr;gap:16px;padding:16px;overflow:hidden}
.art{border:4px solid #000;overflow:hidden}
.art img{width:100%;height:100%;object-fit:cover}
.r{position:relative;border:4px solid #000;overflow:hidden;background:radial-gradient(circle,rgba(0,0,0,.55) 18%,transparent 21%) 0 0/7px 7px,#fff;display:flex;flex-direction:column;justify-content:center;padding:40px}
.logo{position:absolute;left:36px;top:30px;display:flex;align-items:center;gap:12px;font-family:"Dela Gothic One";font-size:34px;background:#fff;padding:4px 10px 4px 4px;border:3px solid #000}
.logo b{display:grid;place-items:center;width:40px;height:40px;background:#000;color:#ffd60a;font-family:"Zen Kaku Gothic New";font-weight:900;font-size:22px}
.narr{background:#fff;border:4px solid #000;box-shadow:8px 8px 0 #000;padding:22px 26px 26px;margin-top:40px}
.narr p{font-weight:900;font-size:20px;margin-bottom:6px}
.narr h1{font-family:"Dela Gothic One";font-weight:400;font-size:${p.title.length > 14 ? 50 : 62}px;line-height:1.05}
.burst{position:absolute;right:26px;bottom:22px;width:150px;height:150px;display:grid;place-items:center;transform:rotate(-8deg)}
.burst::before,.burst::after{content:"";position:absolute;clip-path:polygon(50% 0%,58.9% 11%,71.7% 5%,74.9% 18.7%,89.1% 18.8%,86% 32.6%,98.7% 38.9%,90% 50%,98.7% 61.1%,86% 67.4%,89.1% 81.2%,74.9% 81.3%,71.7% 95%,58.9% 89%,50% 100%,41.1% 89%,28.3% 95%,25.1% 81.3%,10.9% 81.2%,14% 67.4%,1.3% 61.1%,10% 50%,1.3% 38.9%,14% 32.6%,10.9% 18.8%,25.1% 18.7%,28.3% 5%,41.1% 11%)}
.burst::before{inset:0;background:#000}.burst::after{inset:6px;background:#ffd60a}
.burst span{position:relative;z-index:1;font-family:"Dela Gothic One";font-size:32px}
</style></head><body>
<div class="art"><img src="${BASE}/img/${p.slug}.webp"></div>
<div class="r"><div class="logo"><b>紙</b>KAMI</div><div class="narr"><p>${p.no ? "No. " + p.no + " of " + n : "KAMI print"}</p><h1>${p.title}</h1></div><div class="burst"><span>A$${price}</span></div></div>
</body></html>`;

(async () => {
  const data = await (await fetch(`${BASE}/products.json`)).json();
  const visible = data.posters.filter((p) => !p.hidden);
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const p of data.posters) {
    await page.setContent(html(p, visible.length, data.size.price), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, `${p.slug}-og.jpg`), type: "jpeg", quality: 86 });
  }
  await browser.close();
  console.log("share images:", data.posters.length);
})();
