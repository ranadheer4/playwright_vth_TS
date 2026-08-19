import { expect } from '@playwright/test';

export const epochNow = () => Date.now().toString();
export class RandomDataGenerator {

  static generateRandomString(length: number): string {
    if (length < 1) throw new Error("Length must be at least 1");

    const characters = "abcdefghijklmnopqrstuvwxyz";
    const charactersLength = characters.length;

    // Ensure the first character is "a" and generate the rest randomly
    return (
      "a" +
      Array.from({ length: length - 1 }, () =>
        characters.charAt(Math.floor(Math.random() * charactersLength))
      ).join("")
    );
  }

  static generateRandomEmail(): string {
    const domain = "@tericsofttest.com";
    return this.generateRandomString(10) + epochNow() + domain;
  }

  static generateRandomPhoneNumber(formatted: boolean = false): string {
    const digits = "0123456789";
    let phoneDigits = "";

    // Generate 10 random digits
    for (let i = 0; i < 10; i++) {
      phoneDigits += digits.charAt(Math.floor(Math.random() * digits.length));
    }

    // If formatted is true, return +1(XXX) XXX-XXXX format
    if (formatted) {
      return `+1(${phoneDigits.substring(0, 3)}) ${phoneDigits.substring(3, 6)}-${phoneDigits.substring(6)}`;
    }

    return "1" + phoneDigits.substring(1);
  }

  static generateRandomUSZipCode(): string {
    // Generate first digit (1-9, not 0)
    const firstDigit = Math.floor(Math.random() * 9) + 1;

    // Generate remaining 4 digits (0-9)
    let remainingDigits = "";
    for (let i = 0; i < 4; i++) {
      remainingDigits += Math.floor(Math.random() * 10);
    }

    return firstDigit + remainingDigits;
  }
}

// API Validation Helper Functions
export const validateResponseWrapper = (responseBody: any, fields: string[]) => {
  fields.forEach(field => {
    expect(responseBody).toHaveProperty(field);
  });
  if (responseBody.success !== undefined) {
    expect(responseBody.success).toBe(true);
  }
};

export const validateFieldsExist = (obj: any, fields: string[]) => {
  fields.forEach(field => {
    expect(obj).toHaveProperty(field);
  });
};

export const validateFieldTypes = (obj: Record<string, unknown>, stringFields: string[], booleanFields: string[] = []) => {
  const validate = (field: string, type: string) => {
    expect(obj).toHaveProperty(field);
    expect(typeof obj[field]).toBe(type);
  };

  stringFields.forEach(f => validate(f, 'string'));
  booleanFields.forEach(f => validate(f, 'boolean'));
};

export const validateFieldsNotEmpty = (obj: any, fields: string[]) => {
  fields.forEach(field => {
    expect(obj[field]).toBeTruthy();
  });
};

// Date format validation
export const DATE_FORMAT_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export const validateDateFormat = (dateString: string) => {
  expect(dateString).toMatch(DATE_FORMAT_REGEX);
};

