import { Locator, Page, expect } from '@playwright/test';
import { testData } from 'tests/data/testData';

type StaffRecord = {
  fullName: string;
  firstName: string;
};

export class StaffManagementPage {
  private readonly page: Page;
  private readonly mobileRegistrationsTitle: Locator;
  private readonly approvedUsersTitle: Locator;
  private readonly searchInput: Locator;
  private readonly filtersButton: Locator;
  private readonly clearAllButton: Locator;
  private readonly toast: Locator;
  private readonly staffRows: Locator;
  private readonly staffNameLinks: Locator;
  private readonly firstStaffRowWithName: Locator;
  private readonly firstStaffNameLink: Locator;
  private readonly pageBody: Locator;
  private readonly statusOptions: Locator;
  private readonly filtersPanel: Locator;
  private readonly statusFilterInput: Locator;
  private readonly applyFiltersButton: Locator;
  private readonly rejectButton: Locator;
  private readonly rejectDialog: Locator;
  private readonly rejectStaffButton: Locator;
  private readonly moveToPendingButton: Locator;
  private readonly approveButton: Locator;
  private readonly approveDialog: Locator;
  private readonly accountManagerSearchInput: Locator;
  private readonly approveSaveButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.mobileRegistrationsTitle = this.page.locator('.header-title').filter({ hasText: 'Mobile Registrations' });
    this.approvedUsersTitle = this.page.locator('.header-title').filter({ hasText: 'Approved Users' });
    this.searchInput = this.page.locator('#search_input');
    this.filtersButton = this.page.getByRole('button', { name: /Filters/ });
    this.clearAllButton = this.page.getByRole('button', { name: 'Clear All' }).first();
    this.toast = this.page.locator('.Toastify__toast[role="alert"], .Toastify__toast');
    this.staffRows = this.page.locator('tr.ant-table-row');
    this.staffNameLinks = this.page.locator('.table-cell-link');
    this.firstStaffRowWithName = this.staffRows.filter({ has: this.staffNameLinks }).first();
    this.firstStaffNameLink = this.firstStaffRowWithName.locator('.table-cell-link').first();
    this.pageBody = this.page.locator('body');
    this.statusOptions = this.page.locator('[role="option"], li, .MuiAutocomplete-option');
    this.filtersPanel = this.page.locator('[role="dialog"], .MuiDrawer-root, .MuiModal-root').filter({ hasText: 'Filters' }).last();
    this.statusFilterInput = this.filtersPanel.locator('input[placeholder="Select Status"]').first();
    this.applyFiltersButton = this.filtersPanel.getByRole('button', { name: 'Apply Filters' });
    this.rejectButton = this.page.getByRole('button', { name: 'Reject' });
    this.rejectDialog = this.page.locator('[role="dialog"], .MuiDialog-root, .MuiModal-root').filter({ hasText: 'Reject Staff Registration' }).last();
    this.rejectStaffButton = this.rejectDialog.getByRole('button', { name: 'Reject Staff' });
    this.moveToPendingButton = this.page.getByRole('button', { name: /Move to Pending/i });
    this.approveButton = this.page.getByRole('button', { name: 'Approve' });
    this.approveDialog = this.page.locator('[role="dialog"], .MuiDialog-root, .MuiModal-root').filter({ hasText: 'Assign to Account Manager' }).last();
    this.accountManagerSearchInput = this.approveDialog.getByPlaceholder('Search Accounting Manager').first();
    this.approveSaveButton = this.approveDialog.getByRole('button', { name: 'Save' });
  }

  async navigateToMobileRegistrations(basePath: string) {
    await this.page.goto(`${basePath}/staff/list`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await this.waitForListToLoad();
    await expect(this.mobileRegistrationsTitle).toBeVisible();
  }

  async navigateToApprovedUsers(basePath: string) {
    await this.page.goto(`${basePath}/staff/approvedList`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await this.waitForListToLoad();
    await expect(this.approvedUsersTitle).toBeVisible();
  }

  async captureFirstMobileRegistrationRecord(): Promise<StaffRecord> {
    const row = this.firstStaffRowWithName;
    await expect(row).toBeVisible({ timeout: 30000 });

    const fullName = (await this.firstStaffNameLink.innerText()).trim();
    if (!fullName) throw new Error('First staff row did not contain a staff name');

    return {
      fullName,
      firstName: fullName.split(/\s+/)[0],
    };
  }

  async openStaffDetails(fullName: string) {
    await this.staffNameLink(fullName).click();
    await this.page.waitForURL(/\/staff\/view\//, { timeout: 30000 });
    await this.waitForPageToSettle();
    await expect(this.pageBody).toContainText(fullName);
  }

  async rejectStaff(reason = 'Background Verification Failed') {
    await this.rejectButton.click();
    await expect(this.rejectDialog).toBeVisible();
    await this.rejectDialog.getByText(reason, { exact: true }).click();
    await expect(this.rejectStaffButton).toBeEnabled();
    await this.rejectStaffButton.click();
    await this.verifySuccessToast(/reject|success/i);
  }

  async filterByStatus(status: 'Pending' | 'Rejected' | 'Approved') {
    await this.filtersButton.click();
    await expect(this.filtersPanel).toBeVisible();
    await this.statusFilterInput.click();
    await this.statusOptions.filter({ hasText: status }).last().click();
    await this.applyFiltersButton.click();
    await this.waitForListToLoad();
  }

  async searchMobileRegistrations(searchTerm: string) {
    await this.searchInput.fill(searchTerm);
    await this.waitForListToLoad();
  }

  async clearFilters() {
    await this.clearAllButton.click();
    await this.waitForListToLoad();
  }

  async verifyStaffInList(fullName: string) {
    await expect(this.staffRow(fullName)).toBeVisible({ timeout: 30000 });
  }

  async selectStaffRow(fullName: string) {
    const row = this.staffRow(fullName);
    await expect(row).toBeVisible({ timeout: 30000 });
    await row.locator('input[type="checkbox"]').first().check({ force: true });
  }

  async moveSelectedStaffToPending() {
    await this.moveToPendingButton.click();
    await this.verifySuccessToast(/pending|success|moved/i);
    await this.waitForListToLoad();
  }

  async approveStaff(accountManagerName = testData.staff.nurseChampionName) {
    await this.approveButton.click();
    await expect(this.approveDialog).toBeVisible();

    await this.accountManagerSearchInput.fill(accountManagerName);
    await this.waitForPageToSettle();

    const accountManagerRadio = this.approveDialog.getByRole('radio', { name: new RegExp(accountManagerName, 'i') }).first();
    await expect(accountManagerRadio).toBeVisible({ timeout: 15000 });
    await accountManagerRadio.click();
    await expect(accountManagerRadio).toBeChecked({ timeout: 10000 });

    await expect(this.approveSaveButton).toBeEnabled({ timeout: 10000 });
    await this.approveSaveButton.click();
    await this.verifySuccessToast(/approv|success/i);
    await this.page.waitForURL(/\/staff\/approvedList/, { timeout: 30000 });
    await this.waitForListToLoad();
  }

  async verifyApprovedUsersPage() {
    await expect(this.approvedUsersTitle).toBeVisible({ timeout: 30000 });
    await expect(this.page).toHaveURL(/\/staff\/approvedList/);
  }

  private staffRow(fullName: string) {
    return this.staffRows.filter({ hasText: fullName }).first();
  }

  private staffNameLink(fullName: string) {
    return this.staffNameLinks.filter({ hasText: fullName }).first();
  }

  private async verifySuccessToast(expected: RegExp) {
    const matchingToast = this.toast.filter({ hasText: expected }).last();
    await expect(matchingToast).toBeVisible({ timeout: 15000 });
  }

  private async waitForListToLoad() {
    await this.page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
    await expect(this.searchInput).toBeVisible({ timeout: 30000 });
    await this.staffRows.first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
  }

  private async waitForPageToSettle() {
    await this.page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
    await this.page.waitForTimeout(500);
  }

}
