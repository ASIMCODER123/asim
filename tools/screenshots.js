// Desktop and phone screenshots of any pages, top of page and full length.
// Usage: node tools/screenshots.js <site address> <folder> <name=page> ...
//   e.g. node tools/screenshots.js http://localhost:8000 shots home=index.html poster=poster.html#feel-it
const { launch } = require("./_browser");
const fs = require("fs");
const [base, out, ...pages] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await launch();
  const sizes = { desk: { width: 1440, height: 900, s: 1 }, phone: { width: 390, height: 844, s: 2, m: true } };
  for (const spec of pages) {
    const [name, path] = spec.split("=");
    for (const [k, vp] of Object.entries(sizes)) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.s, isMobile: !!vp.m, hasTouch: !!vp.m });
      const page = await ctx.newPage();
      const errs = [];
      page.on("pageerror", (e) => errs.push(String(e)));
      page.on("console", (m) => { if (m.type() === "error" && !/favicon|api\/checkout/.test(m.text())) errs.push(m.text()); });
      await page.goto(`${base}/${path}`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(2600);
      await page.screenshot({ path: `${out}/${name}-${k}.png` });
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += vp.height * 0.7) { await page.evaluate((yy) => scrollTo(0, yy), y); await page.waitForTimeout(150); }
      await page.waitForTimeout(500);
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(500);
      const sw = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      await page.screenshot({ path: `${out}/${name}-${k}-full.png`, fullPage: true });
      console.log(name, k, "h", h, "sw/iw", sw.join("/"), errs.length ? "ERRORS: " + errs.join(" | ") : "ok");
      await ctx.close();
    }
  }
  await browser.close();
})();
