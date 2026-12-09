// Redraws every poster's share picture (public/img/<slug>-og.jpg, 1200 x 630) in the "Indigo" look, like a
// crop of the home page: the title on the indigo wall, and the print hanging beside it, turned a little in 3D,
// with its shadow falling down and to the right and the vermilion price seal on its corner.
// Needs the local preview running:  node tools/share_images.js http://localhost:8000
const { launch } = require("./_browser");
const path = require("path");
const BASE = process.argv[2] || "http://localhost:8000";
const OUT = path.join(__dirname, "..", "public", "img");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const html = (p, n, size) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Sofia+Sans+Extra+Condensed:wght@600&family=Zen+Kaku+Gothic+New:wght@400;500&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
body{position:relative;width:1200px;height:630px;overflow:hidden;background:#1f3157;color:#f2eee4;font-family:"Zen Kaku Gothic New",sans-serif;-webkit-font-smoothing:antialiased}
.logo{position:absolute;left:72px;top:56px;display:flex;align-items:center;gap:14px}
.logo b{display:grid;place-items:center;width:40px;height:40px;border-radius:4px;background:#b8392a;box-shadow:inset 0 0 0 3px #b8392a,inset 0 0 0 4px rgba(242,238,228,.5);font-weight:500;font-size:21px;line-height:1}
.logo span{font-family:"Sofia Sans Extra Condensed",sans-serif;font-weight:600;font-size:36px;line-height:1;letter-spacing:.06em}
.txt{position:absolute;left:72px;top:136px;bottom:56px;width:560px;display:flex;flex-direction:column;justify-content:center}
.no{font-weight:500;font-size:24px;color:#b3bdd2;font-variant-numeric:tabular-nums}
h1{margin-top:12px;font-family:"Sofia Sans Extra Condensed",sans-serif;font-weight:600;font-size:${p.title.length > 12 ? 120 : 148}px;line-height:.92;letter-spacing:.003em}
.meta{margin-top:28px;font-size:22px;color:#b3bdd2}
.sheet{position:absolute;left:688px;top:118px;width:400px;height:400px;background:#fbfaf6;box-shadow:28px 40px 36px -8px rgba(8,14,34,.6);transform:perspective(1100px) rotateY(-18deg) rotateX(3deg) rotateZ(-1.2deg)}
.sheet img{display:block;width:100%;height:100%;object-fit:cover}
.seal{position:absolute;left:1020px;top:82px;display:grid;place-content:center;width:104px;height:104px;border-radius:4px;background:#b8392a;box-shadow:inset 0 0 0 4px #b8392a,inset 0 0 0 5px rgba(242,238,228,.5);transform:rotate(-6deg);text-align:center;line-height:1.15}
.seal b{display:block;font-weight:500;font-size:24px;font-variant-numeric:tabular-nums}
.seal span{display:block;font-size:15px}
</style></head><body>
<div class="logo"><b lang="ja">紙</b><span>KAMI</span></div>
<div class="txt">
  <p class="no">${p.no ? `No. ${esc(p.no)} of ${n}` : "KAMI print"}</p>
  <h1>${esc(p.title)}</h1>
  <p class="meta">${esc(size.label)} print, made to order</p>
</div>
<div class="sheet"><img src="${BASE}/img/${esc(p.slug)}.webp" alt=""></div>
<div class="seal"><b>A$${size.price}</b><span>each</span></div>
</body></html>`;

(async () => {
  const data = await (await fetch(`${BASE}/products.json`)).json();
  const visible = data.posters.filter((p) => !p.hidden);
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const p of data.posters) {
    await page.setContent(html(p, visible.length, data.size), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const fonts = await page.evaluate(() => document.fonts.check('600 40px "Sofia Sans Extra Condensed"'));
    if (!fonts) console.warn(`${p.slug}: the headline font didn't load, so this picture uses a stand-in font.`);
    await page.screenshot({ path: path.join(OUT, `${p.slug}-og.jpg`), type: "jpeg", quality: 86 });
  }
  await browser.close();
  console.log("share images:", data.posters.length);
})();
