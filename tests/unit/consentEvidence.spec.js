import { expect } from 'chai'
import { auditTabs, requestAdvice, requestAsConsent, requestSteps, timelineConclusion, timelineSteps } from '@/utils/consentEvidence'

const pending = {
  proofStatus: 'pending',
  signedBy: 'service',
  timeline: {
    requestCreatedAt: '2026-12-15T10:42:09Z', requestAnchoredAt: '2026-12-15T10:42:10Z', requestAnchorBlockHeight: 1205000,
    agreedAt: '2026-12-15T10:42:41Z', recordSavedAt: '2026-12-15T10:42:42Z', auditAnchoredAt: null, auditAnchorBlockHeight: null
  },
  request: { id: 'req_1', reference: 'T-1', referenceLabel: 'Ticket', notice: { credentialSubject: { version: 2, purpose: 'Why' } } },
  agreement: { holder: 'did:hid:zUser', proof: { challenge: 'abc' }, verifiableCredential: [{ credentialSubject: { decision: 'agreed' } }] },
  verification: { result: 'verified', checks: [{ name: 'request-open', result: 'passed' }] },
  requestAnchor: { network: 'atman', txHash: 'AA', blockHeight: 1205000, credential: { id: 'vc_1' } },
  auditAnchor: null
}
const tabOf = (consent, key) => auditTabs(consent).find(tab => tab.key === key)
const fieldsOf = (consent, key) => tabOf(consent, key).fields
  .reduce((all, field) => ({ ...all, [field.label]: field.value }), {})

describe('consentEvidence', () => {
  it('lists the five steps and marks only the two anchors as proven', () => {
    const steps = timelineSteps(pending)
    expect(steps).to.have.length(5)
    expect(steps.filter(step => step.proven).map(step => step.key)).to.deep.equal(['request-anchored', 'audit-anchored'])
    expect(steps[4].text).to.contain('Waiting')
  })

  it('says who signed, without guessing when it is not known', () => {
    expect(timelineSteps(pending)[2].text).to.contain('SSI service')
    expect(timelineSteps({ ...pending, signedBy: 'user' })[2].text).to.contain('their own key')
    expect(timelineSteps({ ...pending, signedBy: null })[2].text).to.not.contain('SSI service')
  })

  it('reads the main fields of each document', () => {
    expect(fieldsOf(pending, 'request')).to.include({ 'Request ID': 'req_1', Ticket: 'T-1' })
    expect(fieldsOf(pending, 'notice')).to.include({ Version: '2', Purpose: 'Why' })
    expect(fieldsOf(pending, 'agreement')).to.include({ Decision: 'agreed', 'User DID': 'did:hid:zUser', Challenge: 'abc' })
    expect(fieldsOf(pending, 'request-anchor')).to.include({ Block: '1205000', Transaction: 'AA' })
  })

  it('lists the documents in the order they are made', () => {
    expect(auditTabs(pending).map(tab => tab.label)).to.deep.equal(
      ['Notice', 'Request', 'Request anchor', 'Agreement', 'Verification result', 'Audit anchor']
    )
  })

  it('keeps the text shown to the user apart from the other notice fields', () => {
    const notice = { credentialSubject: { purpose: 'Why', displayedText: 'Line one\n\nLine two' } }
    const tab = tabOf({ ...pending, request: { ...pending.request, notice } }, 'notice')
    expect(tab.shownText).to.equal('Line one\n\nLine two')
    expect(tab.fields.map(field => field.label)).to.deep.equal(['Purpose'])
  })

  it('has the whole request package behind the request, the same before and after the user agreed', () => {
    const documents = {
      type: 'ConsentRequestPackage', version: 1, request: pending.request,
      requestAnchorCredential: { id: 'vc_1' }, requestAnchorTx: { network: 'atman', txHash: 'AA' }
    }
    expect(tabOf(pending, 'request').json).to.deep.equal(documents)
    expect(tabOf(requestAsConsent({ package: documents }), 'request').json).to.equal(documents)
  })

  it('shows the same fields for both anchors', () => {
    const credential = { id: 'vc_1', issuer: 'did:hid:zCompany', credentialSubject: { anchorType: 'any', fingerprint: 'f' } }
    const anchored = {
      ...pending,
      timeline: { ...pending.timeline, auditAnchorBlockHeight: 1205008 },
      requestAnchor: { network: 'atman', txHash: 'AA', blockHeight: 1205000, blockHash: 'CD', credential },
      auditAnchor: { network: 'atman', txHash: 'BB', credential }
    }
    expect(Object.keys(fieldsOf(anchored, 'request-anchor'))).to.deep.equal(Object.keys(fieldsOf(anchored, 'audit-anchor')))
    expect(fieldsOf(anchored, 'audit-anchor')).to.include({ Block: '1205008', Transaction: 'BB' })
  })

  it('copes with a record that has no audit anchor yet', () => {
    const tab = auditTabs(pending).find(item => item.key === 'audit-anchor')
    expect(tab.json).to.equal(undefined)
    expect(tab.fields).to.deep.equal([])
  })
})

describe('consentEvidence of a request without a consent', () => {
  const open = {
    status: 'open', anchorStatus: 'submitted', createdAt: '2026-12-15T10:42:09Z', validUntil: '2026-12-15T11:12:09Z', agreedAt: null, usedAt: null,
    package: { request: pending.request, requestAnchorCredential: { id: 'vc_1' }, requestAnchorTx: { network: 'atman', txHash: 'AA' } }
  }
  const agreedAt = '2026-12-15T10:50:00Z'
  const keys = request => requestSteps(request).map(step => step.key)

  it('shows what is still to come while the request is open', () => {
    expect(keys(open)).to.deep.equal(['asked', 'request-anchored', 'agreed', 'saved'])
    expect(requestSteps(open)[2]).to.include({ at: null, missing: 'Not yet' })
    expect(requestAdvice(open).text).to.contain('Waiting for the user')
  })

  it('ends with the expiry, and never says that the user refused or agreed when they did not', () => {
    const expired = { ...open, status: 'expired' }
    expect(keys(expired)).to.deep.equal(['asked', 'request-anchored', 'expired'])
    expect(requestAdvice(expired).text).to.contain('does not mean that they refused')
    expect(keys({ ...expired, agreedAt })).to.deep.equal(['asked', 'request-anchored', 'agreed', 'expired'])
    expect(requestAdvice({ ...expired, agreedAt }).text).to.contain('not verified in time')
  })

  it('says what to do when the user agreed, or cannot agree', () => {
    expect(requestAdvice({ ...open, agreedAt }).text).to.contain('verify API')
    expect(requestAdvice({ ...open, anchorStatus: 'failed' }).tone).to.equal('error')
    expect(requestAdvice({ ...open, anchorStatus: 'pending' }).text).to.contain('on the way')
    expect(requestSteps({ ...open, anchorStatus: 'pending' })[1].missing).to.equal('Not yet')
  })

  it('has the documents of the package, and none before the request is anchored', () => {
    const withJson = auditTabs(requestAsConsent(open)).filter(tab => tab.json).map(tab => tab.key)
    expect(withJson).to.deep.equal(['notice', 'request', 'request-anchor'])
    expect(requestAsConsent({ ...open, package: null })).to.equal(null)
  })

  it('names the window between the anchors only when both are known', () => {
    expect(timelineConclusion(pending)).to.contain('Once the record is anchored')
    const timeline = { ...pending.timeline, auditAnchoredAt: '2026-12-15T10:42:58Z' }
    expect(timelineConclusion({ timeline })).to.contain('48 seconds')
  })
})
