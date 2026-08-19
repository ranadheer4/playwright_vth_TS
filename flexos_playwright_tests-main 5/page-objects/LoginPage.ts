import { Page, Locator, expect } from "@playwright/test";

export class LoginPage {
  private page: Page;

  // --- Selectors DRY'd out as static (can be reused anywhere in class) ---
  private static SELECTORS = {
    email: '[data-testid="email_input"]',
    password: '[data-testid="password_input"]',
    loginBtn: '[data-testid="login_btn"]',
    toast: '.Toastify__toast[role="alert"]',
    userMenu: "//div[contains(@class, 'avatar-component')]/ancestor::div[contains(@style, 'cursor: pointer')]",
    logoutBtn: 'button:has-text("Log out")',
    confirmLogout: 'button:has-text("Logout")',
    mapViewNav: 'role=link[name="Map View"]',
    emailErr: '#email_input-helper-text',
    passwordErr: '#password_input-helper-text',
  };

  constructor(page: Page) {
    this.page = page;
  }

  async navigateToLogin(basePath: string) {
    await this.page.goto(`${basePath}/login`, { waitUntil: "domcontentloaded", timeout: 60000 });
  }

  async login(email: string, password: string) {
    await this.page.locator(LoginPage.SELECTORS.email).waitFor();
    await this.page.fill(LoginPage.SELECTORS.email, email);
    await this.page.fill(LoginPage.SELECTORS.password, password);
    await this.page.locator(LoginPage.SELECTORS.loginBtn).click();
  }

  async verifyLogin() {
    // DRY: Wait for URL or nav visibility as login success
    const byUrl = this.page.waitForURL(/\/(mapview|dashboard)(\b|\/)/, { timeout: 30000 }).then(() => true).catch(() => false);
    const byNav = this.page.locator(LoginPage.SELECTORS.mapViewNav).waitFor({ state: 'visible', timeout: 30000 }).then(() => true).catch(() => false);
    const [okUrl, okNav] = await Promise.all([byUrl, byNav]);
    if (okUrl || okNav) return;
    let toast = '';
    try {
      toast = (await this.page.locator(LoginPage.SELECTORS.toast).textContent())?.trim() || '';
    } catch {}
    throw new Error(`Login failed: still on ${this.page.url()}${toast ? `; UI error: ${toast}` : ''}`);
  }

  async verifyErrorMessage(expected: string) {
    const toast = this.page.locator(LoginPage.SELECTORS.toast);
    await expect(toast).toBeVisible();
    await expect(toast).toContainText(expected);
  }

  async verifyFieldError(field: 'email' | 'password', expected: string[]) {
    const sel = field === 'email' ? LoginPage.SELECTORS.emailErr : LoginPage.SELECTORS.passwordErr;
    const err = this.page.locator(sel);
    await expect(err).toBeVisible();
    const text = (await err.textContent())?.trim() || '';
    if (!expected.includes(text)) {
      throw new Error(`Unexpected ${field} error: "${text}". Expected: ${expected.join(', ')}`);
    }
  }

  async verifySessionCreation() {
    await this.page.locator(LoginPage.SELECTORS.mapViewNav).waitFor({ state: 'visible', timeout: 10000 });
  }

  async logout() {
    await this.page.locator(LoginPage.SELECTORS.userMenu).click();
    await this.page.locator(LoginPage.SELECTORS.logoutBtn).click();
    await this.page.locator(LoginPage.SELECTORS.confirmLogout).click();
    await expect(this.page).toHaveURL(/\/login/, { timeout: 10000 });
  }
}