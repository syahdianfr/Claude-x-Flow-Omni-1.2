// Measures the caption font's character widths in Chromium and writes
// tools/caption-font.json, which tools/overlays.mjs uses to cut captions that fit
// on one line. Run once, or again after the caption font changes:
//   node tools/measure-font.cjs
const { chromium } = require("playwright");
const { writeFileSync } = require("node:fs");
const { join } = require("node:path");

const FONT = { family: "Inter", weight: 800, size: 100 };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(`<span id="s" style="font-family:${FONT.family};font-weight:${FONT.weight};font-size:${FONT.size}px;white-space:pre;letter-spacing:0"></span>`);
  const chars = [];
  for (let c = 32; c < 127; c++) chars.push(String.fromCharCode(c));
  chars.push("\u2019");
  const widths = await page.evaluate((chars) => {
    const s = document.getElementById("s");
    const out = {};
    for (const ch of chars) {
      s.textContent = ch.repeat(20);
      out[ch] = Math.round((s.getBoundingClientRect().width / 20) * 100) / 100;
    }
    return out;
  }, chars);
  const family = await page.evaluate(() => document.fonts.check("800 100px Inter"));
  await browser.close();
  writeFileSync(join(__dirname, "caption-font.json"), JSON.stringify({ font: FONT, available: family, widths }, null, 1) + "\n");
  console.log(`font ${FONT.family} ${FONT.weight} available: ${family}; a=${widths.a} M=${widths.M} space=${widths[" "]}`);
})();
