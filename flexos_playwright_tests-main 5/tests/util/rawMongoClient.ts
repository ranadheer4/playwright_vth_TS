import type { APIRequestContext } from '@playwright/test';
import { expect } from '@playwright/test';
import { DEFAULT_USERS_COLLECTION, RAW_MONGO_FIND_ENDPOINT } from 'tests/util';
import { log } from 'tests/util/logger';

type RawMongoDocument = Record<string, any>;

const normalizeMongoValue = (value: any): any => {
  if (Array.isArray(value)) {
    return value.map(normalizeMongoValue);
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  if (typeof value.$oid === 'string') {
    return value.$oid;
  }

  if (value.$date !== undefined) {
    const dateValue = value.$date?.$numberLong ? Number(value.$date.$numberLong) : value.$date;
    return new Date(dateValue).toISOString();
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, nestedValue]) => [key, normalizeMongoValue(nestedValue)]),
  );
};

const getRawMongoDocuments = (responseBody: any): RawMongoDocument[] => {
  const candidates = [
    responseBody?.data?.docs,
    responseBody?.data,
    responseBody?.docs,
    responseBody,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate.map(normalizeMongoValue);
    }

    if (candidate?._id) {
      return [normalizeMongoValue(candidate)];
    }
  }

  return [];
};

export async function findUserByIdFromRawMongoApi(
  apiContext: APIRequestContext,
  userId: string,
): Promise<RawMongoDocument | null> {
  const collection = process.env.TEST_RAW_MONGO_USERS_COLLECTION || DEFAULT_USERS_COLLECTION;
  const requestPayload = {
    collection,
    filter: { _id: { $oid: userId } },
  };

  log.info(`🔎 Querying raw Mongo API collection "${collection}" by _id: ${userId}`);
  const response = await apiContext.post(RAW_MONGO_FIND_ENDPOINT, { data: requestPayload });
  const responseBody = await response.json();

  if (!response.ok()) {
    log.error(`Raw Mongo API failed with status ${response.status()} at ${RAW_MONGO_FIND_ENDPOINT}`);
    log.error(`Raw Mongo API response body: ${JSON.stringify(responseBody, null, 2)}`);
  }

  expect(response.status()).toBe(200);

  const [user] = getRawMongoDocuments(responseBody);
  if (!user) {
    log.info(`Raw Mongo API response body: ${JSON.stringify(responseBody, null, 2)}`);
  }

  log.info(
    user
      ? `✅ Raw Mongo API user record found for _id: ${userId}`
      : `❌ Raw Mongo API user record not found for _id: ${userId}`,
  );

  return user ?? null;
}
