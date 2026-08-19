import { expect, type TestInfo } from '@playwright/test';
import { validateDateFormat } from 'tests/util/common';
import type { EmployeeCreationTestData, EmployeeEditTestData } from 'tests/util/employeeDataBuilder';

const normalizePhone = (phone: string) => phone.replace(/\D/g, '');

const normalizePhoneWithUSCountryCode = (phone: string) => {
  const digits = normalizePhone(phone);
  return digits.length === 10 ? `1${digits}` : digits;
};

const toIsoDateString = (date: Date | string) => new Date(date).toISOString();

export const attachJson = async (testInfo: TestInfo, name: string, data: unknown) => {
  await testInfo.attach(name, {
    body: JSON.stringify(data ?? null, null, 2),
    contentType: 'application/json',
  });
};

export const getPrintableEmployeeRecord = (record?: Record<string, any> | null) =>
  record
    ? {
      _id: record._id?.toString(),
      first_name: record.first_name,
      last_name: record.last_name,
      gender: record.gender,
      email: record.email,
      contact_number: record.contact_number,
      role: record.role,
      address: record.address,
      title: record.title,
      is_active: record.is_active,
      is_deleted: record.is_deleted,
      source: record.source,
      created_at: record.created_at,
      updated_at: record.updated_at,
    }
    : null;

const expectCreateAddressToMatch = (
  actualAddress: Record<string, string>,
  expectedAddress: EmployeeCreationTestData['address'],
) => {
  expect(actualAddress).toMatchObject({
    street: expectedAddress.streetAddress,
    city: expectedAddress.city,
    state: expectedAddress.state,
    region: '',
    country: 'US',
    zip_code: expectedAddress.zipCode,
  });
};

const expectEditAddressToMatch = (
  actualAddress: Record<string, string>,
  expectedAddress: EmployeeEditTestData['address'],
) => {
  expect(actualAddress).toMatchObject({
    street: expectedAddress.streetAddress,
    city: expectedAddress.city,
    state: expectedAddress.state,
    country: expectedAddress.country,
    zip_code: expectedAddress.zipCode,
  });
  expect(actualAddress.region ?? '').toBe('');
};

export const validateCreateEmployeeApiData = ({
  requestPayload,
  responseBody,
  testEmployee,
  responseStatus,
}: {
  requestPayload: any;
  responseBody: any;
  testEmployee: EmployeeCreationTestData;
  responseStatus: number;
}) => {
  const { employee, address, gender, role } = testEmployee;
  const createdEmployee = responseBody.data;

  expect(responseStatus).toBe(200);
  expect(responseBody).toMatchObject({
    message: 'User added successfully',
    success: true,
  });

  expect(requestPayload).toMatchObject({
    uid: '',
    first_name: employee.firstName,
    last_name: employee.lastName,
    email: employee.email,
    gender: gender.api,
    role: role.api,
    password: employee.password,
    confirm_password: employee.confirmPassword,
    is_password_change: false,
    isEditMode: false,
  });
  expect(normalizePhone(requestPayload.contact_number)).toBe(
    normalizePhoneWithUSCountryCode(employee.contactNumber),
  );
  expectCreateAddressToMatch(requestPayload.address, address);
  expect(requestPayload.email_signature ?? '').toBe('');

  expect(createdEmployee).toMatchObject({
    first_name: employee.firstName,
    last_name: employee.lastName,
    gender: gender.api,
    email: employee.email,
    role: role.api,
    is_active: true,
    is_deleted: false,
    source: 'vw',
  });
  expect(createdEmployee._id).toBeTruthy();
  if (requestPayload.title !== undefined) {
    expect(typeof requestPayload.title).toBe('string');
    expect(createdEmployee.title).toBe(requestPayload.title);
  } else {
    expect(createdEmployee.title ?? '').toBe('');
  }
  expect(normalizePhone(createdEmployee.contact_number)).toBe(
    normalizePhoneWithUSCountryCode(employee.contactNumber),
  );
  expectCreateAddressToMatch(createdEmployee.address, address);
  validateDateFormat(createdEmployee.created_at);
  validateDateFormat(createdEmployee.updated_at);
};

export const getEmployeeFromListResponse = ({
  listResponseBody,
  createdEmployee,
  testEmployee,
}: {
  listResponseBody: any;
  createdEmployee: any;
  testEmployee: EmployeeCreationTestData;
}) =>
  listResponseBody.data.docs.find(
    (employee: { _id?: string; email?: string }) =>
      employee._id === createdEmployee._id || employee.email === testEmployee.employee.email,
  );

export const validateListEmployeeApiData = ({
  requestPayload,
  responseBody,
  createdEmployee,
  employeeFromList,
  testEmployee,
  responseStatus,
}: {
  requestPayload: any;
  responseBody: any;
  createdEmployee: any;
  employeeFromList: any;
  testEmployee: EmployeeCreationTestData;
  responseStatus: number;
}) => {
  const { employee, address, gender, role } = testEmployee;

  expect(responseStatus).toBe(200);
  expect(requestPayload).toMatchObject({
    search: employee.firstName,
    page: 1,
    limit: 100,
  });
  expect(responseBody).toMatchObject({
    message: 'Users list',
    success: true,
  });
  expect(responseBody.data).toMatchObject({
    page: 1,
    limit: 100,
  });
  expect(responseBody.data.total).toBeGreaterThanOrEqual(1);

  expect(employeeFromList).toBeTruthy();
  expect(employeeFromList).toMatchObject({
    _id: createdEmployee._id,
    first_name: employee.firstName,
    last_name: employee.lastName,
    gender: gender.api,
    email: employee.email,
    role: role.ui,
    is_active: true,
    is_deleted: false,
    created_at: createdEmployee.created_at,
    updated_at: createdEmployee.updated_at,
    source: 'vw',
  });
  if (createdEmployee.title !== undefined) {
    expect(employeeFromList.title).toBe(createdEmployee.title);
  } else {
    expect(employeeFromList.title ?? '').toBe('');
  }
  expect(normalizePhone(employeeFromList.contact_number)).toBe(
    normalizePhoneWithUSCountryCode(employee.contactNumber),
  );
  expectCreateAddressToMatch(employeeFromList.address, address);
};

export const validateCreatedEmployeeDbRecord = ({
  employeeFromDb,
  employeeFromList,
  createdEmployee,
  testEmployee,
}: {
  employeeFromDb: any;
  employeeFromList: any;
  createdEmployee: any;
  testEmployee: EmployeeCreationTestData;
}) => {
  const { employee, address, gender, role } = testEmployee;

  expect(employeeFromDb).toBeTruthy();
  expect(employeeFromDb).toMatchObject({
    first_name: employee.firstName,
    last_name: employee.lastName,
    gender: gender.api,
    email: employee.email,
    role: role.api,
    is_active: true,
    is_deleted: false,
    source: 'vw',
  });
  expect(employeeFromDb?._id.toString()).toBe(employeeFromList._id);
  expect(normalizePhone(employeeFromDb?.contact_number)).toBe(
    normalizePhoneWithUSCountryCode(employee.contactNumber),
  );
  expectCreateAddressToMatch(employeeFromDb?.address, address);
  expect(toIsoDateString(employeeFromDb?.created_at)).toBe(createdEmployee.created_at);
  expect(toIsoDateString(employeeFromDb?.updated_at)).toBe(createdEmployee.updated_at);
};

export const validateEditEmployeeApiData = ({
  requestPayload,
  responseBody,
  employeeId,
  testEmployee,
  responseStatus,
}: {
  requestPayload: any;
  responseBody: any;
  employeeId: string;
  testEmployee: EmployeeEditTestData;
  responseStatus: number;
}) => {
  const { employee, address, gender, role } = testEmployee;

  expect(responseStatus).toBe(200);
  expect(requestPayload).toMatchObject({
    uid: employeeId,
    first_name: employee.firstName,
    last_name: employee.lastName,
    email: employee.email,
    gender: gender.api,
    role: role.api,
    title: employee.title,
    isEditMode: true,
  });
  expect(requestPayload.password ?? '').toBe('');
  expect(requestPayload.confirm_password ?? '').toBe('');
  expect(normalizePhone(requestPayload.contact_number)).toBe(
    normalizePhoneWithUSCountryCode(employee.contactNumber),
  );
  expectEditAddressToMatch(requestPayload.address, address);

  expect(responseBody.success).toBe(true);
  expect(responseBody.data).toMatchObject({
    _id: employeeId,
    first_name: employee.firstName,
    last_name: employee.lastName,
    gender: gender.api,
    email: employee.email,
    role: role.api,
    title: employee.title,
    is_active: true,
    is_deleted: false,
    source: 'vw',
  });
  expect(normalizePhone(responseBody.data.contact_number)).toBe(
    normalizePhoneWithUSCountryCode(employee.contactNumber),
  );
  expectEditAddressToMatch(responseBody.data.address, address);
  validateDateFormat(responseBody.data.created_at);
  validateDateFormat(responseBody.data.updated_at);
};

export const validateUpdatedEmployeeDbRecord = ({
  employeeFromDb,
  employeeId,
  testEmployee,
}: {
  employeeFromDb: any;
  employeeId: string;
  testEmployee: EmployeeEditTestData;
}) => {
  const { employee, address, gender, role } = testEmployee;

  expect(employeeFromDb).toBeTruthy();
  expect(employeeFromDb).toMatchObject({
    first_name: employee.firstName,
    last_name: employee.lastName,
    gender: gender.api,
    email: employee.email,
    role: role.api,
    title: employee.title,
    is_active: true,
    is_deleted: false,
    source: 'vw',
  });
  expect(employeeFromDb?._id.toString()).toBe(employeeId);
  expect(normalizePhone(employeeFromDb?.contact_number)).toBe(
    normalizePhoneWithUSCountryCode(employee.contactNumber),
  );
  expectEditAddressToMatch(employeeFromDb?.address, address);
};
