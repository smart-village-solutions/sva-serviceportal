import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type APIRequestContext, expect, type Page, test } from "@playwright/test";
import sample from "../contracts/v1/examples/local.json" with { type: "json" };
import initial from "../packages/portal-config/preview.json" with { type: "json" };
import { activate } from "../packages/portal-config/state.ts";

const endpoint = "https://statistics.example/matomo.php";
async function launch(state: string) {
  const child = spawn(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
 import {preview} from "vite";
 delete process.env.PORTAL_CONFIG_DIR
 const app=await preview({preview:{host:"127.0.0.1",port:0,strictPort:true}})
 process.send(app.httpServer.address().port)
 `,
    ],
    {
      cwd: "apps/portal",
      env: {
        ...process.env,
        BUS_DATA_MODE: "fixture",
        PORTAL_STATE_DIR: state,
        PORTAL_BLOCKLIST_FILE: join(state, "blocklist.json"),
        PORTAL_MATOMO_MUSTERSTADT: `${endpoint}#8`,
      },
      stdio: ["ignore", "ignore", "inherit", "ipc"],
    },
  );
  const [port] = await Promise.race([
    once(child, "message"),
    once(child, "exit").then(() => {
      throw Error("Vorschau nicht gestartet");
    }),
  ]);
  return {
    url: `http://127.0.0.1:${port}`,
    close: async () => {
      const finished = once(child, "exit");
      child.kill();
      await finished;
    },
  };
}

function stage(dir: string, portal: { portalId: string } & Record<string, unknown>) {
  const root = join(dir, portal.portalId);
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, "portal.json"), JSON.stringify(portal));
}

async function observeUsage(page: Page) {
  const tracking: string[] = [];
  const usage: {
    action: string | undefined;
    status: number;
    data: string | null;
    referrer: string | undefined;
  }[] = [];
  page.on("response", (response) => {
    if (new URL(response.url()).pathname !== "/_usage") return;
    const req = response.request();
    usage.push({
      action: req.headers()["x-portal-action"],
      status: response.status(),
      data: req.postData(),
      referrer: req.headers().referer,
    });
  });
  await page.route(endpoint, (route) => {
    tracking.push(route.request().postData() ?? "");
    return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } });
  });

  return { tracking, usage };
}
const name = { de: "Musterstadt", en: "Model City" };
const city = {
  ...sample,
  portalId: "musterstadt",
  domains: initial.domains,
  navigation: [
    "search",
    { serviceId: "101688305", label: { de: "Wohngeld", en: "Housing" } },
    "help",
  ],
  name,
  branding: {
    ...sample.branding,
    primary: "#383838",
    action: "#C44D36",
    header: name,
    footer: name,
  },
  popularServiceIds: [],
  presentation: { languages: ["de"], features: { map: false, location: false } },
  seo: { title: name },
  analytics: { enabled: true, siteId: 8, endpoint },
};

type Scenario = {
  page: Page;
  request: APIRequestContext;
  url: string;
  state: string;
  events: Awaited<ReturnType<typeof observeUsage>>;
};
async function checkBlock(page: Page, url: string) {
  await page.goto(`${url}/?area=10688&service=101688305`);
  await expect(page.getByText(/Ein externer Zugang ist vorübergehend deaktiviert/)).toBeVisible();
}
async function checkInitial({ page, request, url, state, events }: Scenario, old: string) {
  const { tracking, usage } = events;
  const first = {
    ...initial,
    areas: { "10688": "Falkensee" },
    presentation: { hero: "havel.png" },
    popularServiceIds: ["101", "101688305"],
  };
  stage(old, first);
  const asset = join(old, initial.portalId, "assets");
  mkdirSync(asset);
  copyFileSync("apps/portal/sample/havel.png", join(asset, "havel.png"));
  activate(state, old);
  writeFileSync(
    join(state, "blocklist.json"),
    JSON.stringify({
      havelland: [
        "https://serviceportal.gemeinsamonline.de/Onlinedienste/Service/Entry/WOGEMIZUEA",
      ],
    }),
  );

  await checkBlock(page, url);
  await expect
    .poll(() => usage)
    .toContainEqual({ action: "service_view", status: 204, data: null, referrer: undefined });
  const home = await page.goto(url);
  expect(home?.status()).toBe(200);
  await expect(page.locator(".popular .row")).toHaveCount(1);
  await expect(page.locator(".popular .row")).toContainText("Wohngeld");
  await expect(page).toHaveTitle(initial.name.de);
  expect(await (await request.get(`${url}/sitemap.xml`)).text()).toContain("/de/karte/");
  const media = await page.locator(".hero-landscape").getAttribute("src");
  expect((await request.get(url + media)).status()).toBe(200);
  const help = page.locator(".help-heading p");
  await page.goto(`${url}/de/hilfe/`);
  await expect(help).toHaveText(initial.help.de);
  const update = "Bitte wählen Sie zuerst Ihren Ort aus.";
  stage(old, { ...first, version: 2, help: { ...initial.help, de: update } });
  await page.reload();
  await expect(help).toHaveText(initial.help.de);
  activate(state, old);
  await page.reload();
  await expect(help).toHaveText(update);
  expect(tracking).toEqual([]);
  usage.length = 0;

  return { media, help, update };
}
async function checkReplacement(
  { page, request, url, state, events }: Scenario,
  replacement: string,
  media: string | null,
) {
  const { tracking, usage } = events;
  stage(replacement, city);
  activate(state, replacement);
  const response = await page.goto(`${url}/?ref=test`);
  expect(await response?.text()).toContain("statistics.example");
  await expect(page).toHaveTitle("Musterstadt");
  await expect(page.locator(".hero")).toHaveCSS("background-color", "rgb(196, 77, 54)");
  await expect(page.locator(".region")).toHaveCSS("color", "rgb(56, 56, 56)");
  await expect(page.locator(".region")).not.toHaveCSS("background-color", "rgb(234, 245, 251)");
  await expect.poll(() => tracking.length).toBeGreaterThan(0);
  await expect(page.locator("header nav a").filter({ hasText: "Wohngeld" })).toHaveAttribute(
    "href",
    /101688305/,
  );
  await expect
    .poll(() => usage)
    .toContainEqual({ action: "portal_open", status: 204, data: null, referrer: undefined });
  expect(tracking[0]).toContain("idsite=8");
  expect(tracking[0]).not.toMatch(/ref|test|10547/);
  await expect(page.locator('link[hreflang="en"]')).toHaveCount(0);
  expect((await request.get(url + media)).status()).toBe(404);
  expect((await request.get(url + media?.replace(".png", "-800.webp"))).status()).toBe(404);
  expect(await page.content()).not.toMatch(/havelland|havel[.]png|rathenow/i);
  expect(await (await request.get(`${url}/sitemap.xml`)).text()).not.toContain("/de/karte/");
  stage(replacement, { ...city, domains: [] });
  expect(() => activate(state, replacement)).toThrow();
}
test("E2E-07 und E2E-08 · Paketwechsel, Neustart und Rücknahme im selben Build", async ({
  page,
  request,
}) => {
  const root = mkdtempSync(join(tmpdir(), "wechsel-"));
  const state = join(root, "state"),
    old = join(root, "a"),
    replacement = join(root, "b");

  const events = await observeUsage(page);
  let app = await launch(state);
  try {
    expect((await request.get(app.url)).status()).toBe(503);

    const scenario = { page, request, url: app.url, state, events };
    const { media, help, update } = await checkInitial(scenario, old);
    await checkReplacement(scenario, replacement, media);
    await app.close();
    app = await launch(state);
    await page.goto(app.url);
    await expect(page).toHaveTitle("Musterstadt");
    activate(state);
    await page.goto(app.url);
    await expect(page).toHaveTitle(initial.name.de);
    expect(await page.content()).not.toContain(endpoint);
    await page.goto(`${app.url}/de/hilfe/`);
    await expect(help).toHaveText(update);

    await checkBlock(page, app.url);
  } finally {
    await app.close();
    rmSync(root, { recursive: true, force: true });
  }
});
