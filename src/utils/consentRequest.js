// Calls the consent APIs in the KYC service (/api/v1/consent/*); consentApi.js has one function per
// route. They live on the app's own tenant URL and take the app's tokens as headers, so neither
// RequestHandler nor billingApi's request() (dashboard service, cookie session) fits.
import UtilsMixin from '../mixins/utils';
import { sanitizeUrl } from './common';

// A failed consent call. `messages` holds every problem the service named
export class ConsentApiError extends Error {
  constructor(status, messages) {
    super(messages[0] || `Request failed with status ${status}`);
    this.name = 'ConsentApiError';
    this.status = status;
    this.messages = messages.length ? messages : [this.message];
  }
}

const list = value => (Array.isArray(value) ? value : [value]).filter(item => typeof item === 'string' && item);

function toMessages(json) {
  const details = list(json?.error?.details);
  return details.length ? details : list(json?.message);
}

function toQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.append(key, value);
  });
  const text = query.toString();
  return text ? `?${text}` : '';
}

// The store and the grant types (config.GRANT_TYPES_ENUM) are passed in, so that tests need neither
export function createConsentRequest(store, grantTypes) {
  function currentApp() {
    const app = store.getters['mainStore/getSelectedService'];
    if (!app?.tenantUrl) throw new ConsentApiError(0, ['This app is not ready yet. Reload the page and try again.']);
    return app;
  }

  async function fetchToken(serviceId, grantType) {
    try {
      const { access_token: token } = await store.dispatch('mainStore/keepAccessTokenReadyForApp', {
        serviceId,
        grant_type: grantType,
      });
      return token;
    } catch (error) {
      const denied = /permission|forbidden|denied|not authorized|unauthorized/i.test(error.message);
      throw new ConsentApiError(denied ? 403 : 0, [`Could not get access to this app: ${error.message}`]);
    }
  }

  // mainStore's getValidToken always reads the selected app's stored token, whatever serviceId it is
  // given. The selected app here is the KYC app, so it can never be used for the linked SSI app.
  async function validToken(serviceId, grantType) {
    const stored = store.getters['mainStore/getAppByAppId'](serviceId)?.access_token;
    if (stored && !UtilsMixin.methods.isTokenExpired(stored)) return stored;
    return fetchToken(serviceId, grantType);
  }

  // Publishing a notice signs it through the linked SSI app. Reading only uses that app to notice a
  // failed anchor sooner, so a read goes ahead without the token when it can't be had.
  async function ssiToken(app, required) {
    const ssiAppId = app.dependentServices?.[0];
    if (!ssiAppId) {
      if (required) throw new ConsentApiError(0, ['Link an SSI service to this app first. Notices are signed with it.']);
      return null;
    }
    if (required) return validToken(ssiAppId, grantTypes.SSI_API);
    if (!app.issuerDid) return null;
    return validToken(ssiAppId, grantTypes.SSI_API).catch(() => null);
  }

  // ssi: 'none' | 'optional' | 'required', as each route documents it
  return async function request(path, { method = 'GET', query, body, ssi = 'none' } = {}) {
    const app = currentApp();
    const [kyc, linked] = await Promise.all([
      validToken(app.appId, grantTypes.CAVACH_API),
      ssi === 'none' ? null : ssiToken(app, ssi === 'required'),
    ]);

    const headers = UtilsMixin.methods.getKycServiceHeader(kyc);
    if (linked) headers['x-ssi-access-token'] = linked;

    let response;
    try {
      response = await fetch(`${sanitizeUrl(app.tenantUrl)}/api/v1/consent${path}${toQuery(query)}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      throw new ConsentApiError(0, ['The service could not be reached. Check your connection and try again.']);
    }

    const json = await response.json().catch(() => null);
    if (!response.ok) throw new ConsentApiError(response.status, toMessages(json));
    return json?.data;
  };
}
