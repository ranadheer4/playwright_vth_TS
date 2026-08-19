import { test, expect } from "@playwright/test";
import { getEnvironmentBasePath, getEnvironmentUserDetails, Roles } from "tests/util";
import { LoginPage } from "page-objects/LoginPage";
import { testData } from "tests/data/testData";

const basePath = getEnvironmentBasePath();
const userDetails = getEnvironmentUserDetails(Roles.SuperAdmin);

test.describe("Super Admin Login", () => {
  test("valid login", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(userDetails.username, userDetails.password);
    await loginPage.verifyLogin();
  });

  test("invalid email", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(testData.invalidUsername, userDetails.password);
    await loginPage.verifyErrorMessage("User with the email does not exist");
  });

  test("invalid password", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(userDetails.username, testData.invalidPassword);
    await loginPage.verifyErrorMessage("Invalid login credentials");
  });

  test("both invalid", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(testData.invalidUsername, testData.invalidPassword);
    await loginPage.verifyErrorMessage("User with the email does not exist");
  });

  test("empty email", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login("", userDetails.password);
    await loginPage.verifyFieldError("email", ["Email ID is required", "Invalid Email ID"]);
  });

  test("empty password", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(userDetails.username, "");
    await loginPage.verifyFieldError("password", ["Password is required", "Password must contain at least 6 characters"]);
  });

  test("whitespace email", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(" ", userDetails.password);
    await loginPage.verifyFieldError("email", ["Email ID is required", "Invalid Email ID"]);
  });

  test("whitespace password", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(userDetails.username, " ");
    await loginPage.verifyFieldError("password", ["Password is required", "Password must contain at least 6 characters"]);
  });

  test("sql injection email", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login("' OR '1'='1'", userDetails.password);
    await loginPage.verifyFieldError("email", ["Email ID is required", "Invalid Email ID"]);
  });

  test("sql injection password", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(userDetails.username, "' OR '1'='1'");
    await loginPage.verifyErrorMessage("Invalid login credentials");
  });

  test("xss injection email", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login("<script>alert('XSS')</script>", userDetails.password);
    await loginPage.verifyFieldError("email", ["Email ID is required", "Invalid Email ID"]);
  });

  test("xss injection password", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(userDetails.username, "<script>alert('XSS')</script>");
    await loginPage.verifyErrorMessage("Invalid login credentials");
  });

  test("session creation after login", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(userDetails.username, userDetails.password);
    await loginPage.verifyLogin();
    await loginPage.verifySessionCreation();
  });

  test("session persistence after refresh", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await loginPage.login(userDetails.username, userDetails.password);
    await loginPage.verifyLogin();
    await loginPage.verifySessionCreation();
    await page.reload();
    await loginPage.verifyLogin();
    await loginPage.verifySessionCreation();
    await page.goto(`${basePath}/dashboard`);
    await expect(page).toHaveURL(/.*\/dashboard/);
  });

  test("password masking", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await page.fill('[data-testid="password_input"]', testData.employees.basicDetails.password);
    const inputType = await page.getAttribute('[data-testid="password_input"]', "type");
    expect(inputType).toBe("password");
  });

  test("show/hide password toggle", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigateToLogin(basePath);
    await page.fill('[data-testid="password_input"]', testData.employees.basicDetails.password);
    let inputType = await page.getAttribute('[data-testid="password_input"]', "type");
    expect(inputType).toBe("password");
    await page.locator('[data-testid="password_input"]').locator('xpath=ancestor::div[contains(@class, "MuiInputBase-root")]').locator('button[type="button"]').click();
    inputType = await page.getAttribute('[data-testid="password_input"]', "type");
    expect(inputType).toBe("text");
  });
});
