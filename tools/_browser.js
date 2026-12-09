// Starts a headless Chromium for the check, screenshot and share-image scripts.
// First time on a new computer:  cd tools && npm install && npx playwright install chromium
const fs = require("fs");

function playwright() {
  for (const id of ["playwright", "/opt/node22/lib/node_modules/playwright"]) {
    try { return require(id); } catch {}
  }
  console.error("Playwright isn't installed. Run: cd tools && npm install && npx playwright install chromium");
  process.exit(1);
}

async function launch() {
  const { chromium } = playwright();
  const chrome = ["/usr/bin/google-chrome"].find((p) => fs.existsSync(p));
  return chromium.launch(chrome ? { executablePath: chrome, args: ["--no-sandbox"] } : {});
}

module.exports = { launch };
