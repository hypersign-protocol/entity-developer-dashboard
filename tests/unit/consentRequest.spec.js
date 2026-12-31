import { expect } from 'chai'
import { createConsentRequest } from '@/utils/consentRequest'

const token = name => `h.${Buffer.from(JSON.stringify({ exp: 4102444800, name })).toString('base64')}.s`
const kycApp = { appId: 'kyc', tenantUrl: 'https://tenant.example/', issuerDid: 'did:hid:z1', dependentServices: ['ssi'], access_token: token('kyc') }
const ssiApp = { appId: 'ssi', access_token: token('ssi') }

describe('consentRequest', () => {
  const realFetch = global.fetch
  let calls
  let answer
  let apps
  let refreshed

  // As mainStore: the selected app is the KYC app
  const request = createConsentRequest({
    getters: {
      get 'mainStore/getSelectedService'() { return apps[0] },
      'mainStore/getAppByAppId': appId => apps.find(app => app.appId === appId)
    },
    dispatch: (action, { serviceId }) => {
      refreshed.push(serviceId)
      return serviceId === 'denied' ? Promise.reject(new Error('Permission denied')) : Promise.resolve({ access_token: `new-${serviceId}` })
    }
  }, { SSI_API: 'access_service_ssi', CAVACH_API: 'access_service_kyc' })

  beforeEach(() => {
    calls = []
    answer = { ok: true, status: 200, json: { data: {} } }
    global.fetch = (url, options) => {
      calls.push({ url, ...options })
      const { ok, status, json } = answer
      return Promise.resolve({ ok, status, json: () => Promise.resolve(json) })
    }
    apps = [kycApp, ssiApp]
    refreshed = []
  })
  after(() => { global.fetch = realFetch })

  it('signs a notice with the linked SSI app\'s token, not the selected app\'s', async () => {
    await request('/notices', { method: 'POST', body: { purpose: 'Why' }, ssi: 'required' })
    expect(calls[0].url).to.equal('https://tenant.example/api/v1/consent/notices')
    expect(calls[0].headers['x-kyc-access-token']).to.equal(kycApp.access_token)
    expect(calls[0].headers['x-ssi-access-token']).to.equal(ssiApp.access_token)
  })

  it('sends no SSI token where the route does not use one, or the app has no issuer DID', async () => {
    await request('/notices')
    apps = [{ ...kycApp, issuerDid: undefined }, ssiApp]
    await request('/consents/rec_1', { ssi: 'optional' })
    calls.forEach(call => expect(call.headers).to.not.have.property('x-ssi-access-token'))
  })

  it('refuses to publish without a linked SSI app, before calling the service', async () => {
    apps = [{ ...kycApp, dependentServices: [] }]
    const error = await request('/notices', { method: 'POST', body: {}, ssi: 'required' }).catch(e => e)
    expect(error.message).to.contain('Link an SSI service')
    expect(calls).to.have.length(0)
  })

  it('keeps the status and every problem the service names', async () => {
    answer = { ok: false, status: 400, json: { message: 'Bad Request', error: { details: ['a is wrong', 'b is wrong'] } } }
    const error = await request('/notices').catch(e => e)
    expect(error.status).to.equal(400)
    expect(error.messages).to.deep.equal(['a is wrong', 'b is wrong'])
  })

  it('refreshes a missing SSI token for the SSI app', async () => {
    apps = [kycApp]
    await request('/consents', { ssi: 'optional' })
    expect(refreshed).to.deep.equal(['ssi'])
    expect(calls[0].headers['x-ssi-access-token']).to.equal('new-ssi')
  })

  it('reads without the SSI token when a teammate may not have one, but does not publish', async () => {
    apps = [{ ...kycApp, dependentServices: ['denied'] }]
    await request('/consents', { ssi: 'optional' })
    expect(calls[0].headers).to.not.have.property('x-ssi-access-token')
    const error = await request('/notices', { method: 'POST', body: {}, ssi: 'required' }).catch(e => e)
    expect(error.status).to.equal(403)
    expect(calls).to.have.length(1)
  })

  it('leaves empty filters out of the query', async () => {
    await request('/consents', { query: { search: '', noticeId: 'n 1', cursor: undefined, utcOffset: '+05:30' } })
    expect(calls[0].url).to.contain('/consents?noticeId=n+1&utcOffset=%2B05%3A30')
  })
})
