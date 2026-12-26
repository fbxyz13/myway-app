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
const base = process.env.UI_URL || "http://localhost:4173";
const dir = "docs/store/screenshots";
mkdirSync(dir, { recursive: true });
const ctx = await browser.newContext({
  serviceWorkers: "block",
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  colorScheme: "light",
  reducedMotion: "reduce",
});
const page = await ctx.newPage();
page.setDefaultTimeout(20000);
await page.routeWebSocket(
  /wss:\/\/iquoesmtixeeuibnuyin\.supabase\.co\/realtime\/.*/,
  (socket) => {
    socket.onMessage(() => {});
  },
);
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") console.error("Browser:", m.text());
});
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(base);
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
    if (url.pathname.endsWith("/nearby_locations"))
      return route.fulfill({ json: null });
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
await page.getByText("Nessuna chat.", { exact: true }).waitFor();
assert.equal(await page.getByRole("navigation").getByRole("button").count(), 4);
await page.screenshot({ path: `${dir}/chat-empty-mobile.png` });
for (const filter of ["Non lette", "Preferiti", "Gruppi", "Tutte"]) {
  await page.getByRole("button", { name: filter, exact: true }).click();
  assert.equal(
    await page
      .getByRole("button", { name: filter, exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
}
await ctx.grantPermissions(["geolocation"]);
await ctx.setGeolocation({ latitude: 41.9028, longitude: 12.4964 });
await page
  .getByRole("navigation")
  .getByRole("button", { name: "Mappa", exact: true })
  .click();
await page.locator(".leaflet-tile-loaded").first().waitFor({ timeout: 30000 });
await page.waitForFunction(() =>
  [...document.querySelectorAll(".leaflet-tile-loaded")].some(
    (i) => i.naturalWidth > 0,
  ),
);
await page.screenshot({ path: `${dir}/map-empty-mobile.png` });
assert.equal(await page.locator(".leaflet-overlay-pane path").count(), 2);
await page.getByRole("button", { name: "Impostazioni mappa" }).click();
await page.getByRole("checkbox").waitFor();
assert.equal(await page.getByRole("checkbox").isChecked(), false);
await page.getByRole("button", { name: "Impostazioni mappa" }).click();
await page
  .getByRole("navigation")
  .getByRole("button", { name: "Chat", exact: true })
  .click();
await page.getByRole("button", { name: "Nuovo messaggio" }).click();
await page.getByLabel("Cerca per username").fill("nessuno");
await page.getByRole("heading", { name: "Un incontro inizia qui." }).waitFor();
await page
  .getByRole("navigation")
  .getByRole("button", { name: "Aggiornamenti", exact: true })
  .click();
await page.getByText("La tua storia", { exact: true }).waitFor();
await page
  .getByRole("navigation")
  .getByRole("button", { name: "Chiamate", exact: true })
  .click();
await page.getByText("Le chiamate non sono ancora disponibili.").waitFor();
// Browser-only populated fixtures; no network writes to Supabase.
const peer = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "Profilo QA",
  username: "profilo_qa",
  avatar_path: null,
};
const conversation = {
  id: "00000000-0000-4000-8000-000000000003",
  is_group: false,
  title: null,
  conversation_members: [
    { user_id: uid, profiles: own },
    { user_id: peer.id, profiles: peer },
  ],
};
await page.route(
  "https://iquoesmtixeeuibnuyin.supabase.co/rest/v1/**",
  async (route) => {
    const u = new URL(route.request().url());
    if (u.pathname.endsWith("/profiles"))
      return route.fulfill({ json: u.searchParams.has("id") ? own : [peer] });
    if (u.pathname.endsWith("/conversations"))
      return route.fulfill({
        json: u.searchParams.has("id") ? conversation : [conversation],
      });
    if (u.pathname.endsWith("/rpc/chat_summaries"))
      return route.fulfill({
        json: [
          {
            conversation_id: conversation.id,
            last_message: {
              body: "Messaggio QA soltanto nel browser",
              created_at: new Date().toISOString(),
            },
            unread: 2,
          },
        ],
      });
    if (u.pathname.endsWith("/rpc/nearby_people"))
      return route.fulfill({
        json: [{ ...peer, latitude: 41.903, longitude: 12.497, age: null }],
      });
    if (u.pathname.endsWith("/rpc/start_conversation"))
      return route.fulfill({ json: conversation.id });
    if (u.pathname.endsWith("/nearby_locations"))
      return route.fulfill({ json: null });
    return route.fulfill({ json: [] });
  },
);
await page.reload();
await page.getByText("Messaggio QA soltanto nel browser").waitFor();
for (const size of [
  { width: 390, height: 844 },
  { width: 360, height: 800 },
]) {
  await page.setViewportSize(size);
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Chat", exact: true })
    .click();
  await page.getByRole("button", { name: "Gruppi", exact: true }).click();
  assert.equal(await page.locator(".wa-chat").count(), 0);
  await page.getByRole("button", { name: "Non lette", exact: true }).click();
  assert.equal(await page.locator(".wa-chat").count(), 1);
  await page.getByLabel("Cerca chat").fill("inesistente");
  assert.equal(await page.locator(".wa-chat").count(), 0);
  await page.getByLabel("Cerca chat").fill("");
  await page.getByRole("button", { name: "Tutte", exact: true }).click();
  assert.equal(await page.locator(".wa-chat").count(), 1);
  const nav = await page.locator(".wa-nav").boundingBox(),
    fab = await page.locator(".wa-fab").boundingBox();
  assert.ok(fab.y + fab.height < nav.y);
  await page.screenshot({ path: `${dir}/chat-${size.width}-qa.png` });
  await page.locator(".wa-chat").click();
  await page.getByRole("button", { name: "Preferito", exact: true }).click();
  await page.getByRole("button", { name: "Torna alle chat" }).click();
  await page.getByRole("button", { name: "Preferiti", exact: true }).click();
  assert.equal(await page.locator(".wa-chat").count(), 1);
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Mappa", exact: true })
    .click();
  await page.locator(".person-marker").waitFor();
  await page.locator(".leaflet-tile-loaded").first().waitFor();
  await page.locator(".person-marker").click();
  await page.locator(".nearby-card.selected").waitFor();
  const card = await page.locator(".nearby-card").boundingBox();
  assert.ok(card.y + card.height <= nav.y - 11, "Card above navigation");
  await page.screenshot({ path: `${dir}/map-${size.width}-qa.png` });
  await page
    .locator(".nearby-card")
    .getByRole("button", { name: "Chat", exact: true })
    .click();
  await page.getByRole("button", { name: "Torna alle chat" }).waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  // Unfavorite again so next viewport can exercise the toggle.
  await page.getByRole("button", { name: "Preferito", exact: true }).click();
}
await ctx.clearPermissions();
await page.context().setGeolocation(null);
await page
  .getByRole("navigation")
  .getByRole("button", { name: "Mappa", exact: true })
  .click();
await page.addInitScript(() => {
  navigator.geolocation.getCurrentPosition = (_ok, fail) =>
    fail({ code: 1, message: "denied" });
});
await page.reload();
await page
  .getByRole("navigation")
  .getByRole("button", { name: "Mappa", exact: true })
  .click();
await page
  .getByText(
    "Posizione non consentita. Puoi abilitarla nelle impostazioni del browser.",
  )
  .waitFor();
assert.equal(await page.locator(".leaflet-overlay-pane path").count(), 0);
await page.screenshot({ path: `${dir}/map-permission-denied.png` });
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "PASS: auth, chat/search/filters/favorites/unread, real map tiles, geolocation, pin/card/chat RPC, navigation, 390/360 layout; all populated data intercepted locally.",
);
