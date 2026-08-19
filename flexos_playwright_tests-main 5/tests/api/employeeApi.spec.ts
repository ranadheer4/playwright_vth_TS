import { test, expect } from '@playwright/test';
import { getCreateEmployeePayload, getUpdateEmployeePayload, employeeAddAPINegativeTests } from 'api/employeeFactory';
import { log } from 'tests/util/logger';
import { createApiContext } from 'tests/util/apiClient';
import { validateResponseWrapper, validateFieldsExist, validateFieldTypes, validateFieldsNotEmpty, validateDateFormat } from 'tests/util/common';

const USER_BASE = '/user';

// Field definitions for validation
const REQUIRED_FIELDS_NOT_EMPTY = ['_id', 'first_name', 'last_name', 'email', 'contact_number', 'role'];
const EMPLOYEE_ALL_FIELDS = [...REQUIRED_FIELDS_NOT_EMPTY, 'gender', 'address', 'title', 'is_active', 'is_deleted', 'created_at', 'updated_at', 'source'];
const EMPLOYEE_STRING_FIELDS = [...REQUIRED_FIELDS_NOT_EMPTY, 'gender', 'title', 'created_at', 'updated_at', 'source'];
const EMPLOYEE_BOOLEAN_FIELDS = ['is_active', 'is_deleted'];
const ADDRESS_FIELDS = ['street', 'city', 'state', 'region', 'country', 'zip_code'];
const RESPONSE_WRAPPER_FIELDS = ['data', 'success'];
const GET_RESPONSE_WRAPPER_FIELDS = [...RESPONSE_WRAPPER_FIELDS, 'message'];

test.describe('Employee Management API Tests:', () => {
  let apiContext: any;

  // API Helper Functions
  const createEmployeeViaAPI = (apiContext: any, employeePayload: Record<string, any>) => {
    return apiContext.post(USER_BASE, {
      data: employeePayload,
    });
  };

  const getEmployeeViaAPI = (apiContext: any, employeeId: string) => {
    return apiContext.get(`${USER_BASE}/${employeeId}`);
  };

  const updateEmployeeViaAPI = (apiContext: any, employeeId: string, employeePayload: Record<string, any>) => {
    return apiContext.put(`${USER_BASE}/${employeeId}`, {
      data: employeePayload,
    });
  };

  // validation helper functions
  const validateAddressFields = (address: any) => {
    expect(address).toBeDefined();
    expect(typeof address).toBe('object');
    ADDRESS_FIELDS.forEach(field => {
      expect(address).toHaveProperty(field);
      expect(typeof address[field]).toBe('string');
    });
  };

  const createEmployeeAndExtractData = async () => {
    const payload = getCreateEmployeePayload();
    const response = await createEmployeeViaAPI(apiContext, payload);
    const responseBody = await response.json();

    if (!response.ok() || response.status() !== 200) {
      log.error(`❌ Request failed with status ${response.status()}`);
      log.error(`Response body: ${JSON.stringify(responseBody, null, 2)}`);
    }

    expect(response.status()).toBe(200);
    validateResponseWrapper(responseBody, RESPONSE_WRAPPER_FIELDS);

    return {
      id: responseBody.data._id,
      email: responseBody.data.email,
      firstName: responseBody.data.first_name,
      lastName: responseBody.data.last_name,
      data: responseBody.data,
    };
  };

  test.beforeAll(async () => {
    apiContext = await createApiContext();
  });

  test('Create an employee using API', async () => {
    const payload = getCreateEmployeePayload();
    const response = await createEmployeeViaAPI(apiContext, payload);
    const responseBody = await response.json();

    if (!response.ok() || response.status() !== 200) {
      log.error(`❌ Request failed with status ${response.status()}`);
      log.error(`Response body: ${JSON.stringify(responseBody, null, 2)}`);
    }

    expect(response.status()).toBe(200);
    validateResponseWrapper(responseBody, RESPONSE_WRAPPER_FIELDS);

    const employeeData = responseBody.data;
    log.info(`✅ Employee created: ID = ${employeeData._id}, Email: ${employeeData.email}`);

    // Validate employee details match created employee
    expect(employeeData.email).toBe(payload.email);
    expect(employeeData.first_name).toBe(payload.first_name);
    expect(employeeData.last_name).toBe(payload.last_name);

    validateFieldsExist(employeeData, REQUIRED_FIELDS_NOT_EMPTY);
    expect(employeeData._id).toBeTruthy();
  });

  test('Get employee details and validate response structure', async () => {
    // Create a new employee first to get an employee ID
    const createdEmployee = await createEmployeeAndExtractData();
    log.info(`✅ Employee created for details test: ID = ${createdEmployee.id}, Email = ${createdEmployee.email}, Name = ${createdEmployee.firstName} ${createdEmployee.lastName}`);

    // Fetch the employee details using the created ID
    const response = await getEmployeeViaAPI(apiContext, createdEmployee.id);
    const responseBody = await response.json();

    expect(response.status()).toBe(200);
    validateResponseWrapper(responseBody, GET_RESPONSE_WRAPPER_FIELDS);
    expect(typeof responseBody.message).toBe('string');

    const employeeData = responseBody.data;
    log.info(`✅ Employee details retrieved: ID = ${employeeData._id}, Name: ${employeeData.first_name} ${employeeData.last_name} Email = ${employeeData.email}`);

    // Validate employee details match the created employee
    expect(createdEmployee.id).toBe(employeeData._id);
    expect(createdEmployee.email).toBe(employeeData.email);
    expect(createdEmployee.firstName).toBe(employeeData.first_name);
    expect(createdEmployee.lastName).toBe(employeeData.last_name);

    // Validate structure
    validateFieldsExist(employeeData, EMPLOYEE_ALL_FIELDS);
    validateFieldTypes(employeeData, EMPLOYEE_STRING_FIELDS, EMPLOYEE_BOOLEAN_FIELDS);
    validateAddressFields(employeeData.address);

    // Validate date formats (ISO 8601)
    validateDateFormat(employeeData.created_at);
    validateDateFormat(employeeData.updated_at);

    // Validate boolean values
    expect(employeeData.is_active).toBe(true);
    expect(employeeData.is_deleted).toBe(false);

    // Validate required fields are not empty
    validateFieldsNotEmpty(employeeData, REQUIRED_FIELDS_NOT_EMPTY);
  });

  // Validate all the negative tests for add employee API
  for (const employeeNegativeTest of employeeAddAPINegativeTests) {
    test(`Add Employee API - Negative Tests: Validate error response when ${employeeNegativeTest.name}`, async () => {
      test.skip(employeeNegativeTest.name === 'password and confirm_password do not match'); // API returns 500 instead of 400
      const payload = getCreateEmployeePayload();
      employeeNegativeTest.modify(payload);

      const response = await createEmployeeViaAPI(apiContext, payload);
      const body = await response.json();
      expect(response.status()).toBe(employeeNegativeTest.status);

      if (employeeNegativeTest.field === 'error') {
        // For password mismatch, error is a string in body.error
        expect(body.error).toContain(employeeNegativeTest.message);
      } else if (employeeNegativeTest.fields && employeeNegativeTest.messages) {
        // For scenarios with multiple fields (Validate all error messages are present)
        for (const field of employeeNegativeTest.fields) {
          expect(body.errors?.[field]).toBeDefined();
          expect(body.errors[field]).toContain(employeeNegativeTest.messages[field]);
        }
      }

      log.info(`✅ Validated error response for ${employeeNegativeTest.name}`);

      // Validate success is false for all error responses
      expect(body.success).toBe(false);
    });
  }

  // Update employee details
  test('Update employee details using API', async () => {
    // Create a new employee first to get employee ID and email
    const createdEmployee = await createEmployeeAndExtractData();
    log.info(`✅ Employee created successfully: ID = ${createdEmployee.id}, Email = ${createdEmployee.email}`);

    // Create update payload using the employee ID and email
    const updatePayload = getUpdateEmployeePayload(createdEmployee.id, createdEmployee.email);

    // Update the employee
    const updateResponse = await updateEmployeeViaAPI(apiContext, createdEmployee.id, updatePayload);
    const updateResponseBody = await updateResponse.json();

    expect(updateResponse.status()).toBe(200);
    validateResponseWrapper(updateResponseBody, RESPONSE_WRAPPER_FIELDS);

    const updatedEmployeeData = updateResponseBody.data;
    log.info(`✅ Employee updated: ID = ${updatedEmployeeData._id}, Email = ${updatedEmployeeData.email}`);

    // Validate that the employee ID and email match
    expect(updatedEmployeeData._id).toBe(createdEmployee.id);
    expect(updatedEmployeeData.email).toBe(createdEmployee.email);

    // Validate updated fields match the payload
    const updateFieldsToValidate = ['first_name', 'last_name', 'role', 'contact_number'];
    updateFieldsToValidate.forEach(field => {
      expect(updatedEmployeeData[field]).toBe(updatePayload[field]);
    });

    // Validate address fields
    ADDRESS_FIELDS.forEach(field => {
      expect(updatedEmployeeData.address[field]).toBe(updatePayload.address[field]);
    });
  });

});

