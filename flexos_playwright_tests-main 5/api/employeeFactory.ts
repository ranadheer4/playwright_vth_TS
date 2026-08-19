import { testData } from 'tests/data/testData';
import { RandomDataGenerator, epochNow } from 'tests/util/common';

type BaseAddress = {
  street: string;
  city: string;
  state: string;
  region: string;
  country: string;
  zip_code: string;
};

type BaseEmployeeFields = {
  uid: string;
  first_name: string;
  last_name: string;
  email: string;
  contact_number: string;
  gender: string;
  role: string;
  title: string;
  isEditMode: boolean;
};

function getBaseEmployeeFields(employeeId: string, email: string): BaseEmployeeFields {
  const randomRole = testData.apiRoles[Math.floor(Math.random() * testData.apiRoles.length)];
  const gender = testData.getRandomGender().toLowerCase();

  return {
    uid: employeeId,
    first_name: testData.employees.basicDetails.firstName,
    last_name: testData.employees.basicDetails.lastName,
    email,
    contact_number: RandomDataGenerator.generateRandomPhoneNumber(true),
    gender,
    role: randomRole,
    title: `Employee ${epochNow()}`,
    isEditMode: employeeId ? true : false,
  };
}

function getBaseAddress(): BaseAddress {
  return {
    street: testData.employees.addressDetails.streetAddress,
    city: testData.employees.addressDetails.city,
    state: testData.getRandomState(),
    region: '',
    country: 'US',
    zip_code: '90003',
  };
}

export type CreateEmployeePayload = BaseEmployeeFields & {
  password: string;
  confirm_password: string;
  address: BaseAddress;
  is_password_change: boolean;
};

export function getCreateEmployeePayload(): CreateEmployeePayload {
  const password = `Employee${epochNow()}`;
  const baseFields = getBaseEmployeeFields('', RandomDataGenerator.generateRandomEmail());

  return {
    ...baseFields,
    password: password,
    confirm_password: password,
    address: getBaseAddress(),
    is_password_change: false,
  };
}

export type UpdateEmployeePayload = BaseEmployeeFields & {
  address: BaseAddress;
};

export function getUpdateEmployeePayload(employeeId: string, email: string): UpdateEmployeePayload {
  return {
    ...getBaseEmployeeFields(employeeId, email),
    address: getBaseAddress(),
  };
}

export const employeeAddAPINegativeTests = [
  {
    name: 'all required fields are empty',
    modify: (payload: any) => {
      payload.first_name = '';
      payload.last_name = '';
      payload.password = '';
      payload.confirm_password = '';
      payload.email = '';
      payload.role = '';
    },
    fields: ['first_name', 'last_name', 'password', 'confirm_password', 'email', 'role'],
    messages: {
      first_name: 'The first name field is required.',
      last_name: 'The last name field is required.',
      password: 'The password field is required.',
      confirm_password: 'The confirm password field is required.',
      email: 'The email field is required.',
      role: 'The role field is required.',
    },
    status: 400,
  },
  {
    name: 'invalid email and role',
    modify: (payload: any) => {
      payload.email = 'invalid-email-format';
      payload.role = 'invalid_role';
    },
    fields: ['email', 'role'],
    messages: {
      email: 'The email format is invalid.',
      role: 'The selected role is invalid.',
    },
    status: 400,
  },
  {
    name: 'password and confirm_password do not match',
    modify: (payload: any) => {
      payload.confirm_password = 'DifferentPassword123';
    },
    field: 'error',
    message: 'password and confirm passwords doesnt match',
    status: 400,
  },
];

