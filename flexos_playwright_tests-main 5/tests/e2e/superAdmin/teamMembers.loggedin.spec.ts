import { APIRequestContext, expect, Response, test } from '@playwright/test';
import { getCreateEmployeePayload } from 'api/employeeFactory';
import { EmployeePage } from 'page-objects/EmployeeManagementPage';
import { getEnvironmentBasePath, getEnvironmentBasePathForAPI } from 'tests/util';
import { createApiContext } from 'tests/util/apiClient';
import {
    getEmployeeCreationApiValidationData,
    getEmployeeEditApiValidationData,
} from 'tests/util/employeeDataBuilder';
import {
    attachJson,
    getEmployeeFromListResponse,
    getPrintableEmployeeRecord,
    validateCreateEmployeeApiData,
    validateCreatedEmployeeDbRecord,
    validateEditEmployeeApiData,
    validateListEmployeeApiData,
    validateUpdatedEmployeeDbRecord,
} from 'tests/util/employeeValidationUtils';
import { log } from 'tests/util/logger';
import { findUserByIdFromRawMongoApi } from 'tests/util/rawMongoClient';

test.describe('Team Members e2e tests:', () => {
    let basePath: string;
    let apiBasePath: string;
    let employeePage: EmployeePage;
    let apiContext: APIRequestContext;

    test.beforeAll(async () => {
        basePath = getEnvironmentBasePath();
        apiBasePath = getEnvironmentBasePathForAPI();
        apiContext = await createApiContext();
    });

    test.afterAll(async () => {
        await apiContext.dispose();
    });

    test.beforeEach(async ({ page }) => {
        employeePage = new EmployeePage(page);
        await employeePage.navigateToEmployeePage(basePath);
    });

    test('Create employee from UI and validate create API, list API, DB record data, and UI table data', async ({
        page,
    }, testInfo) => {
        const testEmployee = getEmployeeCreationApiValidationData();
        const { employee, address, gender, role } = testEmployee;
        let createdEmployee: any;
        let employeeFromList: any;

        const createUserUrl = `${apiBasePath}/user`;
        const listUserUrl = `${apiBasePath}/user/list`;
        const isCreateUserResponse = (response: Response) =>
            response.url() === createUserUrl && response.request().method() === 'POST';
        const isListUserResponse = (response: Response) =>
            response.url() === listUserUrl && response.request().method() === 'POST';

        await test.step('Create Employee from UI', async () => {
            await attachJson(testInfo, 'create-ui-test-data.json', testEmployee); // Shows generated data entered in the create form.
            await employeePage.clickAddEmployee();
            await employeePage.verifyAddEmployeePage();
            await employeePage.fillBasicInformation(employee);
            await employeePage.selectGender(gender.ui);
            await employeePage.selectRole(role.ui);
            await employeePage.selectState(address.state);
            await employeePage.fillAddressInformation(address);
        });

        await test.step('Capture create API request, validate payload and response data', async () => {
            // Capture the create API fired by the UI and validate both payload and saved response
            const createEmployeeResponsePromise = page.waitForResponse(isCreateUserResponse);
            await employeePage.createEmployeeBtn();
            const createEmployeeResponse = await createEmployeeResponsePromise;
            const createEmployeeRequestPayload = createEmployeeResponse.request().postDataJSON();
            const createEmployeeResponseBody = await createEmployeeResponse.json();
            createdEmployee = createEmployeeResponseBody.data;

            await attachJson(testInfo, 'create-api-payload-from-ui.json', createEmployeeRequestPayload); // Shows the exact create payload sent by UI.
            await attachJson(testInfo, 'create-api-response.json', createEmployeeResponseBody); // Shows the create API response saved by backend.

            validateCreateEmployeeApiData({
                requestPayload: createEmployeeRequestPayload,
                responseBody: createEmployeeResponseBody,
                testEmployee,
                responseStatus: createEmployeeResponse.status(),
            });
        });

        await test.step('Search created employee and validate list API payload and response data', async () => {
            await employeePage.waitForEmployeeEmailToAppearInTable(employee.email);
            const listEmployeeResponsePromise = page.waitForResponse(isListUserResponse);
            await employeePage.searchEmployee(employee.firstName);
            const listEmployeeResponse = await listEmployeeResponsePromise;
            const listEmployeeRequestPayload = listEmployeeResponse.request().postDataJSON();
            const listEmployeeResponseBody = await listEmployeeResponse.json();

            await attachJson(testInfo, 'list-api-payload-from-ui-search.json', listEmployeeRequestPayload); // Shows the search/list payload sent by UI.
            await attachJson(testInfo, 'list-api-response.json', listEmployeeResponseBody); // Shows the list API response used to find the employee.

            employeeFromList = getEmployeeFromListResponse({
                listResponseBody: listEmployeeResponseBody,
                createdEmployee,
                testEmployee,
            });
            await attachJson(testInfo, 'list-api-matched-employee.json', employeeFromList); // Shows the matched employee record from list API.

            validateListEmployeeApiData({
                requestPayload: listEmployeeRequestPayload,
                responseBody: listEmployeeResponseBody,
                createdEmployee,
                employeeFromList,
                testEmployee,
                responseStatus: listEmployeeResponse.status(),
            });
        });

        await test.step('Validate created employee data in database by employee id', async () => {
            // Read the same employee from database by _id and validate persisted data
            const employeeFromDb = await findUserByIdFromRawMongoApi(apiContext, employeeFromList._id);
            const printableEmployeeFromDb = getPrintableEmployeeRecord(employeeFromDb!);
            await attachJson(testInfo, 'raw-mongo-created-user-record.json', printableEmployeeFromDb); // Shows the created employee record read from DB through raw Mongo API.
            log.info(`Raw Mongo API user record data: ${JSON.stringify(printableEmployeeFromDb, null, 2)}`);

            validateCreatedEmployeeDbRecord({
                employeeFromDb,
                employeeFromList,
                createdEmployee,
                testEmployee,
            });
        });

        await test.step('Validate created employee is visible in UI table', async () => {
            await employeePage.verifyEmployeeInTable({
                ...employee,
                role: role.ui,
            });
        });
    });

    test('Edit employee from UI and validate edit API payload, edit API response, and DB record data', async ({
        page,
    }, testInfo) => {
        let createdEmployee: any;
        let employeeId: string;

        const editTestData = getEmployeeEditApiValidationData();
        const { employee, address, gender, role } = editTestData;

        await test.step('Create a new employee through API', async () => {
            const createPayload = getCreateEmployeePayload();
            const createResponse = await apiContext.post('/user', { data: createPayload });
            const createResponseBody = await createResponse.json();

            await attachJson(testInfo, 'edit-setup-create-api-payload.json', createPayload); // Shows setup payload used to create employee for edit.
            await attachJson(testInfo, 'edit-setup-create-api-response.json', createResponseBody); // Shows setup create response with employee id.

            expect(createResponse.status()).toBe(200);
            expect(createResponseBody.success).toBe(true);

            createdEmployee = createResponseBody.data;
            employeeId = createdEmployee._id;
            expect(employeeId).toBeTruthy();
            log.info(`Employee created through API for edit validation: ${employeeId}`);
        });

        await test.step('Open created employee details and enter edit mode', async () => {
            // Search the API-created employee in Team Members and open the edit form
            await employeePage.searchEmployee(createdEmployee.email);
            await employeePage.openEmployeeDetailsByEmail(createdEmployee.email);
            await employeePage.clickEditEmployee();
        });

        await test.step('Update employee details from UI', async () => {
            // Update employee details (Password, confirm password, and country are left unchanged)
            await attachJson(testInfo, 'edit-ui-test-data.json', editTestData); // Shows generated data entered in the edit form.

            await employeePage.fillEditBasicInformation(employee);
            await employeePage.selectGender(gender.ui);
            await employeePage.selectRole(role.ui);
            await employeePage.selectState(address.state);
            await employeePage.fillEditAddressInformation(address);
        });

        await test.step('Capture edit API request, validate payload and response data', async () => {
            const editUserUrl = `${apiBasePath}/user/${employeeId}`;
            const isEditUserResponse = (response: Response) =>
                response.url().startsWith(editUserUrl) && response.request().method() === 'PUT';

            const editEmployeeResponsePromise = page.waitForResponse(isEditUserResponse);
            await employeePage.updateEmployeeBtn();
            const editEmployeeResponse = await editEmployeeResponsePromise;
            const editEmployeeRequestPayload = editEmployeeResponse.request().postDataJSON();
            const editEmployeeResponseBody = await editEmployeeResponse.json();

            await attachJson(testInfo, 'edit-api-payload-from-ui.json', editEmployeeRequestPayload); // Shows the exact edit payload sent by UI.
            await attachJson(testInfo, 'edit-api-response.json', editEmployeeResponseBody); // Shows the edit API response saved by backend.

            validateEditEmployeeApiData({
                requestPayload: editEmployeeRequestPayload,
                responseBody: editEmployeeResponseBody,
                employeeId,
                testEmployee: editTestData,
                responseStatus: editEmployeeResponse.status(),
            });
        });

        await test.step('Validate updated employee data in database by employee id', async () => {
            const employeeFromDb = await findUserByIdFromRawMongoApi(apiContext, employeeId);
            const printableEmployeeFromDb = getPrintableEmployeeRecord(employeeFromDb!);
            await attachJson(testInfo, 'raw-mongo-updated-user-record.json', printableEmployeeFromDb); // Shows the updated employee record read from DB through raw Mongo API.
            log.info(`Raw Mongo API updated user record data: ${JSON.stringify(printableEmployeeFromDb, null, 2)}`);

            validateUpdatedEmployeeDbRecord({
                employeeFromDb,
                employeeId,
                testEmployee: editTestData,
            });
        });
    });
});
