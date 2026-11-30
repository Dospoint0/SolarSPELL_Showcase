// Run against the static site over HTTP. GitHub's Ubuntu runner provides Chrome.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

async function check(page, url) {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(url);
  const theme = page.getByRole("combobox", { name: "Theme" });
  const background = () =>
    page.locator("body").evaluate((el) => getComputedStyle(el).backgroundColor);
  assert.equal(await theme.inputValue(), "system");
  const dark = await background();
  await page.emulateMedia({ colorScheme: "light" });
  await page.waitForFunction(
    () => document.documentElement.style.colorScheme === "light",
  );
  const light = await background();
  assert.notEqual(dark, light);
  await theme.selectOption("dark");
  await page.reload();
  assert.equal(await theme.inputValue(), "dark");
  assert.equal(await background(), dark);
  await theme.selectOption("light");
  assert.equal(await background(), light);
  await theme.selectOption("system");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForFunction(
    () => document.documentElement.style.colorScheme === "dark",
  );
  const mast = page.getByRole("banner");
  assert.equal(
    await mast.getByRole("link", { name: "Naif Lohani" }).getAttribute("href"),
    "https://naiflohani.com/",
  );
  const organization = mast.getByRole("link", { name: "SolarSPELL website" });
  assert.equal(
    await organization.getAttribute("href"),
    "https://solarspell.org/",
  );
  assert.ok(await organization.isVisible());
  assert.ok(
    await organization
      .locator("img")
      .evaluate((img) => img.complete && img.naturalWidth > 0),
  );
  await page
    .getByRole("navigation", { name: "Explore my contributions" })
    .getByRole("link", { name: /Reader experience/ })
    .click();
  await page.locator("#reader:target").waitFor();
  await page.waitForSelector("#engine.ready");
  await page.getByRole("link", { name: "Run the simulator" }).click();
  await page.getByRole("button", { name: "Add category", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add category" })
    .click();
  const audience = page
    .locator(".filter")
    .filter({ has: page.getByText("Audience", { exact: true }) });
  await audience.locator(".ts-control").click();
  const combo = audience.getByRole("combobox");
  await combo.fill("Stud");
  await audience.locator(".ts-dropdown [data-value='Students']").click();
  assert.equal(
    await page.locator("#result-count").textContent(),
    "4 of 8 sample records",
  );
  await page.getByRole("button", { name: "Hard-coded" }).click();
  assert.match(
    await page.locator("#readout").textContent(),
    /1 missing, 0 obsolete/,
  );
  await page.getByRole("button", { name: "Edit Language" }).click();
  await page.getByLabel("Category name").fill("Locale");
  await page.getByRole("button", { name: "Save changes" }).click();
  assert.match(
    await page.locator("#readout").textContent(),
    /2 missing, 1 obsolete/,
  );
  await page.getByRole("button", { name: "Edit Locale" }).click();
  await page.getByRole("button", { name: "Remove category" }).click();
  await page.getByRole("button", { name: "Reset" }).click();
  assert.equal(await page.locator("#filter-count").textContent(), "3 filters");
  await page.getByRole("button", { name: "Collapse layers" }).click();
  await page.getByRole("button", { name: "Explode layers" }).waitFor();
  await page.getByRole("link", { name: "2cc4de4", exact: true }).click();
  await page.locator("#c-2cc4de4[open]").waitFor();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await check(page, "http://127.0.0.1:8000/site/");
    await page.setViewportSize({ width: 375, height: 812 });
    await check(
      page,
      pathToFileURL(path.resolve(__dirname, "../SolarSPELL Portfolio.html"))
        .href,
    );
    assert.deepEqual(errors, []);
    console.log(
      "Desktop Pages route and mobile offline file passed in Chrome.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
