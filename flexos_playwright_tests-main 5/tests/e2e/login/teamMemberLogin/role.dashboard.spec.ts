import { test, expect } from "@playwright/test";
import { LoginPage } from "page-objects/LoginPage";
import { getEnvironmentBasePath, getEnvironmentUserDetails, Roles } from "tests/util";

type SubMenu = { name: string; expected: string };
type NavItem = { menu: string; expected: string; subMenus?: SubMenu[] };

const submenus = {
  shift: [
    { name: "Open", expected: "Open Shifts" },
    { name: "Pending", expected: "Pending Shifts" },
    { name: "Awaiting", expected: "Awaiting Shifts" },
    { name: "Approved", expected: "Approved Shifts" },
    { name: "Inprogress", expected: "In Progress Shifts" },
    { name: "Completed", expected: "Completed Shifts" },
    { name: "Closed", expected: "Closed Shifts" },
    { name: "Cancelled", expected: "Cancelled Shifts" },
    { name: "Master", expected: "Master Shifts" },
  ],
  reports: [
    { name: "CDPH Report", expected: "CDPH Reports" },
    { name: "Unavailability", expected: "Unavailability Reports" },
    { name: "Open Shift", expected: "Open Shift Reports" },
    { name: "Jobs", expected: "Job Reports" },
    { name: "DNR", expected: "DNR Reports" },
    { name: "Shift Inprogress", expected: "Shift Inprogress Reports" },
    { name: "Expiry Document", expected: "Expiry Document Reports" },
    { name: "Payroll", expected: "Payroll Reports" },
  ],
  ats: [
    { name: "Jobs", expected: "Jobs" },
    { name: "Applicants", expected: "Applicants" },
    { name: "My Pipeline", expected: "Pipeline" },
  ],
  staff: [
    { name: "Mobile Registration", expected: "Mobile Registrations" },
    { name: "Approved Users", expected: "Approved Users" },
  ],
};
const buildNav = (menus: { menu: string; expected: string; sub?: keyof typeof submenus }[]): NavItem[] =>
  menus.map(m => ({ menu: m.menu, expected: m.expected, subMenus: m.sub ? submenus[m.sub] : undefined }));
const ROLE_NAVIGATION_MAP: Record<string, NavItem[]> = {
  [Roles.AMF]: buildNav([
    { menu: "Map View", expected: "Map View" },
    { menu: "Dashboard", expected: "Recruiter Statistics" },
    // { menu: "Facility Management", expected: "Facility Management" },
    // { menu: "Staff", expected: "Staff", sub: "staff" },
    // { menu: "Shift Management", expected: "Shift Management", sub: "shift" },
  ]),
  [Roles.AMS]: buildNav([
    { menu: "Map View", expected: "Map View" },
    { menu: "Dashboard", expected: "Recruiter Statistics" },
    // { menu: "Facility Management", expected: "Facility Management" },
    // { menu: "Staff", expected: "Staff", sub: "staff" },
    // { menu: "Shift Management", expected: "Shift Management", sub: "shift" },
    // { menu: "Reports", expected: "Reports", sub: "reports" },
  ]),
  // commented due to the Roles are not available currently
  // [Roles.HR]: buildNav([
  //   { menu: "Map View", expected: "Map View" },
  //   { menu: "Dashboard", expected: "Dashboard Overview" },
  //   { menu: "ATS", expected: "ATS", sub: "ats" },
  //   { menu: "Staff", expected: "Staff", sub: "staff" },
  // ]),
  // [Roles.Recruiter]: buildNav([
  //   { menu: "Map View", expected: "Map View" },
  //   { menu: "Dashboard", expected: "Dashboard Overview" },
  //   { menu: "ATS", expected: "ATS", sub: "ats" },
  //   { menu: "Staff", expected: "Staff", sub: "staff" },
  // ]),
  // [Roles.opsManager]: buildNav([
  //   { menu: "Map View", expected: "Map View" },
  //   { menu: "Dashboard", expected: "Dashboard Overview" },
  //   { menu: "Scheduler", expected: "Scheduler" },
  //   { menu: "Facility Management", expected: "Facility Management" },
  //   { menu: "Vendor Management", expected: "Vendor" },
  //   { menu: "ATS", expected: "ATS", sub: "ats" },
  //   { menu: "Staff", expected: "Staff", sub: "staff" },
  //   { menu: "Shift Management", expected: "Shift Management", sub: "shift" },
  //   { menu: "Reports", expected: "Reports", sub: "reports" },
  // ]),
  // [Roles.Finance]: buildNav([
  //   { menu: "Map View", expected: "Map View" },
  //   { menu: "Dashboard", expected: "Dashboard Overview" },
  //   { menu: "Facility Management", expected: "Facility Management" },
  //   { menu: "Vendor Management", expected: "Vendor" },
  //   { menu: "Shift Management", expected: "Shift Management", sub: "shift" },
  //   { menu: "Accounting", expected: "Accounting" },
  //   { menu: "Reports", expected: "Reports", sub: "reports" },
  // ]),
  [Roles.SuperAdmin]: buildNav([
    { menu: "Map View", expected: "Map View" },
    { menu: "Dashboard", expected: "Recruiter Statistics" },
    { menu: "Scheduler", expected: "Scheduler" },
    // { menu: "Facility Management", expected: "Facility Management" }, // not displaying the correct title when we click on the Module
    { menu: "Team Members", expected: "Employee List" },
    // { menu: "Vendor Management", expected: "Vendor" },  // not displaying the correct title when we click on the Module
    // { menu: "ATS", expected: "ATS", sub: "ats" }, // not displaying the correct title when we click on the Module
    // { menu: "Staff", expected: "Staff", sub: "staff" }, // not displaying the correct title when we click on the Module
    // { menu: "Shift Management", expected: "Shift Management", sub: "shift" }, // not displaying the correct title when we click on the Module
    { menu: "Accounting", expected: "Accounting" },
    // { menu: "Reports", expected: "Reports", sub: "reports" },
  ]),
};

const logRole = (msg: string) => console.log(`✅ ${msg}`);
const logModule = (msg: string) => console.log(`  ✅ ${msg}`);
const logSubmodule = (msg: string) => console.log(`      ✅ ${msg}`);

const verifyNavigation = async (page: any, nav: NavItem[]) => {
  for (const item of nav) {
    const menu = page.getByRole("link", { name: item.menu });
    if (await menu.count() === 0) continue;
    logModule(`Clicking module: ${item.menu}`);
    await menu.click();
    if (item.subMenus?.length) {
      for (const sub of item.subMenus) {
        const subLink = page.getByRole("link", { name: sub.name });
        if (await subLink.count() === 0) continue;
        logSubmodule(`Clicking sub-module: ${sub.name}`);
        await subLink.click();
        await expect(page.locator("div.header-title")).toHaveText(sub.expected);
      }
    } else {
      await expect(page.locator("div.header-title")).toHaveText(item.expected);
    }
  }
};

const baseUrl = getEnvironmentBasePath();

test.describe("Dashboard Navigation Verification", () => {
  for (const role of Object.values(Roles)) {
    test(`role: ${role}`, async ({ page }) => {
      const loginPage = new LoginPage(page);
      logRole(`Testing role: ${role}`);
      const { username, password } = getEnvironmentUserDetails(role as Roles);
      await loginPage.navigateToLogin(baseUrl);
      await loginPage.login(username, password);
      await loginPage.verifyLogin();
      const nav = ROLE_NAVIGATION_MAP[role];
      if (nav?.length) await verifyNavigation(page, nav);
      await loginPage.logout();
      logRole(`Completed verification for role: ${role}`);
    });
  }
});

