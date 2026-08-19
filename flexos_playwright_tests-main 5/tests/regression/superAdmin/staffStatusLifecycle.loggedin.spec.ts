import { test } from '@playwright/test';
import { StaffManagementPage } from 'page-objects/StaffLifeCyclePage';
import { getEnvironmentBasePath } from 'tests/util';

test.describe('Staff mobile registration status lifecycle', () => {
  let basePath: string;
  let staffPage: StaffManagementPage;

  test.setTimeout(180000);

  test.beforeAll(() => {
    basePath = getEnvironmentBasePath();
  });

  test.beforeEach(async ({ page }) => {
    staffPage = new StaffManagementPage(page);
    await staffPage.navigateToMobileRegistrations(basePath);
  });

  test('Reject mobile registration, move back to pending, then approve staff', async () => {
    const staff = await staffPage.captureFirstMobileRegistrationRecord();

    await staffPage.openStaffDetails(staff.fullName);
    await staffPage.rejectStaff();

    await staffPage.navigateToMobileRegistrations(basePath);
    await staffPage.filterByStatus('Rejected');
    await staffPage.searchMobileRegistrations(staff.firstName);
    await staffPage.verifyStaffInList(staff.fullName);
    await staffPage.selectStaffRow(staff.fullName);
    await staffPage.moveSelectedStaffToPending();

    await staffPage.clearFilters();
    await staffPage.searchMobileRegistrations(staff.firstName);
    await staffPage.verifyStaffInList(staff.fullName);
    await staffPage.openStaffDetails(staff.fullName);
    await staffPage.approveStaff();

    await staffPage.verifyApprovedUsersPage();
    await staffPage.searchMobileRegistrations(staff.firstName);
    await staffPage.verifyStaffInList(staff.fullName);
  });
});
