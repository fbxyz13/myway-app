import { chromium, devices } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const base = process.env.PWA_URL || "http://localhost:4173/myway-app/";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
mkdirSync("docs/pwa", { recursive: true });
const errors = [];
async function open(options = {}, init) {
  const context = await browser.newContext(options);
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  console.log("Open", options.userAgent || "desktop");
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base);
  await page.getByRole("heading", { name: "Bello ritrovarti." }).waitFor();
  return { context, page };
}
try {
  const ios = await open(devices["iPhone 13"]);
  await ios.page.getByText("My Way sulla schermata Home?").waitFor();
  assert.equal(
    await ios.page
      .locator(".install-banner strong")
      .evaluate((el) => getComputedStyle(el).color),
    "rgb(255, 255, 255)",
  );
  await ios.page.screenshot({
    path: "docs/pwa/iphone-install.png",
    fullPage: true,
  });
  await ios.page.getByRole("button", { name: "Non mostrare più" }).click();
  await ios.page.reload();
  await ios.page.getByRole("heading", { name: "Bello ritrovarti." }).waitFor();
  assert.equal(await ios.page.locator(".install-banner").count(), 0);
  await ios.context.close();
  console.log("iPhone dismissal passed");
  for (const method of ["navigator", "media"]) {
    const standalone = await open(
      devices["iPhone 13"],
      method === "navigator"
        ? () => {
            Object.defineProperty(navigator, "standalone", { value: true });
          }
        : () => {
            const original = window.matchMedia.bind(window);
            window.matchMedia = (query) =>
              query === "(display-mode: standalone)"
                ? Object.defineProperty(original(query), "matches", {
                    value: true,
                  })
                : original(query);
          },
    );
    assert.equal(await standalone.page.locator(".install-banner").count(), 0);
    await standalone.context.close();
  }
  console.log("Standalone passed");
  const desktop = await open({ viewport: { width: 1280, height: 900 } });
  assert.equal(await desktop.page.locator(".install-banner").count(), 0);
  await desktop.page
    .getByRole("button", { name: "Non hai un account? Registrati" })
    .click();
  await desktop.page
    .getByRole("button", { name: "Crea account", exact: true })
    .waitFor();
  await desktop.page
    .getByRole("button", { name: "Password dimenticata?" })
    .click();
  await desktop.page.getByRole("button", { name: "Invia il link" }).waitFor();
  for (const path of [
    "manifest.webmanifest",
    "icons/icon-192.png",
    "icons/icon-512.png",
    "icons/apple-touch-icon.png",
    "privacy-policy.html",
    "community-guidelines.html",
  ]) {
    const response = await desktop.page.request.get(new URL(path, base).href);
    assert.equal(response.status(), 200, path);
  }
  await desktop.page.goto(base);
  console.log("Checking service worker");
  await desktop.page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener("controllerchange", resolve, {
          once: true,
        }),
      );
  });
  await desktop.context.setOffline(true);
  await desktop.page.reload();
  await desktop.page
    .getByRole("heading", { name: "Bello ritrovarti." })
    .waitFor();
  await desktop.page.screenshot({
    path: "docs/pwa/desktop-offline.png",
    fullPage: true,
  });
  await desktop.context.setOffline(false);
  await desktop.context.close();
  const android = await open(devices["Pixel 7"]);
  await android.page.evaluate(() => {
    const event = new Event("beforeinstallprompt");
    event.prompt = async () => {
      window.promptCalled = true;
    };
    event.userChoice = Promise.resolve({ outcome: "accepted" });
    dispatchEvent(event);
  });
  await android.page
    .getByRole("button", { name: "Installa", exact: true })
    .click();
  assert.equal(await android.page.evaluate(() => window.promptCalled), true);
  assert.equal(await android.page.locator(".install-banner").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: iPhone invite, remembered refusal, standalone (both APIs), desktop, Android install event, auth UI, static assets, offline reload.",
  );
} finally {
  await browser.close();
}
