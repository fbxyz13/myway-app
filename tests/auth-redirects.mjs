import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const expected = "https://fbxyz13.github.io/myway-app/";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  // Intercept both submissions: never create accounts or send real emails.
  await page.route(
    "https://iquoesmtixeeuibnuyin.supabase.co/auth/v1/**",
    (route) => route.fulfill({ status: 200, json: {} }),
  );
  await page.goto(process.env.PWA_URL || "http://localhost:4173/myway-app/");
  await page
    .getByRole("button", { name: "Non hai un account? Registrati" })
    .click();
  await page
    .getByLabel("Email", { exact: true })
    .fill("redirect-test@example.invalid");
  await page.getByLabel("Password", { exact: true }).fill("test-only-12345678");
  await page.getByRole("checkbox").check();
  const signupRequest = page.waitForRequest(
    (request) => new URL(request.url()).pathname === "/auth/v1/signup",
  );
  await page.getByRole("button", { name: "Crea account", exact: true }).click();
  assert.equal(
    new URL((await signupRequest).url()).searchParams.get("redirect_to"),
    expected,
  );
  await page.getByRole("button", { name: "Password dimenticata?" }).click();
  const recoveryRequest = page.waitForRequest(
    (request) => new URL(request.url()).pathname === "/auth/v1/recover",
  );
  await page
    .getByRole("button", { name: "Invia il link", exact: true })
    .click();
  assert.equal(
    new URL((await recoveryRequest).url()).searchParams.get("redirect_to"),
    expected,
  );
  console.log(
    "PASS: confirmation and password recovery send the public My Way redirect URL (requests intercepted, no emails sent).",
  );
} finally {
  await browser.close();
}
