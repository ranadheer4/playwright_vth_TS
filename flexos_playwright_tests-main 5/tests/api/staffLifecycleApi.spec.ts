import { APIRequestContext, expect, test } from '@playwright/test';
import {
  getApprovedStaffListPayload,
  getAssignNurseChampionPayload,
  getInvalidObjectId,
  getMobileRegistrationListPayload,
  getRecoverStaffPayload,
  getRejectStaffPayload,
  staffLifecycleNegativeTests,
} from 'api/staffLifecycleFactory';
import { createApiContext } from 'tests/util/apiClient';
import { testData } from 'tests/data/testData';
import {
  validateFieldTypes,
  validateFieldsExist,
  validateFieldsNotEmpty,
  validateResponseWrapper,
} from 'tests/util/common';
import { log } from 'tests/util/logger';

const HCP_BASE = '/hcp';
const USER_LITE_BASE = '/user/lite';
const RESPONSE_WRAPPER_FIELDS = ['message', 'success'];
const DATA_RESPONSE_WRAPPER_FIELDS = ['message', 'data', 'success'];
const STAFF_LIST_FIELDS = ['_id', 'first_name', 'last_name', 'email', 'hcp_type', 'status', 'is_active', 'user_id'];
const STAFF_LIST_STRING_FIELDS = ['_id', 'first_name', 'last_name', 'email', 'hcp_type', 'status', 'user_id'];
const STAFF_DETAIL_FIELDS = [...STAFF_LIST_FIELDS, 'is_approved', 'is_applicant', 'address', 'notification_preferences'];

type StaffListItem = {
  _id: string;
  first_name: string;
  last_name: string;
  email: string;
  hcp_type: string;
  status: string;
  is_approved?: boolean;
  is_active: boolean;
  user_id: string;
};

type NurseChampion = {
  _id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
};

test.describe('Staff Status Lifecycle API Tests:', () => {
  test.describe.configure({ mode: 'serial' });

  let apiContext: APIRequestContext;

  test.beforeAll(async () => {
    apiContext = await createApiContext();
  });

  test.afterAll(async () => {
    await apiContext.dispose();
  });

  const parseJson = async (response: Awaited<ReturnType<APIRequestContext['get']>>) => {
    return response.json().catch(async () => ({
      raw: await response.text().catch(() => ''),
    }));
  };

  const logFailure = (action: string, status: number, body: unknown) => {
    log.error(`${action} failed with status ${status}`);
    log.error(`Response body: ${JSON.stringify(body, null, 2)}`);
  };

  const listStaff = async (payload = getMobileRegistrationListPayload()) => {
    const response = await apiContext.post(`${HCP_BASE}/list`, { data: payload });
    const body = await parseJson(response);

    if (response.status() !== 200) {
      logFailure('List staff', response.status(), body);
    }

    expect(response.status()).toBe(200);
    validateResponseWrapper(body, DATA_RESPONSE_WRAPPER_FIELDS);
    validateFieldsExist(body.data, ['docs', 'page', 'limit', 'pages', 'total']);
    expect(Array.isArray(body.data.docs)).toBe(true);

    return body.data.docs as StaffListItem[];
  };

  const getFirstPendingStaff = async () => {
    const staffRecords = await listStaff(getMobileRegistrationListPayload());
    const staff = staffRecords.find(record => record.status === 'pending' && record._id && record.first_name);

    expect(staff, 'Expected at least one pending mobile registration staff record for lifecycle API test').toBeTruthy();
    return staff!;
  };

  const getStaffDetails = async (hcpId: string) => {
    const response = await apiContext.get(`${HCP_BASE}/${hcpId}`);
    const body = await parseJson(response);

    if (response.status() !== 200) {
      logFailure(`Get staff ${hcpId}`, response.status(), body);
    }

    expect(response.status()).toBe(200);
    validateResponseWrapper(body, DATA_RESPONSE_WRAPPER_FIELDS);
    validateFieldsExist(body.data, STAFF_DETAIL_FIELDS);
    validateFieldsNotEmpty(body.data, ['_id', 'first_name', 'last_name', 'email', 'hcp_type', 'status']);

    return body.data;
  };

  const getNurseChampion = async (search = testData.staff.nurseChampionName) => {
    const response = await apiContext.get(`${USER_LITE_BASE}?role=nurse_champion&is_active=true&search=${encodeURIComponent(search)}`);
    const body = await parseJson(response);

    if (response.status() !== 200) {
      logFailure('Get nurse champion lookup', response.status(), body);
    }

    expect(response.status()).toBe(200);
    validateResponseWrapper(body, DATA_RESPONSE_WRAPPER_FIELDS);
    expect(Array.isArray(body.data)).toBe(true);

    const nurseChampion = (body.data as NurseChampion[]).find(user => user.role === 'nurse_champion' && user._id);
    expect(nurseChampion, `Expected an active nurse champion matching "${search}"`).toBeTruthy();

    return nurseChampion!;
  };

  const validateStaffListRecord = (staff: StaffListItem, expectedStatus: string) => {
    validateFieldsExist(staff, STAFF_LIST_FIELDS);
    validateFieldsNotEmpty(staff, ['_id', 'first_name', 'last_name', 'email', 'hcp_type', 'status']);
    validateFieldTypes(staff, STAFF_LIST_STRING_FIELDS, ['is_active']);
    expect(staff.status).toBe(expectedStatus);
  };

  test('List pending mobile registrations and validate staff table contract', async () => {
    const staffRecords = await listStaff(getMobileRegistrationListPayload());

    expect(staffRecords.length).toBeGreaterThan(0);
    validateStaffListRecord(staffRecords[0], 'pending');
    expect(staffRecords[0].is_active).toBe(true);
  });

  test('Get staff details for a pending mobile registration', async () => {
    const staff = await getFirstPendingStaff();
    const staffDetails = await getStaffDetails(staff._id);

    expect(staffDetails._id).toBe(staff._id);
    expect(staffDetails.first_name).toBe(staff.first_name);
    expect(staffDetails.last_name).toBe(staff.last_name);
    expect(staffDetails.status).toBe('pending');
    expect(staffDetails.is_approved).toBe(false);
    expect(staffDetails.is_applicant).toBe(false);
  });

  test('Reject, recover to pending, assign nurse champion, approve, and validate approved list', async () => {
    test.setTimeout(120000);

    const staff = await getFirstPendingStaff();
    const firstNameSearch = staff.first_name;
    log.info(`Lifecycle API staff selected: ${staff._id} - ${staff.first_name} ${staff.last_name}`);

    const rejectResponse = await apiContext.patch(`${HCP_BASE}/${staff._id}/reject`, {
      data: getRejectStaffPayload(),
    });
    const rejectBody = await parseJson(rejectResponse);

    if (rejectResponse.status() !== 200) {
      logFailure('Reject staff', rejectResponse.status(), rejectBody);
    }

    expect(rejectResponse.status()).toBe(200);
    validateResponseWrapper(rejectBody, RESPONSE_WRAPPER_FIELDS);
    expect(rejectBody.message).toMatch(/staff rejected/i);

    const rejectedRecords = await listStaff(getMobileRegistrationListPayload({
      search: firstNameSearch,
      status: 'rejected',
      is_approved: false,
    }));
    const rejectedStaff = rejectedRecords.find(record => record._id === staff._id);
    expect(rejectedStaff, 'Rejected staff should be searchable by first name in rejected status list').toBeTruthy();
    validateStaffListRecord(rejectedStaff!, 'rejected');

    const recoverResponse = await apiContext.patch(`${HCP_BASE}/recover`, {
      data: getRecoverStaffPayload([staff._id]),
    });
    const recoverBody = await parseJson(recoverResponse);

    if (recoverResponse.status() !== 200) {
      logFailure('Recover staff to pending', recoverResponse.status(), recoverBody);
    }

    expect(recoverResponse.status()).toBe(200);
    validateResponseWrapper(recoverBody, RESPONSE_WRAPPER_FIELDS);
    expect(recoverBody.message).toMatch(/moved to pending/i);

    const pendingRecords = await listStaff(getMobileRegistrationListPayload({
      search: firstNameSearch,
      status: 'pending',
      is_approved: false,
    }));
    const pendingStaff = pendingRecords.find(record => record._id === staff._id);
    expect(pendingStaff, 'Recovered staff should return to pending mobile registrations').toBeTruthy();
    validateStaffListRecord(pendingStaff!, 'pending');

    const nurseChampion = await getNurseChampion();
    const assignResponse = await apiContext.put(`${HCP_BASE}/${staff._id}`, {
      data: getAssignNurseChampionPayload(nurseChampion._id),
    });
    const assignBody = await parseJson(assignResponse);

    if (assignResponse.status() !== 200) {
      logFailure('Assign nurse champion before approval', assignResponse.status(), assignBody);
    }

    expect(assignResponse.status()).toBe(200);
    validateResponseWrapper(assignBody, DATA_RESPONSE_WRAPPER_FIELDS);
    expect(assignBody.message).toMatch(/edited successfully/i);
    expect(assignBody.data._id).toBe(staff._id);
    expect(assignBody.data.nurse_champion_id).toBe(nurseChampion._id);

    const approveResponse = await apiContext.post(`${HCP_BASE}/${staff._id}/approve/${nurseChampion._id}`, {
      data: {},
    });
    const approveBody = await parseJson(approveResponse);

    if (approveResponse.status() !== 200) {
      logFailure('Approve staff', approveResponse.status(), approveBody);
    }

    expect(approveResponse.status()).toBe(200);
    validateResponseWrapper(approveBody, RESPONSE_WRAPPER_FIELDS);
    expect(approveBody.message).toMatch(/staff approved/i);

    const approvedDetails = await getStaffDetails(staff._id);
    expect(approvedDetails.status).toBe('approved');
    expect(approvedDetails.is_approved).toBe(true);
    expect(approvedDetails.is_nc_assigned).toBe(true);
    expect(approvedDetails.nurse_champion_id).toBe(nurseChampion._id);
    expect(approvedDetails.approved_date).toBeTruthy();
    validateFieldsExist(approvedDetails.approved_details, ['approver_name', 'approved_by', 'approved_date']);

    const approvedRecords = await listStaff(getApprovedStaffListPayload({ search: firstNameSearch }));
    const approvedStaff = approvedRecords.find(record => record._id === staff._id);
    expect(approvedStaff, 'Approved staff should be searchable from approved users list').toBeTruthy();
    validateStaffListRecord(approvedStaff!, 'approved');
  });

  test('Nurse champion lookup returns active account manager options for approval popup', async () => {
    const nurseChampion = await getNurseChampion();

    validateFieldsExist(nurseChampion, ['_id', 'first_name', 'last_name', 'email', 'role']);
    validateFieldsNotEmpty(nurseChampion, ['_id', 'first_name', 'email', 'role']);
    expect(nurseChampion.role).toBe('nurse_champion');
  });

  test('Recover API rejects empty HCP id list', async () => {
    const response = await apiContext.patch(`${HCP_BASE}/recover`, {
      data: getRecoverStaffPayload([]),
    });
    const body = await parseJson(response);

    expect([400, 422]).toContain(response.status());
    expect(body.success).toBe(false);
  });

  for (const negativeTest of staffLifecycleNegativeTests) {
    test(`Negative: ${negativeTest.name}`, async () => {
      const invalidHcpId = getInvalidObjectId();
      const nurseChampion = negativeTest.name.includes('approve') ? await getNurseChampion() : undefined;
      const endpoint = negativeTest.endpoint(invalidHcpId, nurseChampion?._id ?? getInvalidObjectId());
      const options = 'payload' in negativeTest ? { data: negativeTest.payload() } : undefined;
      const response = await apiContext[negativeTest.method](endpoint, options);
      const body = await parseJson(response);

      expect(negativeTest.expectedStatuses).toContain(response.status());
      expect(body.success).not.toBe(true);
    });
  }
});
