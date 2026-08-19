import { faker } from '@faker-js/faker';
import { RandomDataGenerator } from 'tests/util/common';

const stateZipMap: Record<string, string[]> = {
  Alabama: ['35203', '36104'],
  Alaska: ['99501', '99701'],
  Arizona: ['85001', '85701'],
  Arkansas: ['72201', '72701'],
  California: ['90001', '94105'],
  Colorado: ['80202', '80903'],
  Connecticut: ['06103', '06510'],
  Delaware: ['19901', '19801'],
  Florida: ['33101', '32801'],
  Georgia: ['30303', '31201'],
  Hawaii: ['96813', '96720'],
  Idaho: ['83702', '83301'],
  Illinois: ['60601', '62701'],
  Indiana: ['46204', '47404'],
  Iowa: ['50309', '52240'],
  Kansas: ['66101', '67202'],
  Kentucky: ['40507', '40202'],
  Louisiana: ['70112', '70802'],
  Maine: ['04101', '04401'],
  Maryland: ['21201', '21701'],
  Massachusetts: ['02108', '02201'],
  Michigan: ['48201', '48933'],
  Minnesota: ['55401', '55101'],
  Mississippi: ['39201', '39530'],
  Missouri: ['63101', '64106'],
  Montana: ['59101', '59801'],
  Nebraska: ['68102', '68508'],
  Nevada: ['89501', '89101'],
  NewHampshire: ['03301', '03801'],
  NewJersey: ['07102', '08608'],
  NewMexico: ['87501', '87102'],
  NewYork: ['10001', '12207'],
  NorthCarolina: ['27601', '28202'],
  NorthDakota: ['58102', '58501'],
  Ohio: ['44114', '43215'],
  Oklahoma: ['73102', '74103'],
  Oregon: ['97204', '97401'],
  Pennsylvania: ['19102', '15222'],
  RhodeIsland: ['02903', '02840'],
  SouthCarolina: ['29201', '29401'],
  SouthDakota: ['57104', '57701'],
  Tennessee: ['37219', '37902'],
  Texas: ['73301', '77001'],
  Utah: ['84111', '84770'],
  Vermont: ['05602', '05401'],
  Virginia: ['23219', '23510'],
  Washington: ['98101', '99201'],
  WestVirginia: ['25301', '26505'],
  Wisconsin: ['53703', '53202'],
  Wyoming: ['82001', '82901'],
};

export const testData = {
  invalidUsername: 'invaliduser@example.com',
  invalidPassword: 'invalidpassword',

  facilities: {
    basicInfo: (() => {
      const state = faker.helpers.arrayElement(Object.keys(stateZipMap));
      const zipCode = faker.helpers.arrayElement(stateZipMap[state]);

      const businessName = faker.word.words({ count: 2 }).replace(/[^A-Za-z ]/g, '');
      const shortName = faker.word.words({ count: 2 }).replace(/[^A-Za-z ]/g, '');
      return {
        facilityName: faker.company.name(),
        businessName,
        uniqueId: `FAC-${faker.string.alphanumeric({ length: 8, casing: 'upper' })}`,
        facilityType: faker.helpers.arrayElement(['Hospitals']),
        phoneNumber: RandomDataGenerator.generateRandomPhoneNumber(),
        email: RandomDataGenerator.generateRandomEmail(),
        streetAddress: faker.location.streetAddress(),
        city: faker.location.city(),
        state,
        zipCode,
        latitude: faker.location.latitude({ max: 49, min: 25 }),
        longitude: faker.location.longitude({ max: -66, min: -124 }),
        shortName,
        website: `https://www.${faker.internet.domainName()}`,
        parentCompany: faker.company.name(),
        maxReceivable: faker.finance.amount({ min: 50000, max: 500000, dec: 0 }),
        about: faker.lorem.sentence(),
      };
    })(),
  },

  employees: {
    basicDetails: {
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      email: RandomDataGenerator.generateRandomEmail(),
      contactNumber: RandomDataGenerator.generateRandomPhoneNumber(),
      password: 'TestPassword@123',
      confirmPassword: 'TestPassword@123',
    },
    addressDetails: {
      streetAddress: faker.location.streetAddress(),
      city: faker.location.city(),
      zipCode: RandomDataGenerator.generateRandomUSZipCode(),
    },
  },

  staff: {
    nurseChampionName: 'yadagiri',
  },

  getRandomGender: () => faker.helpers.arrayElement(['Male', 'Female', 'Other']),

  // UI display names used for role dropdowns in the browser
  getRandomUIRole: () =>
    faker.helpers.arrayElement([
      'Account Manager - Facilities',
      'Account Manager - Staff',
      'Human Resource',
      'Operations Manager',
      'Finance',
      'Admin',
      'Recruiter',
    ]),

  // API key values used in API request payloads (e.g. AMF = nurse_champion internally)
  apiRoles: [
    'nurse_champion',
    'account_manager',
    'hr',
    'operational_manager',
    'finance',
    'super_admin',
    'recruiter',
  ],

  getRandomState: () => faker.helpers.arrayElement(Object.keys(stateZipMap)),

  getRandomFacilityType: () =>
    faker.helpers.arrayElement([
      'Hospitals',
      'Hospice',
      'Nursing Homes',
      'Home Healthcare Services',
      'Urgent Care',
      'Ambulatory Surgical Centers',
      'Dentistry',
      'Dialysis Centers',
      'Radiology',
      'Physical Medicine',
      'Addiction Treatment Centers',
      'Clinics',
      'Mental Health Facilities',
      'Assisted Living',
      'Birth Center',
      'Clinic and Medical Offices',
      'Emergency Medicine',
      'Long-term Care Facilities',
      'Offices of Physicians',
      'Pharmacy',
      'Ambulatory Care',
      'Blood Banks',
      'Health Maintenance Organisations',
      'Orthopedics',
      'Other',
    ]),
};
