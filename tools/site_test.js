// Automatic checks for the store in its "Indigo" look. Start the preview first (python3 tools/serve.py), then:
//   node tools/site_test.js http://localhost:8000
// Counts, titles and prices come from public/products.json, so the checks still fit after the catalog changes.
const { launch } = require("./_browser");
const BASE = process.argv[2] || "http://localhost:8000";
let pass = 0, fail = 0;
const ok = (cond, name, extra = "") => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  (" + extra + ")" : ""}`); };

(async () => {
  const browser = await launch();
  const data = await (await fetch(`${BASE}/products.json`)).json();
  const visible = data.posters.filter((p) => !p.hidden);
  const n = visible.length;
  const wideCount = (4 - (n % 4)) % 4 || 4;
  const price = data.size.price;
  const world = data.shipping.find((z) => z.id === "world");
  const bySlug = new Map(visible.map((p) => [p.slug, p]));
  const hero = (data.hero || []).map((s) => bySlug.get(s)).filter(Boolean);
  const sample = visible.find((p) => p.slug === "feel-it") || visible[Math.min(6, n - 1)];
  const phoneSample = (visible.find((p) => p.slug === "gods-plan") || visible[1] || visible[0]).slug;

  const open = async (path, opts = {}, before) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error" && !/favicon|api\/checkout|501|405/.test(m.text())) errors.push(m.text()); });
    if (before) await before(page);
    await page.goto(`${BASE}/${path}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    return { ctx, page, errors };
  };
  const anim = (page, sel) => page.$eval(sel, (el) => getComputedStyle(el).animationName);
  const sheetOn = (page) => page.waitForFunction(() => document.querySelector("[data-sheet]").classList.contains("gl-on"), null, { timeout: 8000 }).then(() => true, () => false);
  const caption = (page) => page.$eval(".sheet-cap .t", (el) => el.textContent);
  // Share of near-white pixels inside an element, read from a screenshot: the sheet is paper on an indigo wall.
  const paperShare = async (page, sel) => {
    const box = await page.locator(sel).boundingBox();
    const png = await page.screenshot({ clip: box });
    return page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let light = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 600) light++;
      return light / (d.length / 4);
    }, "data:image/png;base64," + png.toString("base64"));
  };

  // ---------- Home, desktop ----------
  {
    const { ctx, page, errors } = await open("index.html");
    ok(await page.evaluate(() => document.documentElement.classList.contains("stamp")), "first page of a visit plays the opening");
    ok((await anim(page, ".hero h1")) === "rise", "the headline rises in", await anim(page, ".hero h1"));
    ok(await sheetOn(page), "the 3D sheet starts (WebGL)");
    await page.waitForTimeout(800);
    ok(await page.$eval(".fallback", (el) => getComputedStyle(el).visibility === "hidden"), "the plain picture steps aside for the sheet");
    const share = await paperShare(page, ".scene");
    ok(share > 0.15, "the sheet is drawn on the wall", `${Math.round(share * 100)}% paper`);
    ok((await caption(page)) === hero[0].title, "the caption names the print on the sheet", await caption(page));
    ok((await page.textContent(".seal b")) === `A$${price}`, "the vermilion seal shows the price");
    await page.click(".turn.next");
    await page.waitForTimeout(2600);
    ok((await caption(page)) === hero[1].title, "the next button turns the sheet over to the next print", await caption(page));
    await page.click(".turn.prev");
    await page.waitForTimeout(2600);
    ok((await caption(page)) === hero[0].title, "and the previous button turns it back", await caption(page));
    ok((await page.$$("#grid .card")).length === n, `the shop shows all ${n} prints`);
    const wide = await page.$$eval("#grid .card.wide", (els) => els.map((el) => el.querySelector(".q") && el.querySelector(".q").textContent.length > 20));
    ok(wide.length === wideCount && wide.every(Boolean), "wide cards set the print's words beside it", String(wide.length));
    ok(await page.$$eval("#grid .card > a", (as) => as.every((a) => /^poster\.html#[a-z-]+$/.test(a.getAttribute("href")))), "every card opens its poster page");
    await page.locator("#grid").scrollIntoViewIfNeeded();
    const rows = await page.$$eval("#grid .card", (els) => {
      const span = new Map(); // each row's leftmost and rightmost edge
      els.forEach((el) => { const r = el.getBoundingClientRect(); const t = Math.round(r.top); const s = span.get(t) || [Infinity, -Infinity]; span.set(t, [Math.min(s[0], r.left), Math.max(s[1], r.right)]); });
      const gw = document.getElementById("grid").getBoundingClientRect().width;
      return [...span.values()].map(([l, r]) => Math.round(((r - l) / gw) * 100));
    });
    ok(rows.length === (n + wideCount) / 4 && rows.every((w) => w > 95), "cards fill whole rows", rows.join(", "));
    const pic = page.locator("#grid .card .pic").nth(1);
    await pic.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const pb = await pic.boundingBox();
    await page.mouse.move(pb.x + pb.width * 0.85, pb.y + pb.height * 0.5);
    await page.mouse.move(pb.x + pb.width * 0.9, pb.y + pb.height * 0.5);
    await page.waitForTimeout(500);
    const lean = await pic.evaluate((el) => [el.style.getPropertyValue("--ry"), getComputedStyle(el).transform]);
    ok(parseFloat(lean[0]) > 3 && /matrix3d/.test(lean[1]), "a print leans toward the pointer in 3D", lean[0]);
    await page.mouse.move(5, 5);
    await page.waitForTimeout(900);
    ok(await pic.evaluate((el) => el.style.getPropertyValue("--ry") === ""), "and settles back when the pointer leaves");
    ok((await page.$$(".steps li")).length === 3, "how it works shows three steps");
    await page.locator(".detail img").scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    ok(await page.$eval(".detail img", (img) => img.complete && img.naturalWidth > 0), "the close-up in About loads");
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
    ok((await page.textContent("#p-quote")) === sample.quote, "and its words");
    ok((await page.textContent("#p-price")) === `A$${price}`, `price starts at A$${price} with free Australian shipping`);
    await page.locator('.opt[data-id="world"]').click();
    await page.waitForTimeout(600);
    ok((await page.textContent("#p-price")) === `A$${price + world.price}`, `choosing rest of the world adds A$${world.price}`);
    ok((await page.getAttribute('.opt[data-id="world"]', "aria-checked")) === "true", "and marks that choice");
    await page.locator('.opt[data-id="world"]').press("ArrowUp");
    await page.waitForTimeout(600);
    ok((await page.getAttribute('.opt[data-id="au"]', "aria-checked")) === "true", "arrow keys move the shipping choice");
    ok(await page.$eval("#p-buy", (b) => Math.abs(b.offsetWidth - b.parentElement.clientWidth) < 2), "the buy button spans its column");
    ok(await page.$eval("#p-buy", (b) => b.getBoundingClientRect().bottom <= innerHeight), "and shows without scrolling on a laptop");
    ok(await page.$eval("#stage .leaf", (el) => /matrix3d/.test(getComputedStyle(el).transform)), "the print leans on the wall in 3D");
    const st = await page.locator("#stage").boundingBox();
    await page.mouse.move(st.x + st.width * 0.3, st.y + st.height * 0.4);
    await page.waitForTimeout(1000);
    const z = await page.$eval("#stage", (el) => [el.classList.contains("zoom"), getComputedStyle(el.querySelector("img")).transform, getComputedStyle(el.querySelector(".leaf")).transform]);
    ok(z[0] && /matrix\(2\.2/.test(z[1]), "print zooms under the pointer", z[1]);
    ok(z[2] === "none", "and turns to face you", z[2]);
    await page.mouse.move(1400, 880);
    await page.locator("#p-buy").click();
    await page.waitForSelector("#p-msg.show", { timeout: 4000 }).catch(() => {});
    ok(await page.$eval("#p-msg", (el) => el.classList.contains("show") && el.textContent.length > 10), "buy shows a clear message when checkout is off");
    ok((await page.getAttribute("#p-buy", "aria-busy")) === null, "buy button is ready again");
    ok((await page.$$("#more .card")).length === 4, "four more prints under the poster");
    const first = page.locator("#more .card > a").first();
    const slug = (await first.getAttribute("href")).split("#")[1];
    await first.click();
    await page.waitForTimeout(1000);
    ok(page.url().endsWith("#" + slug), "more prints switch the page in place", slug);
    ok((await page.textContent("#p-title")) !== sample.title, "and show the new print");
    ok(errors.length === 0, "poster page has no script errors", errors.join(" | "));
    await ctx.close();
  }

  // ---------- Thank-you and not-found pages ----------
  for (const [path, text, extra, what] of [["thanks.html", "Order received", ".stamp-mark", "red 済 stamp on its sheet"], ["404.html", "Page not found", ".slip.blank", "blank sheet"]]) {
    const { ctx, page, errors } = await open(path);
    await page.waitForTimeout(1500);
    ok((await page.textContent("h1")).includes(text), `${path} says "${text}"`);
    ok(await page.$eval(extra, (el) => getComputedStyle(el).opacity !== "0" && el.getBoundingClientRect().width > 40), `${path} shows its ${what}`);
    ok(errors.length === 0, `${path} has no script errors`, errors.join(" | "));
    await ctx.close();
  }

  // ---------- Phones ----------
  for (const path of ["index.html", `poster.html#${phoneSample}`, "thanks.html", "404.html"]) {
    const { ctx, page } = await open(path, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await page.waitForTimeout(800);
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    ok(w[0] === 390 && w[1] === 390, `no sideways scrolling on a phone: ${path}`, w.join("/"));
    if (path === "index.html") {
      ok(await page.$eval(".top nav", (el) => getComputedStyle(el).display === "none"), "phone header keeps just the logo and one button");
      const order = await page.evaluate(() => [document.querySelector(".cta").getBoundingClientRect().bottom, document.querySelector(".scene").getBoundingClientRect().top]);
      ok(order[1] >= order[0], "on a phone the sheet comes after the words", order.map(Math.round).join(" / "));
      const side = await page.$eval("#grid .card.wide", (el) => [el.querySelector(".pic").getBoundingClientRect().right, el.querySelector(".q").getBoundingClientRect().left]);
      ok(side[1] >= side[0], "wide cards keep the words beside the print", side.map(Math.round).join(" / "));
    }
    if (path.startsWith("poster")) {
      const top = await page.evaluate(() => [document.querySelector(".back").getBoundingClientRect().bottom, document.querySelector("#stage").getBoundingClientRect().top]);
      ok(top[0] <= top[1], "on a phone the way back sits above the print", top.map(Math.round).join(" / "));
    }
    await ctx.close();
  }

  // ---------- Reduced motion ----------
  {
    const { ctx, page } = await open("index.html", { reducedMotion: "reduce" });
    await page.waitForTimeout(300);
    ok((await anim(page, ".hero h1")) === "none", "reduced motion: no opening animation");
    await sheetOn(page);
    const before = await caption(page);
    await page.waitForTimeout(5000);
    ok((await caption(page)) === before, "reduced motion: the sheet doesn't turn on its own");
    await page.click(".turn.next");
    await page.waitForTimeout(800);
    ok((await caption(page)) === hero[1].title, "reduced motion: the next button still changes the print", await caption(page));
    const pic = page.locator("#grid .card .pic").nth(1);
    await pic.hover({ position: { x: 280, y: 150 } });
    await page.waitForTimeout(400);
    ok(await pic.evaluate((el) => el.style.getPropertyValue("--ry") === ""), "reduced motion: prints don't lean");
    await ctx.close();
  }

  // ---------- Without WebGL, the plain picture does the job ----------
  {
    const { ctx, page, errors } = await open("index.html", {}, (p) =>
      p.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
          return /webgl/.test(type) ? null : get.call(this, type, ...rest);
        };
      })
    );
    await page.waitForTimeout(1500);
    ok(await page.$eval(".fallback", (el) => getComputedStyle(el).visibility === "visible" && el.querySelector("img").naturalWidth > 0), "without WebGL the plain picture stays");
    await page.click(".turn.next");
    await page.waitForTimeout(800);
    ok((await caption(page)) === hero[1].title && (await page.getAttribute(".fallback img", "src")).includes(hero[1].slug), "and the next button still changes the print");
    ok(errors.length === 0, "and nothing breaks", errors.join(" | "));
    await ctx.close();
  }

  // ---------- If a script never loads, nothing stays hidden ----------
  {
    const { ctx, page } = await open(`poster.html#${sample.slug}`, {}, (p) => p.route("**/motion.js", (r) => r.abort()));
    await page.waitForTimeout(3000);
    ok(await page.$$eval("#buy-col > *", (els) => els.every((el) => getComputedStyle(el).opacity === "1")), "poster details show even if motion.js fails to load");
    await ctx.close();
  }
  {
    const { ctx, page } = await open("index.html", {}, (p) => p.route("**/sheet.js", (r) => r.abort()));
    await page.waitForTimeout(1500);
    ok(await page.$eval(".fallback", (el) => getComputedStyle(el).visibility === "visible" && el.querySelector("img").naturalWidth > 0), "the picture shows even if sheet.js fails to load");
    await ctx.close();
  }

  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
