import { testData } from 'tests/data/testData';
import { RandomDataGenerator } from 'tests/util/common';

export type EmployeeCreationTestData = ReturnType<typeof getEmployeeCreationApiValidationData>;
export type EmployeeEditTestData = ReturnType<typeof getEmployeeEditApiValidationData>;

const employeeRoleMappings = [
  { ui: 'Account Manager - Facilities', api: 'account_manager' },
  { ui: 'Account Manager - Staff', api: 'nurse_champion' },
  { ui: 'Human Resource', api: 'hr' },
  { ui: 'Operations Manager', api: 'operational_manager' },
  { ui: 'Finance', api: 'finance' },
  { ui: 'Admin', api: 'super_admin' },
  { ui: 'Recruiter', api: 'recruiter' },
];

const genderMappings = [
  { ui: 'Male', api: 'male' },
  { ui: 'Female', api: 'female' },
  { ui: 'Other', api: 'other' },
];

const getRandomItem = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const formatStateForUI = (state: string) => state.replace(/([a-z])([A-Z])/g, '$1 $2');

const getRandomEmployeeRole = () => getRandomItem(employeeRoleMappings);
const getRandomGender = () => getRandomItem(genderMappings);
const getRandomEmployeeAddress = () => ({
  ...testData.employees.addressDetails,
  zipCode: RandomDataGenerator.generateRandomUSZipCode(),
  state: formatStateForUI(testData.getRandomState()),
});

export function getEmployeeCreationApiValidationData() {
  const role = getRandomEmployeeRole();
  const gender = getRandomGender();
  const address = getRandomEmployeeAddress();

  return {
    employee: {
      ...testData.employees.basicDetails,
      firstName: RandomDataGenerator.generateRandomString(8),
      lastName: RandomDataGenerator.generateRandomString(8),
      email: RandomDataGenerator.generateRandomEmail(),
      contactNumber: RandomDataGenerator.generateRandomPhoneNumber(),
    },
    address,
    role,
    gender,
  };
}

export function getEmployeeEditApiValidationData() {
  const role = getRandomEmployeeRole();
  const gender = getRandomGender();
  const address = {
    ...getRandomEmployeeAddress(),
    country: 'US',
  };

  return {
    employee: {
      firstName: RandomDataGenerator.generateRandomString(8),
      lastName: RandomDataGenerator.generateRandomString(8),
      email: RandomDataGenerator.generateRandomEmail(),
      contactNumber: RandomDataGenerator.generateRandomPhoneNumber(),
      title: `Title ${RandomDataGenerator.generateRandomString(6)}`,
    },
    address,
    role,
    gender,
  };
}
