import { faker } from '@faker-js/faker';

export type StaffStatus = 'pending' | 'rejected' | 'approved';

export type StaffListPayload = {
  search?: string;
  status?: Exclude<StaffStatus, 'approved'>;
  is_approved?: boolean;
  is_applicant?: boolean;
  page: number;
  limit: number;
};

export type RejectStaffPayload = {
  reason: string;
};

export type RecoverStaffPayload = {
  hcp_ids: string[];
};

export type AssignNurseChampionPayload = {
  nurse_champion_id: string;
};

export const STAFF_REJECTION_REASONS = [
  'Background Verification Failed',
  'Incorrect Information',
  'Missing Required Documents',
] as const;

export function getMobileRegistrationListPayload(overrides: Partial<StaffListPayload> = {}): StaffListPayload {
  return {
    status: 'pending',
    is_approved: false,
    is_applicant: false,
    page: 1,
    limit: 100,
    ...overrides,
  };
}

export function getApprovedStaffListPayload(overrides: Partial<StaffListPayload> = {}): StaffListPayload {
  return {
    is_approved: true,
    page: 1,
    limit: 100,
    ...overrides,
  };
}

export function getRejectStaffPayload(reason: string = STAFF_REJECTION_REASONS[0]): RejectStaffPayload {
  return { reason };
}

export function getRecoverStaffPayload(hcpIds: string[]): RecoverStaffPayload {
  return { hcp_ids: hcpIds };
}

export function getAssignNurseChampionPayload(nurseChampionId: string): AssignNurseChampionPayload {
  return { nurse_champion_id: nurseChampionId };
}

export function getInvalidObjectId(): string {
  return faker.database.mongodbObjectId();
}

export const staffLifecycleNegativeTests = [
  {
    name: 'reject staff with non-existent HCP id',
    endpoint: (id: string) => `/hcp/${id}/reject`,
    method: 'patch',
    payload: () => getRejectStaffPayload(),
    expectedStatuses: [400, 404],
  },
  {
    name: 'get staff details with non-existent HCP id',
    endpoint: (id: string) => `/hcp/${id}`,
    method: 'get',
    expectedStatuses: [400, 404],
  },
  {
    name: 'approve staff with non-existent HCP id',
    endpoint: (id: string, nurseChampionId: string) => `/hcp/${id}/approve/${nurseChampionId}`,
    method: 'post',
    payload: () => ({}),
    expectedStatuses: [400, 404],
  },
] as const;
