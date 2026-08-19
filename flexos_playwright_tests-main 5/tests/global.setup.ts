import { test as setup } from "@playwright/test";
import { getEnvironmentBasePath, getEnvironmentUserDetails, Roles, getEnvironmentBasePathForAPI } from "./util";
import { LoginPage } from "page-objects/LoginPage";
import { STORAGE_STATE_AMF, STORAGE_STATE_AMS, STORAGE_STATE_SUPER_ADMIN, STORAGE_STATE_TOKEN } from "playwright.config";
import pino from "pino";
import { request } from "@playwright/test";
import fs from "fs";
import path from "path";

const log = pino({ level: "info" });

const basePath = getEnvironmentBasePath();
const basePathAPI = getEnvironmentBasePathForAPI();
const amfUserDetails = getEnvironmentUserDetails(Roles.AMF);
const amsUserDetails = getEnvironmentUserDetails(Roles.AMS);
const superAdminUserDetails = getEnvironmentUserDetails(Roles.SuperAdmin);

function ensureDir(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function saveApiToken(credentials: { username: string; password: string }, filePath: string) {
  const apiContext = await request.newContext();
  const res = await apiContext.post(`${basePathAPI}/login`, {
    data: { email: credentials.username, password: credentials.password },
    headers: { "Content-Type": "application/json", Accept: "application/json" },
  });
  const body = await res.json();
  if (!res.ok()) throw new Error(`Login failed: ${res.status()} - ${JSON.stringify(body)}`);
  ensureDir(filePath);
  fs.writeFileSync(filePath, JSON.stringify({ accessToken: body.data.token }));
}

// ─── API Token Setup ─────────────────────────────────────────────────────────

setup("setup super admin user API session", async () => {
  log.info("🔄 Logging in for Super Admin API token setup...");
  await saveApiToken(superAdminUserDetails, STORAGE_STATE_TOKEN);
  log.info(`✅ Super Admin API token saved to ${STORAGE_STATE_TOKEN}`);
});

setup("setup AMF user API session", async () => {
  log.info("🔄 Logging in for AMF API token setup...");
  const amfTokenPath = STORAGE_STATE_TOKEN.replace("apiToken.json", "amf.apiToken.json");
  await saveApiToken(amfUserDetails, amfTokenPath);
  log.info(`✅ AMF API token saved to ${amfTokenPath}`);
});

setup("setup AMS user API session", async () => {
  log.info("🔄 Logging in for AMS API token setup...");
  const amsTokenPath = STORAGE_STATE_TOKEN.replace("apiToken.json", "ams.apiToken.json");
  await saveApiToken(amsUserDetails, amsTokenPath);
  log.info(`✅ AMS API token saved to ${amsTokenPath}`);
});

// ─── Browser Session Setup ────────────────────────────────────────────────────

setup("setup super admin browser session", async ({ page }) => {
  log.info("🔄 Setting up Super Admin browser session...");
  const loginPage = new LoginPage(page);
  await loginPage.navigateToLogin(basePath);
  await loginPage.login(superAdminUserDetails.username, superAdminUserDetails.password);
  await loginPage.verifyLogin();
  ensureDir(STORAGE_STATE_SUPER_ADMIN);
  await page.context().storageState({ path: STORAGE_STATE_SUPER_ADMIN });
  log.info(`✅ Super Admin browser session saved to ${STORAGE_STATE_SUPER_ADMIN}`);
});

setup("setup AMF browser session", async ({ page }) => {
  log.info("🔄 Setting up AMF browser session...");
  const loginPage = new LoginPage(page);
  await loginPage.navigateToLogin(basePath);
  await loginPage.login(amfUserDetails.username, amfUserDetails.password);
  await loginPage.verifyLogin();
  ensureDir(STORAGE_STATE_AMF);
  await page.context().storageState({ path: STORAGE_STATE_AMF });
  log.info(`✅ AMF browser session saved to ${STORAGE_STATE_AMF}`);
});

setup("setup AMS browser session", async ({ page }) => {
  log.info("🔄 Setting up AMS browser session...");
  const loginPage = new LoginPage(page);
  await loginPage.navigateToLogin(basePath);
  await loginPage.login(amsUserDetails.username, amsUserDetails.password);
  await loginPage.verifyLogin();
  ensureDir(STORAGE_STATE_AMS);
  await page.context().storageState({ path: STORAGE_STATE_AMS });
  log.info(`✅ AMS browser session saved to ${STORAGE_STATE_AMS}`);
});