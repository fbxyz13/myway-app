// UI-only fixtures are intercepted by Playwright; never bundled or sent to Supabase.
// These checks do not substitute for two real accounts against the deployed backend.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdirSync, existsSync } from "node:fs";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync("/usr/bin/chromium")
      ? "/usr/bin/chromium"
      : chromium.executablePath()),
  args: ["--no-sandbox"],
});
const dir = "docs/store/screenshots";
mkdirSync(dir, { recursive: true });
const ctx = await browser.newContext({
  viewport: { width: 390, height: 780 },
  deviceScaleFactor: 2,
  colorScheme: "light",
  reducedMotion: "reduce",
});
const page = await ctx.newPage();
await page.routeWebSocket(
  /wss:\/\/iquoesmtixeeuibnuyin\.supabase\.co\/realtime\/.*/,
  (socket) => {
    socket.onMessage(() => {});
  },
);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:4173");
await page.getByRole("heading", { name: "Bello ritrovarti." }).waitFor();
await page.screenshot({ path: `${dir}/01-accesso.png` });
await page
  .getByRole("button", { name: "Non hai un account? Registrati" })
  .click();
await page.getByRole("button", { name: "Crea account", exact: true }).waitFor();
assert.equal(
  await page.getByLabel("Password", { exact: true }).getAttribute("minlength"),
  "8",
);
await page.screenshot({ path: `${dir}/02-registrazione.png` });
await page.getByRole("button", { name: "Password dimenticata?" }).click();
await page.getByRole("button", { name: "Invia il link" }).waitFor();
assert.equal(await page.getByLabel("Password", { exact: true }).count(), 0);
await page.screenshot({ path: `${dir}/03-recupero.png` });
// Authenticated empty states: explicit test fixture, no posts, chats, stories or bots.
const uid = "00000000-0000-4000-8000-000000000001";
const own = {
  id: uid,
  name: "Il tuo nome",
  username: "il_tuo_username",
  bio: "",
  avatar_path: null,
};
await page.route(
  "https://iquoesmtixeeuibnuyin.supabase.co/**",
  async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.includes("/auth/"))
      return route.fulfill({ json: { id: uid, email: "qa@example.invalid" } });
    if (url.pathname.endsWith("/profiles"))
      return route.fulfill({ json: url.searchParams.has("id") ? own : [] });
    if (route.request().method() === "HEAD")
      return route.fulfill({
        status: 200,
        headers: { "content-range": "*/0" },
      });
    return route.fulfill({ json: [] });
  },
);
const token = `${Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: uid, exp: Math.floor(Date.now() / 1000) + 3600, role: "authenticated" })).toString("base64url")}.qa-only`;
await page.evaluate(
  ({ token, uid }) =>
    localStorage.setItem(
      "sb-iquoesmtixeeuibnuyin-auth-token",
      JSON.stringify({
        access_token: token,
        refresh_token: "qa-only",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: "bearer",
        user: {
          id: uid,
          email: "qa@example.invalid",
          aud: "authenticated",
          role: "authenticated",
        },
      }),
    ),
  { token, uid },
);
await page.reload();
await page
  .getByRole("heading", { name: "Le cose belle iniziano da qualcuno." })
  .waitFor();
assert.equal(await page.getByRole("navigation").getByRole("button").count(), 4);
await page.screenshot({ path: `${dir}/04-home-vuota-qa.png` });
await page.getByRole("button", { name: "Crea un post" }).click();
await page.getByRole("heading", { name: "Cosa vuoi condividere?" }).waitFor();
assert.equal(
  await page.locator('input[name="photo"]').getAttribute("required"),
  "",
);
await page.screenshot({ path: `${dir}/05-nuovo-post-qa.png` });
await page.getByRole("button", { name: "Chiudi", exact: true }).click();
await page
  .getByRole("navigation")
  .getByRole("button", { name: "Connessioni" })
  .click();
await page.getByRole("heading", { name: "Le tue chat." }).waitFor();
await page.screenshot({ path: `${dir}/06-chat-vuote-qa.png` });
await page.getByRole("button", { name: "Persone", exact: true }).click();
await page.getByRole("textbox", { name: "Cerca per username" }).fill("amico");
await page.getByRole("heading", { name: "Un incontro inizia qui." }).waitFor();
await page.screenshot({ path: `${dir}/07-cerca-vuota-qa.png` });
await page
  .getByRole("navigation")
  .getByRole("button", { name: "Notifiche" })
  .click();
await page
  .getByRole("heading", { name: "Per ora, un po’ di quiete." })
  .waitFor();
await page.screenshot({ path: `${dir}/08-notifiche-vuote-qa.png` });
await page
  .getByRole("navigation")
  .getByRole("button", { name: "Profilo" })
  .click();
await page.getByRole("heading", { name: own.name }).waitFor();
await page.getByText("Modifica profilo", { exact: true }).click();
await page.getByLabel("Bio", { exact: true }).waitFor();
assert.equal(
  await page.getByLabel("Bio", { exact: true }).getAttribute("maxlength"),
  "300",
);
await page.screenshot({ path: `${dir}/09-profilo-qa.png` });
await page.emulateMedia({ colorScheme: "dark" });
await page
  .getByRole("navigation")
  .getByRole("button", { name: "Home", exact: true })
  .click();
await page.screenshot({ path: `${dir}/10-scuro-qa.png` });
assert.ok(
  await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  "No horizontal overflow on mobile",
);
await page.setViewportSize({ width: 1280, height: 900 });
assert.ok(
  await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  "No horizontal overflow on desktop",
);
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "PASS: auth forms, recovery, 4 tabs, empty feed/chat/search/notifications, composer, profile editor, light/dark, mobile/desktop and zero uncaught errors.",
);
