// The consent APIs in the KYC service, one function per route
import config from '../config';
import store from '../store';
import { createConsentRequest } from './consentRequest';
import { groupNotices } from './consentFormat';

const NOTICE_PAGE_SIZE = 100;
const request = createConsentRequest(store, config.GRANT_TYPES_ENUM);
const id = encodeURIComponent;

// ---- Notices ----

export function listNotices(query) {
  return request('/notices', { query });
}

export function getNotice(noticeId) {
  return request(`/notices/${id(noticeId)}`);
}

export function createNotice(body) {
  return request('/notices', { method: 'POST', body, ssi: 'required' });
}

export function publishNoticeVersion(noticeId, body) {
  return request(`/notices/${id(noticeId)}`, { method: 'PUT', body, ssi: 'required' });
}

// Deletes a notice nobody has used, archives any other: `deleted` in the result says which
export function removeNotice(noticeId) {
  return request(`/notices/${id(noticeId)}`, { method: 'DELETE' });
}

// Every notice with its versions, for the notice pickers. The list API returns versions, by page
export async function listAllNotices() {
  const first = await listNotices({ page: 1, limit: NOTICE_PAGE_SIZE });
  const pages = Math.ceil(first.totalCount / NOTICE_PAGE_SIZE);
  const rest = await Promise.all(
    Array.from({ length: Math.max(pages - 1, 0) }, (_, index) => listNotices({ page: index + 2, limit: NOTICE_PAGE_SIZE }))
  );
  return groupNotices([first, ...rest].flatMap(page => page.data));
}

// ---- Requests and consents ----

// With its package (notice, signed request and anchor) once it is anchored
export function getConsentRequest(requestId) {
  return request(`/requests/${id(requestId)}`, { ssi: 'optional' });
}

// Everyone who was asked. An agreed request has the recordId and proofStatus of its consent
export function listConsentRequests(query) {
  return request('/requests', { query, ssi: 'optional' });
}

export function getConsent(recordId) {
  return request(`/consents/${id(recordId)}`, { ssi: 'optional' });
}

// The complete ConsentRecord an auditor needs. 409 until its audit anchor is in a block
export function getConsentReport(recordId) {
  return request(`/consents/${id(recordId)}/report`, { ssi: 'optional' });
}

// Checks the stored evidence against the blockchain again, as an auditor would
export function auditConsent(recordId) {
  return request(`/consents/${id(recordId)}/verify`, { method: 'POST', ssi: 'optional' });
}

// ---- Dashboard ----

export function getConsentStats(query) {
  return request('/stats', { query, ssi: 'optional' });
}
