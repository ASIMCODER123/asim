// Automatic checks for the store in its "Manga" look. Start the preview first (python3 tools/serve.py), then:
//   node tools/manga_test.js http://localhost:8000
// Counts and prices come from public/products.json, so the checks still fit after the catalog changes.
const { launch } = require("./_browser");
const BASE = process.argv[2] || "http://localhost:8000";
let pass = 0, fail = 0;
const ok = (cond, name, extra = "") => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  (" + extra + ")" : ""}`); };
const YELLOW = "rgb(255, 214, 10)";

(async () => {
  const browser = await launch();
  const data = await (await fetch(`${BASE}/products.json`)).json();
  const visible = data.posters.filter((p) => !p.hidden);
  const n = visible.length;
  const wideCount = (4 - (n % 4)) % 4 || 4;
  const price = data.size.price;
  const world = data.shipping.find((z) => z.id === "world");
  const sample = visible.find((p) => p.slug === "feel-it") || visible[Math.min(6, n - 1)];
  const phoneSample = (visible.find((p) => p.slug === "gods-plan") || visible[1] || visible[0]).slug;
  const open = async (path, opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error" && !/favicon|api\/checkout|501|405/.test(m.text())) errors.push(m.text()); });
    await page.goto(`${BASE}/${path}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    return { ctx, page, errors };
  };
  const anim = (page, sel) => page.$eval(sel, (el) => getComputedStyle(el).animationName);

  // ---------- Home, desktop ----------
  {
    const { ctx, page, errors } = await open("index.html");
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.documentElement.classList.contains("stamp")), "first page of a visit plays the opening");
    ok((await anim(page, ".p1")) === "ink" && (await anim(page, ".p3")) === "ink", "opening panels ink in", await anim(page, ".p2"));
    ok((await anim(page, ".p3 .sfx")).includes("slam"), "the ドン sound effect slams in");
    ok((await page.$$("#grid .pn")).length === n, `grid shows all ${n} prints`);
    const wide = await page.$$eval("#grid .pn.wide", (els) => els.map((el) => el.querySelector(".bubble") && el.querySelector(".bubble").textContent.length > 20));
    ok(wide.length === wideCount && wide.every(Boolean), "wide panels show their quote in a speech bubble", String(wide.length));
    ok(await page.$$eval("#grid .pn > a", (as) => as.every((a) => /^poster\.html#[a-z-]+$/.test(a.getAttribute("href")))), "every panel opens its poster page");
    const hidden = await page.$eval("#grid .pn", (el) => getComputedStyle(el).opacity);
    ok(hidden === "0", "panels wait below the fold", "opacity " + hidden);
    await page.locator("#grid").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1800);
    ok(await page.$eval("#grid", (el) => el.classList.contains("in")), "panels ink in when the page reaches them");
    ok(await page.$$eval("#grid .pn", (els) => els.every((el) => getComputedStyle(el).opacity === "1")), "and all of them end fully visible");
    const rows = await page.$$eval("#grid .pn", (els) => {
      const tops = new Map();
      els.forEach((el) => { const r = el.getBoundingClientRect(); const t = Math.round(r.top); tops.set(t, (tops.get(t) || 0) + r.width); });
      const gw = document.getElementById("grid").getBoundingClientRect().width;
      return [...tops.values()].map((w) => Math.round((w / gw) * 100));
    });
    ok(rows.length === (n + wideCount) / 4 && rows.every((w) => w > 95), "panels fill whole rows", rows.join(", "));
    const pn = page.locator("#grid .pn").nth(1);
    await pn.hover();
    await page.waitForTimeout(350);
    const hov = await pn.evaluate((el) => [getComputedStyle(el.querySelector(".cap")).backgroundColor, getComputedStyle(el.querySelector(".pic"), "::before").opacity, getComputedStyle(el).transform]);
    // Yellow is kept for price and buying, so the caption stays paper under the pointer.
    ok(hov[0] !== YELLOW, "caption stays paper under the pointer", hov[0]);
    ok(hov[1] === "1", "speed lines burst around the picture", hov[1]);
    ok(/matrix\(1, 0, 0, 1, -3, -3\)/.test(hov[2]), "the panel lifts off the page", hov[2]);
    await page.locator(".strip").scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    ok(await page.$eval(".strip", (el) => el.classList.contains("in") && getComputedStyle(el).opacity === "1"), "how-it-works panels ink in");
    await page.locator(".duo").scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    ok(await page.$eval(".duo", (el) => el.classList.contains("in") && getComputedStyle(el).opacity === "1"), "about panels ink in");
    await page.locator(".qs summary").first().click();
    ok(await page.$eval(".qs details", (el) => el.open), "shipping questions open");
    ok((await page.evaluate(() => document.documentElement.scrollWidth)) === 1440, "no sideways scrolling on desktop");
    ok(errors.length === 0, "home has no script errors", errors.join(" | "));
    await ctx.close();
  }

  // ---------- Poster page, desktop ----------
  {
    const { ctx, page, errors } = await open(`poster.html#${sample.slug}`);
    await page.waitForTimeout(900);
    ok((await page.textContent("#p-title")) === sample.title, "poster page shows the print's title");
    ok((await page.textContent("#p-no")) === `No. ${sample.no} of ${n}`, "and its number");
    ok((await page.textContent("#p-quote")) === sample.quote, "and its quote in a speech bubble");
    ok((await page.textContent("#p-price")) === `A$${price}`, `price starts at A$${price} with free Australian shipping`);
    await page.locator('.opt[data-id="world"]').click();
    await page.waitForTimeout(600);
    ok((await page.textContent("#p-price")) === `A$${price + world.price}`, `choosing rest of the world adds A$${world.price}`);
    ok((await page.getAttribute('.opt[data-id="world"]', "aria-checked")) === "true", "and marks that choice");
    await page.locator('.opt[data-id="world"]').press("ArrowUp");
    await page.waitForTimeout(600);
    ok((await page.getAttribute('.opt[data-id="au"]', "aria-checked")) === "true", "arrow keys move the shipping choice");
    const st = await page.locator("#stage").boundingBox();
    await page.mouse.move(st.x + st.width * 0.3, st.y + st.height * 0.4);
    await page.waitForTimeout(500);
    const z = await page.$eval("#stage", (el) => [el.classList.contains("zoom"), getComputedStyle(el.querySelector("img")).transform]);
    ok(z[0] && /matrix\(2\.2/.test(z[1]), "print zooms under the pointer", z[1]);
    await page.mouse.move(1400, 880);
    await page.locator("#p-buy").click();
    await page.waitForSelector("#p-msg.show", { timeout: 4000 }).catch(() => {});
    ok(await page.$eval("#p-msg", (el) => el.classList.contains("show") && el.textContent.length > 10), "buy shows a clear message when checkout is off");
    ok((await page.getAttribute("#p-buy", "aria-busy")) === null, "buy button is ready again");
    ok((await page.$$("#more .pn")).length === 4, "four more prints under the poster");
    const first = page.locator("#more .pn > a").first();
    const slug = (await first.getAttribute("href")).split("#")[1];
    await first.click();
    await page.waitForTimeout(1000);
    ok(page.url().endsWith("#" + slug), "more prints switch the page in place", slug);
    ok((await page.textContent("#p-title")) !== sample.title, "and show the new print");
    ok(errors.length === 0, "poster page has no script errors", errors.join(" | "));
    await ctx.close();
  }

  // ---------- Thank-you and not-found pages ----------
  for (const [path, text, extra] of [["thanks.html", "Order received", ".burst"], ["404.html", "Page not found", ".sfx.quiet"]]) {
    const { ctx, page, errors } = await open(path);
    await page.waitForTimeout(1500);
    ok((await page.textContent("h1")).includes(text), `${path} says "${text}"`);
    ok(await page.$eval(extra, (el) => getComputedStyle(el).opacity !== "0"), `${path} shows its ${extra === ".burst" ? "thank-you burst" : "シーン sound effect"}`);
    ok(errors.length === 0, `${path} has no script errors`, errors.join(" | "));
    await ctx.close();
  }

  // ---------- Phones ----------
  for (const path of ["index.html", `poster.html#${phoneSample}`, "thanks.html", "404.html"]) {
    const { ctx, page } = await open(path, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await page.waitForTimeout(500);
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    ok(w[0] === 390 && w[1] === 390, `no sideways scrolling on a phone: ${path}`, w.join("/"));
    if (path === "index.html") {
      ok(await page.$eval(".top nav", (el) => getComputedStyle(el).display === "none"), "phone header keeps just the logo and one button");
      const st = await page.$eval("#grid .pn.wide", (el) => [el.querySelector(".pic").getBoundingClientRect().bottom, el.querySelector(".say").getBoundingClientRect().top]);
      ok(st[1] >= st[0] - 1, "on a phone the speech bubble sits under its picture", st.map(Math.round).join(" / "));
    }
    await ctx.close();
  }

  // ---------- Reduced motion ----------
  {
    const { ctx, page } = await open("index.html", { reducedMotion: "reduce" });
    await page.waitForTimeout(300);
    ok((await anim(page, ".p1")) === "none" && (await anim(page, ".p3 .sfx")) === "none", "reduced motion: no opening animation");
    ok(await page.$eval("#grid .pn", (el) => getComputedStyle(el).opacity === "1"), "reduced motion: panels already in place");
    ok(await page.$eval(".strip", (el) => getComputedStyle(el).opacity === "1"), "reduced motion: how-it-works already in place");
    await ctx.close();
  }

  // ---------- If motion.js never loads, nothing stays hidden ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.route("**/motion.js", (r) => r.abort());
    await page.goto(`${BASE}/index.html`, { waitUntil: "networkidle" });
    await page.waitForTimeout(3000);
    ok(await page.$eval("#grid .pn", (el) => getComputedStyle(el).opacity === "1"), "panels show even if motion.js fails to load");
    await ctx.close();
  }

  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
