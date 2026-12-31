// Turns one consent (GET /consent/consents/{id}) into what the Audit Record section shows: per tab,
// the main fields to read and the complete JSON behind them. Signed documents are never changed here.
import { formatDateTime, formatDuration, UTC } from './consentFormat';

const time = value => (value ? `${formatDateTime(value, UTC, { seconds: true })} UTC` : '');
const first = value => (Array.isArray(value) ? value[0] : value);

// [label, value, mono?, short?] → field (short: shown shortened, with a copy button), without the ones that have no value
const fields = rows => rows
  .filter(([, value]) => value !== undefined && value !== null && value !== '')
  .map(([label, value, mono, short]) => ({ label, value: String(value), mono: Boolean(mono), short: Boolean(short) }));

// The same fields for both anchors. No block hash: the SDK's record has it for the request anchor only
function anchorFields(credential, anchor) {
  const subject = credential?.credentialSubject || {};
  return fields([
    ['Credential ID', credential?.id, true],
    ['Issuer', credential?.issuer, true],
    ['Issued', time(credential?.issuanceDate)],
    ['Anchor type', subject.anchorType],
    ['Fingerprint', subject.fingerprint, true],
    ['Fingerprint method', subject.fingerprintMethod, true],
    ['Network', anchor?.network],
    ['Transaction', anchor?.txHash, true],
    ['Block', anchor?.blockHeight],
  ]);
}

function requestFields(request) {
  return fields([
    ['Request ID', request.id, true],
    ['Company', request.company, true],
    ['Website', request.domain],
    [request.referenceLabel || 'Reference', request.reference],
    ['Created', time(request.created)],
    ['Valid until', time(request.validUntil)],
    ['Challenge', request.challenge, true],
  ]);
}

function noticeFields(notice) {
  const subject = notice?.credentialSubject || {};
  return fields([
    ['Notice ID', subject.noticeId, true],
    ['Version', subject.version],
    ['Language', subject.language],
    ['Company', subject.companyName],
    ['Website', subject.companyDomain],
    ['Contact', subject.companyContact],
    ['Purpose', subject.purpose],
    ['Data used', subject.dataItems],
    ['Shared with', subject.sharedWith],
    ['Kept until', subject.keptUntil],
    ['How to withdraw', subject.rightsWithdraw],
    ['How to complain', subject.rightsComplain],
    ['Agree statement', subject.agreeStatement],
    ['Issued', time(notice?.issuanceDate)],
    ['Credential ID', notice?.id, true],
  ]);
}

function agreementFields(agreement) {
  const consent = first(agreement?.verifiableCredential) || {};
  const subject = consent.credentialSubject || {};
  const proof = first(agreement?.proof) || {};
  return fields([
    ['Decision', subject.decision],
    ['User DID', agreement?.holder || consent.issuer, true, true],
    ['Signed', time(proof.created)],
    ['Signed with key', proof.verificationMethod, true],
    ['Challenge', proof.challenge, true],
    ['Website', proof.domain],
    ['Request fingerprint', subject.requestFingerprint, true],
    ['Request anchor transaction', subject.requestAnchorTxHash, true],
    ['Request anchor block', subject.requestAnchorBlockHeight],
  ]);
}

function verificationFields(verification) {
  return fields([
    ['Result', verification?.result === 'verified' ? 'Verified' : verification?.result && 'Failed'],
    ['Summary', verification?.summary],
    ['Checked', time(verification?.time)],
  ]);
}

// The ConsentRequestPackage, as the request API returned it. A consent has its parts, and also the anchor's
// block, which was not in the package
function requestPackage({ package: documents, request, requestAnchor }) {
  if (documents) return documents;
  if (!request || !requestAnchor) return request;
  const { network, txHash, credential } = requestAnchor;
  return {
    type: 'ConsentRequestPackage',
    version: 1,
    request,
    requestAnchorCredential: credential,
    requestAnchorTx: { network, txHash },
  };
}

export function auditTabs(consent) {
  const { request, agreement, verification, requestAnchor, auditAnchor } = consent;
  return [
    { key: 'notice', label: 'Notice', json: request?.notice, fields: noticeFields(request?.notice), shownText: request?.notice?.credentialSubject?.displayedText },
    { key: 'request', label: 'Request', json: requestPackage(consent), fields: request ? requestFields(request) : [] },
    { key: 'request-anchor', label: 'Request anchor', json: requestAnchor?.credential, fields: anchorFields(requestAnchor?.credential, requestAnchor) },
    { key: 'agreement', label: 'Agreement', json: agreement, fields: agreementFields(agreement) },
    { key: 'verification', label: 'Verification result', json: verification, fields: verificationFields(verification), checks: verification?.checks || [] },
    {
      key: 'audit-anchor',
      label: 'Audit anchor',
      json: auditAnchor?.credential,
      fields: anchorFields(auditAnchor?.credential, { ...auditAnchor, blockHeight: consent.timeline?.auditAnchorBlockHeight }),
    },
  ];
}

// The five steps. `proven` marks the two whose time comes from a block, not from a clock someone sets
export function timelineSteps(consent) {
  const timeline = consent.timeline || {};
  const agreed = {
    service: 'Signed for the user with a key the SSI service holds. The time is the service\'s clock.',
    user: 'Signed by the user with their own key. The time is the user\'s clock.',
  }[consent.signedBy] || 'The agreement was signed. The time is the signer\'s clock.';
  const block = height => (height ? ` Block ${height}.` : '');
  return [
    { key: 'asked', title: 'Consent asked', at: timeline.requestCreatedAt, text: 'The request was created with this exact notice.' },
    { key: 'request-anchored', title: 'Request anchored', at: timeline.requestAnchoredAt, proven: true, text: `The request's fingerprint was written to the blockchain.${block(timeline.requestAnchorBlockHeight)}` },
    { key: 'agreed', title: 'User agreed', at: timeline.agreedAt, text: agreed },
    { key: 'saved', title: 'Record saved', at: timeline.recordSavedAt, text: 'The agreement was checked and stored as this record.' },
    {
      key: 'audit-anchored',
      title: 'Record anchored',
      at: timeline.auditAnchoredAt,
      proven: true,
      text: timeline.auditAnchoredAt
        ? `The record's fingerprint was written to the blockchain.${block(timeline.auditAnchorBlockHeight)}`
        : consent.proofStatus === 'failed'
          ? 'The anchor failed. Send the same agreement to the verify API again to retry it.'
          : 'Waiting for the blockchain. This usually takes under a minute.',
    },
  ];
}

export function timelineConclusion({ timeline }) {
  const duration = formatDuration(timeline.requestAnchoredAt, timeline.auditAnchoredAt);
  if (!duration) return 'Once the record is anchored, the blockchain proves that the user agreed between the two anchors.';
  return `The blockchain proves that the user agreed between the two anchors, a window of ${duration}. The other times come from the clocks of the systems involved.`;
}

// ---- A request without a consent yet (GET /consent/requests/{id}) ----

// Its documents in the shape of a consent, for auditTabs(). null until it is anchored
export function requestAsConsent({ package: documents }) {
  if (!documents) return null;
  return {
    package: documents,
    request: documents.request,
    requestAnchor: { ...documents.requestAnchorTx, credential: documents.requestAnchorCredential },
  };
}

const REQUEST_ANCHOR = {
  pending: { text: 'Waiting for the blockchain. This usually takes under a minute.', missing: 'Not yet' },
  submitted: { text: 'The request\'s fingerprint was written to the blockchain.', done: true, missing: 'Done' },
  failed: { text: 'Writing the fingerprint to the blockchain failed.', missing: 'Failed' },
  revoked: { text: 'The request was anchored, and then cancelled on the blockchain.', done: true, missing: 'Cancelled' },
  suspended: { text: 'The request was anchored, and then suspended on the blockchain.', done: true, missing: 'Suspended' },
};

// What happened so far, and what is still to come
export function requestSteps({ status, anchorStatus, agreedAt, usedAt, validUntil, createdAt }) {
  const ended = status === 'expired';
  const steps = [
    { key: 'asked', title: 'Consent asked', at: createdAt, text: 'The request was created with this exact notice.' },
    { key: 'request-anchored', title: 'Request anchored', ...REQUEST_ANCHOR[anchorStatus] },
  ];
  if (agreedAt || !ended) {
    steps.push({
      key: 'agreed',
      title: 'User agreed',
      at: agreedAt,
      missing: usedAt ? 'Not known' : 'Not yet',
      text: agreedAt || usedAt ? 'The agreement was signed.' : `The user can agree until ${time(validUntil)}.`,
    });
  }
  if (ended) {
    steps.push({ key: 'expired', title: 'Expired', at: validUntil, text: 'Time ran out before a consent was recorded.' });
  } else {
    steps.push({
      key: 'saved',
      title: 'Record saved',
      at: usedAt,
      missing: 'Not yet',
      text: usedAt ? 'The agreement was checked and stored as a consent record.' : 'Happens when your server sends the agreement to the verify API.',
    });
  }
  return steps;
}

// What the page says about the request's state, and what to do next
export function requestAdvice({ status, anchorStatus, agreedAt, validUntil }) {
  if (status === 'used') return { tone: 'info', text: 'The user agreed, and the consent is recorded.' };
  if (status === 'expired') {
    return agreedAt
      ? { tone: 'warning', text: 'The user agreed, but the agreement was not verified in time, so no consent was recorded. Create a new request to ask again.' }
      : { tone: 'muted', text: 'Time ran out before the user agreed. This does not mean that they refused. Create a new request to ask again.' };
  }
  if (anchorStatus === 'failed') return { tone: 'error', text: 'This request could not be written to the blockchain, so the user cannot agree to it. Create a new request.' };
  if (anchorStatus === 'revoked') return { tone: 'error', text: 'This request was cancelled, so the user cannot agree to it. Create a new request.' };
  if (anchorStatus === 'suspended') return { tone: 'warning', text: 'This request is suspended, so the user cannot agree to it now.' };
  if (agreedAt) return { tone: 'warning', text: `The user agreed, but the consent is not recorded yet. Send the agreement to the verify API before ${time(validUntil)}.` };
  if (anchorStatus === 'pending') return { tone: 'info', text: 'The request is on the way to the blockchain. The user can agree after that.' };
  return { tone: 'info', text: `Waiting for the user. They can agree until ${time(validUntil)}.` };
}
