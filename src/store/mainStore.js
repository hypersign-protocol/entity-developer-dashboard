/* eslint-disable no-unused-vars */
import Vue from 'vue';
import Vuex from 'vuex';
import config from '../config'
import UtilsMixin from '../mixins/utils.js'
import { sanitizeUrl } from '../utils/common.js'
import { normalizeStatusReasons, currentStatusReasonCodes } from '../utils/statusReasons.js'
import { hasAccess as checkAccess, canOpenPage as checkPage } from '../utils/permissions.js'
import { RequestHandler, JWTExpiredErrorMessageHandling } from '../utils/utils.js'

const { apiServer, studioServer } = config;
const apiServerBaseUrl = sanitizeUrl(apiServer.host) + apiServer.basePath;
const normalizeCredit = (credit) => ({
    ...credit,
    totalCredits: credit?.apiCredit?.total ?? credit?.totalCredits ?? 0,
    used: credit?.apiCredit?.used ?? credit?.used ?? 0,
    creditScope: credit?.onChainAllowanceScopes ?? credit?.creditScope ?? []
});
Vue.use(Vuex)


const mainStore = {
    namespaced: true,
    mixin: [UtilsMixin],
    state: {
        isAuthenticated: false,
        userDetails: {},
        appList: [],
        totalAppCount: 0,
        showMainSideNavBar: true,
        serviceList: [],
        sessionList: [],
        userList: [],
        totalUserCount: 0,
        selectedServiceId: "",
        didList: [],
        didListsByService: {},
        didPaginationByService: {},
        schemaListsByService: {},
        schemaPaginationByService: {},
        onchainconfigs: [],
        onChainConfig: {},
        isLoggedOut: false,
        totalSessionCount: 0,
        tenantAccount: null,
        widgetConfig: {

        },
        widgetConfigs: [],
        totalWidgetConfigCount: 0,
        kybWidgetConfig: {

        },
        webhookConfig: {},
        kycWebpageConfig: {},
        kybWebpageConfig: {},
        marketPlaceApps: [],
        adminMembers: [],
        myInvitions: [],
        allRoles: [],
        usageDetails: {},
        kycCredits: [],
        ssiCredits: [],

        schemaList: [],
        credentialList: [],
        totalCredentialCount: 0,
        companies: [],
        companyExecutives: [],
        complianceData: null
    },
    getters: {
        getIfAuthenticated: (state) => { return state.isAuthenticated },
        getIsLoggedOut: (state) => {
            return state.isLoggedOut
        },
        getAdminMembersgetter: (state) => {
            return state.adminMembers
        },
        getMyInvitions: (state) => {
            return state.myInvitions
        },
        getAllRoles: (state) => {
            return state.allRoles
        },
        getParseAuthToken() {
            const authTokne = localStorage.getItem('authToken');
            if (!authTokne) {
                return {};
            }
            var base64Url = authTokne.split('.')[1];
            var base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            var jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function (c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            return JSON.parse(jsonPayload);
        },
        getAuthToken() {
            return localStorage.getItem('authToken')
        },
        getPreparedMarketPlaceApps: (state) => {
            return state.preparedMarketPlaceApps
        },
        getAppByAppId: (state) => (appId) => {
            return state.appList.find(x => x.appId === appId);
        },
        getAllServices: (state) => {
            return state.serviceList;
        },
        getAppsWithSSIServices: (state) => {
            return state.appList.filter(x => x.services[0].id === config.SERVICE_TYPES.SSI_API)
        },
        getAppsWithKYCServices: (state) => {
            return state.appList.filter(x => x.services[0].id === config.SERVICE_TYPES.CAVACH_API)
        },
        getAppsWithQuestServices: (state) => {
            return state.appList.filter(x => x.services[0].id === config.SERVICE_TYPES.QUEST)
        },
        getServiceById: (state) => (serviceId) => {
            return state.serviceList.find(x => x.id === serviceId)
        },
        getSessionDetailsBySessionId: (state) => (sessionId) => {
            return state.sessionList.find(x => x.sessionId === sessionId)
        },
        getSelectedService: (state) => {
            return state.appList.find(x => x.appId === state.selectedServiceId)
        },

        // eslint-disable-next-line 
        // Team-member permissions (see utils/permissions.js): everything in your own account;
        // in a team account only what the role allows
        accessContext: (state) => ({
            isTeamAccount: Boolean(state.tenantAccount),
            accessList: (state.userDetails && state.userDetails.accessList) || [],
        }),
        hasAccess: (state, getters) => (serviceType, access) => checkAccess(getters.accessContext, serviceType, access),
        canOpenPage: (state, getters) => (path) => checkPage(getters.accessContext, path),
        getUserAccessList: (state) => (service) => {
            return state.userDetails.accessList ? state.userDetails.accessList.filter(access => access.serviceType === service) : []
        },

        getOnChainConfig: (state) => {
            return state.onChainConfig
        },
        getWidgetnConfig: (state) => {
            return state.widgetConfig
        },
        getWidgetConfigs: (state) => {
            return state.widgetConfigs
        },
        getKybWidgetConfig: (state) => {
            return state.kybWidgetConfig
        },
        getWebhookConfig: (state) => {
            return state.webhookConfig
        },
        getKYCWebpageConfig: (state) => {
            return state.kycWebpageConfig
        },
        getKYBWebpageConfig: (state) => {
            return state.kybWebpageConfig
        },
        getMarketPlaceApps: (state) => {
            return state.marketPlaceApps
        },

        getUsageDetails: (state) => {
            return state.usageDetails
        },

        getKYCCredits: (state) => {
            return state.kycCredits
        },
        getSsiCredits: (state) => {
            return state.ssiCredits
        },
        getCompanies: (state) => {
            return state.companies
        },
        getCompanyExecutives: (state) => {
            return state.companyExecutives
        },
        getComplianceData: (state) => {
            return state.complianceData
        },
        getUserDetails: (state) => {
            return state.userDetails
        },
        isMFAEnabled: (state) => {
            return state.userDetails.authenticators?.some(auth => auth.isTwoFactorAuthenticated);
        },
        getSwitchedTenantAccount: (state) => {
            return state.tenantAccount
        }
    },
    mutations: {
        setIfAuthenticated: (state, payload = true) => {
            state.isAuthenticated = payload;
        },
        setSwitchedTenantAccount: (state, payload) => {
            state.tenantAccount = payload
        },
        setIsLoggedOut: (state, payload = false) => {
            state.isLoggedOut = payload;
            // localStorage.removeItem("authToken");
            localStorage.removeItem("user");
            localStorage.removeItem("credentials");
            localStorage.removeItem("userData");
            localStorage.removeItem("selectedOrg")
            localStorage.removeItem("vuex");
        },
        setAuthToken(state, payload) {
            if (payload) {
                localStorage.setItem("authToken", payload);
            }
        },
        updateAnMarketPlaceApp(state, payload) {
            const tempToUpdateIndex = state.marketPlaceApps.findIndex(x => x.appId === payload.appId);
            Object.assign(state.marketPlaceApps[tempToUpdateIndex], { ...payload });
        },
        setOnChainConfig: (state, payload) => {
            state.onChainConfig = { ...payload }
        },
        setWidgetConfig: (state, payload) => {
            state.widgetConfig = { ...payload }
        },
        setWidgetConfigs: (state, payload) => {
            state.widgetConfigs = Array.isArray(payload) ? [...payload] : []
        },
        setTotalWidgetConfigCount: (state, payload) => {
            state.totalWidgetConfigCount = payload || 0
        },
        setKybWidgetConfig: (state, payload) => {
            state.kybWidgetConfig = { ...payload }
        },
        setWebhookConfig: (state, payload) => {
            state.webhookConfig = { ...payload }
        },
        setKYCWebpageConfig: (state, payload) => {
            state.kycWebpageConfig = { ...payload }
        },
        setKYBWebpageConfig: (state, payload) => {
            state.kybWebpageConfig = { ...payload }
        },
        setMainSideNavBar: (state, payload) => {
            state.showMainSideNavBar = payload ? payload : false;
        },
        resetStoreForTeantSwitch(state) {
            state.appList = []
            state.totalAppCount = 0
            state.widgetConfig = {}
            state.widgetConfigs = []
            state.totalWidgetConfigCount = 0
            state.kybWidgetConfig = {}
            state.webhookConfig = {}
            state.kycWebpageConfig = {}
            state.kybWebpageConfig = {}
            state.kycCredits = []
            state.ssiCredits = []
            state.tenantAccount = null
            state.sessionList = []
            state.userList = []
            state.ssiCredits = []
            state.schemaList = []
            state.credentialList = []
            state.totalCredentialCount = 0
            state.companies = []
            state.companyExecutives = []
            state.complianceData = null
        },
        resetMainStore(state) {
            state.tenantAccount = null
            state.isAuthenticated = false
            state.userDetails = {}
            state.appList = []
            state.totalAppCount = 0
            state.showMainSideNavBar = true
            state.serviceList = []
            state.sessionList = []
            state.userList = []
            state.totalUserCount = 0
            state.selectedServiceId = ""
            state.didList = []
            state.didListsByService = {}
            state.didPaginationByService = {}
            state.schemaListsByService = {}
            state.schemaPaginationByService = {}
            state.onchainconfigs = []
            state.onChainConfig = {}
            state.isLoggedOut = false
            state.totalSessionCount = 0
            state.widgetConfig = {}
            state.widgetConfigs = []
            state.totalWidgetConfigCount = 0
            state.kybWidgetConfig = {}
            state.webhookConfig = {}
            state.kycWebpageConfig = {}
            state.kybWebpageConfig = {}
            state.marketPlaceApps = []
            state.adminMembers = []
            state.myInvitions = []
            state.allRoles = []
            state.usageDetails = {}
            state.kycCredits = []
            state.ssiCredits = []
            state.schemaList = []
            state.credentialList = []
            state.totalCredentialCount = 0
            state.companies = []
            state.companyExecutives = []
            state.complianceData = null
        },
        insertAllApps(state, payload) {
            state.appList = payload.data;
            state.totalAppCount = payload.totalCount;
        },
        insertAllServices(state, payload) {
            state.serviceList = payload;
        },
        insertMarketplaceApps(state, payload) {
            state.marketPlaceApps = payload;
        },
        updateAnApp(state, payload) {
            const tempToUpdateIndex = state.appList.findIndex(x => x.appId === payload.appId);
            Object.assign(state.appList[tempToUpdateIndex], { ...payload });
        },
        insertAnApp(state, payload) {
            if (!state.appList.find(x => x.appId === payload.appId)) {
                state.appList.unshift(payload);
            }
            // else {
            //      this.commit('updateAnApp', payload);
            // }
        },
        insertSessions(state, payload) {
            state.sessionList = payload.sessionList;
            state.totalSessionCount = payload.totalCount
        },
        insertUsers(state, payload) {
            state.userList = payload.userList;
            state.totalUserCount = payload.totalCount
        },

        insertAppsOnChainConfigs(state, payload) {
            state.onchainconfigs = payload
        },

        updateSessionDetails(state, payload) {
            const sessionIndexToUpdate = state.sessionList.findIndex(x => x.sessionId = payload.sessionId)
            if (sessionIndexToUpdate > -1) {
                state.sessionList[sessionIndexToUpdate] = payload
            } else {
                state.sessionList.unshift(payload)
            }
        },
        setSelectedAppId: (state, payload) => {
            if (state.selectedServiceId !== payload) {
                state.widgetConfig = {}
                state.widgetConfigs = []
                state.totalWidgetConfigCount = 0
                state.kybWidgetConfig = {}
                state.webhookConfig = {}
                state.kycWebpageConfig = {}
                state.kybWebpageConfig = {}
            }
            state.selectedServiceId = payload;
        },

        setDIDList(state, payload) {
            state.didList = payload;
        },
        cacheDIDPage(state, { serviceKey, page, limit, totalCount, dids }) {
            const pages = state.didListsByService[serviceKey] || {};
            const cachedByDid = new Map(Object.values(pages).flat().map(did => [did.did, did]));
            const mergedDIDs = dids.map(did => {
                const cached = cachedByDid.get(did.did);
                return cached ? { ...did, ...cached } : did;
            });
            Vue.set(pages, page, mergedDIDs);
            Vue.set(state.didListsByService, serviceKey, pages);
            Vue.set(state.didPaginationByService, serviceKey, { page, limit, totalCount });
            state.didList = Object.keys(pages).sort((a, b) => Number(a) - Number(b)).flatMap(key => pages[key]);
        },
        activateDIDService(state, serviceKey) {
            const pages = state.didListsByService[serviceKey] || {};
            state.didList = Object.keys(pages).sort((a, b) => Number(a) - Number(b)).flatMap(key => pages[key]);
        },
        cacheResolvedDIDDocument(state, { serviceKey, did, didDocument, name }) {
            const pages = state.didListsByService[serviceKey] || {};
            Object.keys(pages).forEach(page => {
                const index = pages[page].findIndex(item => item.did === did);
                if (index >= 0) Vue.set(pages[page], index, {
                    ...pages[page][index], didDocument, ...(name ? { name } : {})
                });
            });
            const index = state.didList.findIndex(item => item.did === did);
            if (index >= 0) Vue.set(state.didList, index, {
                ...state.didList[index], didDocument, ...(name ? { name } : {})
            });
        },
        setSchemaList(state, payload) {
            state.schemaList = payload;
        },
        cacheSchemaPage(state, { serviceKey, page, limit, totalCount, schemas }) {
            const pages = state.schemaListsByService[serviceKey] || {};
            const cachedById = new Map(Object.values(pages).flat().map(schema => [schema.id, schema]));
            const mergedSchemas = schemas.map(schema => {
                const cached = cachedById.get(schema.id);
                return cached ? { ...schema, ...cached } : schema;
            });
            Vue.set(pages, page, mergedSchemas);
            Vue.set(state.schemaListsByService, serviceKey, pages);
            Vue.set(state.schemaPaginationByService, serviceKey, { page, limit, totalCount });
            state.schemaList = Object.keys(pages).sort((a, b) => Number(a) - Number(b)).flatMap(key => pages[key]);
        },
        activateSchemaService(state, serviceKey) {
            const pages = state.schemaListsByService[serviceKey] || {};
            state.schemaList = Object.keys(pages).sort((a, b) => Number(a) - Number(b)).flatMap(key => pages[key]);
        },
        setCredentialList(state, payload) {
            state.credentialList = payload.credentialList;
            state.totalCredentialCount = payload.totalCount;
        },
        insertDIDList(state, payload) {
            state.didList.unshift(payload);
        },
        insertSchemaList(state, payload) {
            const { serviceKey, ...schema } = payload;
            state.schemaList.unshift(schema);
            if (serviceKey) {
                const pages = state.schemaListsByService[serviceKey] || {};
                if (pages[1] && !pages[1].some(item => item.id === schema.id)) Vue.set(pages, 1, [schema, ...pages[1]]);
                Vue.set(state.schemaListsByService, serviceKey, pages);
            }
        },
        insertCredentialList(state, payload) {
            state.credentialList.unshift(payload);
        },
        updateADID(state, payload) {
            const { serviceKey, ...didPayload } = payload;
            let index = state.didList.findIndex(x => x.did === payload.did);
            if (index >= 0) {
                Object.assign(state.didList[index], didPayload);
            } else {
                state.didList.push(didPayload);
            }
            if (serviceKey) {
                const pages = state.didListsByService[serviceKey] || {};
                Object.keys(pages).forEach(page => {
                    const didIndex = pages[page].findIndex(x => x.did === payload.did);
                    if (didIndex >= 0) Vue.set(pages[page], didIndex, { ...pages[page][didIndex], ...didPayload });
                });
            }
        },
        updateASchema(state, payload) {
            const { serviceKey, ...schemaPayload } = payload;
            let index = state.schemaList.findIndex(x => x.id === schemaPayload.id);
            if (index >= 0) {
                Object.assign(state.schemaList[index], schemaPayload);
            } else {
                state.schemaList.push(schemaPayload);
            }
            if (serviceKey) {
                const pages = state.schemaListsByService[serviceKey] || {};
                Object.keys(pages).forEach(page => {
                    const schemaIndex = pages[page].findIndex(x => x.id === schemaPayload.id);
                    if (schemaIndex >= 0) Vue.set(pages[page], schemaIndex, { ...pages[page][schemaIndex], ...schemaPayload });
                });
            }
        },
        updateACredential(state, payload) {
            let index = state.credentialList.findIndex(x => x.id === payload.id);
            if (index >= 0) {
                Object.assign(state.credentialList[index], { ...payload });
            } else {
                state.credentialList.push(payload);
            }
        },
        setAdminMembers: (state, payload) => {
            state.adminMembers = payload
        },
        setMyInvitions: (state, payload) => {
            state.myInvitions = payload
        },

        setAllRoles: (state, payload) => {
            state.allRoles = payload
        },

        setUsageDetails: (state, payload) => {
            state.usageDetails = payload
        },

        setKYCCredits: (state, payload) => {
            state.kycCredits = Array.isArray(payload) ? payload.map(normalizeCredit) : []
        },
        setSSICredits: (state, payload) => {
            state.ssiCredits = Array.isArray(payload) ? payload.map(normalizeCredit) : []
        },
        setCompanies: (state, payload) => {
            state.companies = payload
        },
        clearCompanies: (state) => {
            state.companies = []
        },
        setCompanyExecutives: (state, payload) => {
            state.companyExecutives = payload
        },
        clearCompanyExecutives: (state) => {
            state.companyExecutives = []
        },
        setComplianceData: (state, payload) => {
            state.complianceData = payload
        },
        clearComplianceData: (state) => {
            state.complianceData = null
        },
        setUserDetails: (state, payload) => {
            state.userDetails = payload
        }
    },

    actions: {

        /// Member 

        // eslint-disable-next-line no-empty-pattern
        inviteMember: async ({ getters, dispatch }, payload) => {
            const url = `${apiServerBaseUrl}/tenants/invitations`;
            const resp = await RequestHandler(url, 'POST', {
                emailId: payload.emailId,
                roleId: payload.roleId
            },
                UtilsMixin.methods.getHeader(getters.getAuthToken))

            if (!resp || Array.isArray(resp.message)) {
                throw new Error(resp?.message?.join(',') || resp?.message);
            } else if ('statusCode' in resp && resp.statusCode !== 200 && resp.statusCode !== 201) {
                throw new Error(resp.message)

            }

            dispatch('getPeopleMembers')
            return resp;

        },

        // eslint-disable-next-line no-empty-pattern
        acceptInvition: async ({ getters, dispatch }, payload) => {
            const url = `${apiServerBaseUrl}/tenants/invitations/${payload}/accept`;
            const resp = await RequestHandler(url, 'POST', {}, UtilsMixin.methods.getHeader(getters.getAuthToken))


            if (!resp || Array.isArray(resp.message)) {
                throw new Error(resp?.message?.join(',') || resp?.message);
            } else if ('statusCode' in resp && resp.statusCode !== 200 && resp.statusCode !== 201) {
                throw new Error(resp.message)
            }
            await dispatch('getInvitions');
            return resp;

        },

        // eslint-disable-next-line no-empty-pattern
        deleteMember: async ({ getters, dispatch }, payload) => {
            const url = `${apiServerBaseUrl}/tenants/`;
            const resp = await RequestHandler(url,
                'DELETE',
                {
                    emailId: payload

                },
                UtilsMixin.methods.getHeader(getters.getAuthToken),
            )
            if (!resp || Array.isArray(resp.message)) {
                throw new Error(resp?.message?.join(',') || resp?.message);
            } else if ('statusCode' in resp && resp.statusCode !== 200 && resp.statusCode !== 201) {
                throw new Error(resp.message)

            }
            await dispatch('getPeopleMembers');
            return resp;

        },

        getPeopleMembers: async ({ getters, commit }) => {
            const url = `${apiServerBaseUrl}/tenants`;

            const response = await RequestHandler(url, 'GET', {},
                UtilsMixin.methods.getHeader(getters.getAuthToken)
            )
            if (Array.isArray(response)) {
                commit('setAdminMembers', response)
                return response;
            }
            const message = Array.isArray(response?.message)
                ? response.message.join(', ')
                : response?.message || 'Unknown error';

            throw new Error(message);

        },

        getInvitions: async ({ getters, commit }) => {
            const url = `${apiServerBaseUrl}/tenants/invitations`;

            const resp = await RequestHandler(url, 'GET', {}, UtilsMixin.methods.getHeader(getters.getAuthToken))
            if (Array.isArray(resp)) {
                commit('setMyInvitions', resp)
                return resp;

            }

            const message = Array.isArray(resp?.message)
                ? resp.message.join(', ')
                : resp?.message || 'Unknown error';

            throw new Error(message);


        },

        attachMemberToARole: async ({ getters, dispatch }, payload) => {

            const url = `${apiServerBaseUrl}/tenants/roles/attach`;

            const resp = await RequestHandler(url,
                'POST',
                payload,
                UtilsMixin.methods.getHeader(getters.getAuthToken)
            )

            if (!resp && Array.isArray(resp.message)) {
                throw new Error(resp?.message?.join(',') || resp?.message);
            } else if ('statusCode' in resp && resp?.statusCode !== 200 && resp?.statusCode !== 201) {
                throw new Error(resp.message)

            }

            dispatch('getPeopleMembers')
            return resp;

        },
        switchToAdmin: async ({ getters }, payload) => {

            const url = `${apiServerBaseUrl}/tenants/access`;

            const resp = await RequestHandler(url,
                'POST',
                payload,
                UtilsMixin.methods.getHeader(getters.getAuthToken),
            )
            if (!resp || Array.isArray(resp.message)) {
                throw new Error(resp?.message?.join(',') || resp?.message);
            } else if ('statusCode' in resp && (resp.statusCode !== 200 || 201)) {
                throw new Error(resp.message)

            }
            return resp;
        },
        getTenantAccessUsers: async ({ getters }) => {
            const url = `${apiServerBaseUrl}/tenants/access/users`;
            const resp = await RequestHandler(
                url,
                'GET',
                {},
                UtilsMixin.methods.getHeader(getters.getAuthToken)
            );

            if (Array.isArray(resp)) {
                return resp;
            }

            const message = Array.isArray(resp?.message)
                ? resp.message.join(', ')
                : resp?.message || 'Unknown error';
            throw new Error(message);
        },

        /// Super admin 

        fetchOnboardingRecordById: async ({ getters }, recordId) => {
            const url = `${apiServerBaseUrl}/customer-onboarding/${encodeURIComponent(recordId)}`;
            const resp = await RequestHandler(url, 'GET', {}, UtilsMixin.methods.getHeader(getters.getAuthToken));
            if (!resp || !resp._id) {
                throw new Error('Onboarding record not found');
            }
            return resp;
        },
        approveOnboardingRequest: async ({ getters }, payload) => {
            const url = `${apiServerBaseUrl}/customer-onboarding/${payload.recordId}/process`;
            const resp = await RequestHandler(url,
                'POST',
                payload,
                UtilsMixin.methods.getHeader(getters.getAuthToken),
            )
            if (!resp || Array.isArray(resp.message)) {
                throw new Error(resp?.message?.join(',') || resp?.message);
            } else if ('statusCode' in resp && (resp.statusCode !== 200 || 201)) {
                throw new Error(resp.message)
            }
            return resp;
        },
        creditRecharge: async ({ getters }, payload) => {
            const url = `${apiServerBaseUrl}/app/${payload.serviceId}/credits`;
            const resp = await RequestHandler(url, 'POST', payload,
                UtilsMixin.methods.getHeader(getters.getAuthToken),
            )
            if (!resp || Array.isArray(resp.message)) {
                throw new Error(resp?.message?.join(',') || resp?.message);
            } else if ('statusCode' in resp && (resp.statusCode !== 200 || 201)) {
                throw new Error(resp.message)
            }
            return resp;
        },
        /// Roles

        getMyRolesAction: async ({ getters, commit }) => {
            const url = `${apiServerBaseUrl}/roles`;

            const resp = await RequestHandler(url,
                'GET',
                {},
                UtilsMixin.methods.getHeader(getters.getAuthToken)
            )
            if (Array.isArray(resp)) {
                commit('setAllRoles', resp)
                return resp;

            }
            const message = Array.isArray(resp?.message)
                ? resp.message.join(', ')
                : resp?.message || 'Unknown error';

            throw new Error(message);


        },

        createARole: async ({ getters, dispatch }, payload) => {

            const url = `${apiServerBaseUrl}/roles`;

            const resp = await RequestHandler(url,
                'POST',
                payload,
                UtilsMixin.methods.getHeader(getters.getAuthToken)
            )

            if (!resp || Array.isArray(resp.message)) {
                throw new Error(resp?.message?.join(',') || resp?.message);
            } else if ('statusCode' in resp && resp.statusCode !== 200 && resp.statusCode !== 201) {
                throw new Error(resp.message)

            }

            dispatch('getMyRolesAction')
            return resp;

        },

        deleteARole: async ({ getters, dispatch }, payload) => {
            const url = `${apiServerBaseUrl}/roles/${payload}`;
            const resp = await RequestHandler(url,
                'DELETE', {},
                UtilsMixin.methods.getHeader(getters.getAuthToken)
            )

            if (!resp && Array.isArray(resp.message)) {
                throw new Error(resp?.message?.join(',') || resp?.message);
            } else if ('statusCode' in resp && resp.statusCode !== 200 && resp.statusCode !== 201) {
                throw new Error(resp.message)
            }

            dispatch('getMyRolesAction')
            return resp;

        },

        updateARole: async ({ getters, dispatch }, payload) => {
            const url = `${apiServerBaseUrl}/roles/${payload._id}`;

            const resp = await RequestHandler(url, 'PATCH', payload, UtilsMixin.methods.getHeader(getters.getAuthToken))
            if (!resp && Array.isArray(resp.message)) {
                throw new Error(resp?.message?.join(',') || resp?.message);
            } else if ('statusCode' in resp && resp?.statusCode !== 200 && resp?.statusCode !== 201) {
                throw new Error(resp.message)

            }
            dispatch('getMyRolesAction')
            return resp;

        },





        /// Security

        login: () => {
            return new Promise((resolve, reject) => {
                const url = `${apiServerBaseUrl}/sa/login`;

                // const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));
                fetch(url, {
                    method: 'POST',
                    // headers,
                    body: JSON.stringify({
                        username: "varsha",
                        password: "Var123@"
                    })
                })
                    .then(response => response.json())
                    .then(json => {

                        if (json.error) {
                            reject(json)
                        }
                        else {
                            resolve(json)
                        }
                    }).catch((e) => {
                        reject(new Error(`${e}`))
                    })
            })
        },

        mfaGenerate: async ({ getters }, payload) => {
            try {
                const { authenticatorType } = payload
                if (!authenticatorType) throw new Error('Authenticator type must be provided')
                const url = `${apiServerBaseUrl}/auth/mfa/setup/generate`;
                const resp = await RequestHandler(url, 'POST', { authenticatorType }, UtilsMixin.methods.getHeader(getters.getAuthToken))
                if (!resp || Array.isArray(resp.message)) {
                    throw new Error(resp?.message?.join(',') || resp?.message);
                } else if ('statusCode' in resp && resp?.statusCode !== 200 && resp?.statusCode !== 201) {
                    throw new Error(resp.message)
                }
                return resp;
            } catch (e) {
                throw new Error(e)
            }
        },

        setupmfaVerify: async ({ getters }, payload) => {
            try {
                const { authenticatorType, twoFactorAuthenticationCode } = payload
                if (!authenticatorType) throw new Error('Authenticator type must be provided')

                if (!twoFactorAuthenticationCode) throw new Error('MFA PIN must be provided')

                const url = `${apiServerBaseUrl}/auth/mfa/setup/verify`;

                const resp = await RequestHandler(url, 'POST', {
                    authenticatorType,
                    twoFactorAuthenticationCode
                },
                    {}
                )

                if (!resp || Array.isArray(resp.message)) {
                    throw new Error(resp.message.join(','));

                }

                return resp;
            } catch (e) {
                throw new Error(e)
            }
        },

        removeMfaAuthenticator: async ({ getters, dispatch }, payload) => {
            try {
                const { authenticatorType, twoFactorAuthenticationCode } = payload
                if (!authenticatorType) throw new Error('Authenticator type must be provided')
                if (!twoFactorAuthenticationCode) throw new Error('MFA PIN must be provided')

                const url = `${apiServerBaseUrl}/auth/mfa`;

                const resp = await RequestHandler(url, 'DELETE', {
                    authenticatorType,
                    twoFactorAuthenticationCode
                },
                    UtilsMixin.methods.getHeader(getters.getAuthToken)
                )

                if (!resp || Array.isArray(resp.message)) {
                    throw new Error(resp?.message?.join(',') || resp?.message);
                } else if ('statusCode' in resp && resp?.statusCode !== 200 && resp?.statusCode !== 201) {
                    throw new Error(resp.message)
                }

                await dispatch('getMyUserDetails')
                return resp;
            } catch (e) {
                throw new Error(e.message || e)
            }
        },

        // eslint-disable-next-line no-empty-pattern
        mfaVerify: async ({ getters }, payload) => {
            try {
                const { authenticatorType, twoFactorAuthenticationCode, sessionId } = payload
                if (!authenticatorType) throw new Error('Authenticator type must be provided')

                if (!twoFactorAuthenticationCode) throw new Error('MFA PIN must be provided')

                // if (!sessionId) throw new Error('Session ID is missing')

                const url = `${apiServerBaseUrl}/auth/mfa/login/verify`;

                const resp = await RequestHandler(url, 'POST', {
                    sessionId,
                    authenticatorType,
                    twoFactorAuthenticationCode
                },
                    UtilsMixin.methods.getHeader(getters.getAuthToken)
                )

                if (!resp || Array.isArray(resp.message)) {
                    throw new Error(resp.message.join(','));

                }

                return resp;
            } catch (e) {
                throw new Error(e)
            }
        },

        getMyUserDetails: async ({ commit }) => {
            const resp = await RequestHandler(`${apiServerBaseUrl}/users/me`, 'POST', {})
            commit('setUserDetails', resp?.message)
            return resp?.message
        },

        emailOtpRequest: async ({ getters }, payload) => {
            try {
                const url = `${apiServerBaseUrl}/auth/email/otp/request`;
                const response = await fetch(url, {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                        'Origin': window.location.origin
                    },
                    body: JSON.stringify(payload)
                });
                const resp = await response.json().catch(() => null);
                if (!resp) {
                    throw new Error('Invalid response from server');
                }

                if (Array.isArray(resp.message)) {
                    throw new Error(resp.message.join(','));
                } else if ('statusCode' in resp && resp.statusCode !== 200 && resp.statusCode !== 201) {
                    throw new Error(resp.message);
                }

                return resp;
            } catch (e) {
                throw new Error(e.message || e);
            }
        },


        emailOtpVerify: async ({ getters }, payload) => {
            try {
                const url = `${apiServerBaseUrl}/auth/email/otp/verify`;
                const response = await fetch(url, {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                        'Origin': window.location.origin
                    },
                    body: JSON.stringify(payload)
                });

                const resp = await response.json().catch(() => null);

                if (!resp) {
                    throw new Error('Invalid response from server');
                }

                if (Array.isArray(resp.message)) {
                    throw new Error(resp.message.join(','));
                } else if ('statusCode' in resp && resp.statusCode !== 200 && resp.statusCode !== 201) {
                    throw new Error(resp.message);
                }

                return resp;
            } catch (e) {
                throw new Error(e.message || e);
            }
        },

        /// 

        saveAnAppOnServer: ({ commit, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                const url = `${apiServerBaseUrl}/app`;

                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));
                fetch(url, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload),
                    credentials: 'include',
                })
                    .then(response => response.json())
                    .then(json => {
                        if (json.statusCode && (json.statusCode != (200 || 201))) {
                            reject(json.message)
                        } else if (json.error) {
                            reject(json)
                        } else {
                            commit('insertAnApp', json);

                            if (json.services[0]?.id != config.SERVICE_TYPES.QUEST) {
                                dispatch('keepAccessTokenReadyForApp', {
                                    serviceId: json.appId,
                                    grant_type: config.GRANT_TYPES_ENUM[json.services[0].id]
                                })
                            }


                            resolve(json)
                        }
                    }).catch((e) => {
                        reject(new Error(`${e}`))
                    })
            })
        },

        updateAnAppOnServer: ({ commit }, payload) => {
            return new Promise((resolve, reject) => {
                const { appId } = payload;
                if (!appId) {
                    reject(new Error(`appId is not specified`));
                    return;
                }
                const url = `${apiServerBaseUrl}/app/${appId}`;
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));
                delete payload.edvId
                delete payload.apiKeyScecret
                // Use RequestHandler instead of fetch
                RequestHandler(url, 'PUT', payload, headers)
                    .then(json => {
                        if (json.error) {
                            reject(json);
                        } else {
                            commit('updateAnApp', json);
                            resolve(json);
                        }
                    })
                    .catch(e => {
                        reject(new Error(`${e}`));
                    });
            });
        },

        deleteAnAppOnServer: ({ dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                const { appId } = payload;
                if (!appId) {
                    reject(new Error(`appId is not specified`));
                    return;
                }
                const url = `${apiServerBaseUrl}/app/${appId}`;

                // Use RequestHandler instead of fetch
                RequestHandler(url, 'DELETE')
                    .then(async json => {
                        if (json.error) {
                            return reject(new Error(json.message.join(' ')));
                        }
                        // Wait for the refreshed list so pages opened next don't still see the deleted app
                        try {
                            await dispatch('fetchAppsListFromServer');
                        } catch (e) {
                            console.error('Error while refreshing apps after delete:', e?.message || e);
                        }
                        resolve(json);
                    })
                    .catch((e) => {
                        return reject(`Error while deleting this service ${appId} ` + e.message);
                    });
            });
        },


        fetchAppsListFromServer: async ({ commit, dispatch }) => {

            // TODO: Get list of orgs 
            const url = `${apiServerBaseUrl}/app?limit=50`;
            // TODO: // use proper authToken
            const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));
            const json = await RequestHandler(url, 'GET', {}, headers)
            if (json) {
                commit('insertAllApps', json);
                json.data.map(x => {
                    if (x.services[0].id == config.SERVICE_TYPES.SSI_API) {
                        return dispatch('keepAccessTokenReadyForApp', {
                            serviceId: x.appId,
                            grant_type: config.GRANT_TYPES_ENUM[x.services[0].id]
                        })
                    }
                    // For CAVACH_API services, we need to set up tokens for both KYC and KYB operations
                    // KYC (Know Your Customer) and KYB (Know Your Business) are separate verification processes
                    if (x.services[0].id == config.SERVICE_TYPES.CAVACH_API) {
                        dispatch('keepAccessTokenReadyForApp', {
                            serviceId: x.appId,
                            grant_type: config.GRANT_TYPES_ENUM[x.services[0].id]
                        })
                        return dispatch('keepAccessTokenReadyForApp', {
                            serviceId: x.appId,
                            grant_type: config.GRANT_TYPES_ENUM["CAVACH_KYB_API"]
                        })

                    }
                })
            } else {
                return null
            }
        },


        fetchMarketPlaceAppsFromServer: async ({ commit }) => {
            const url = `${apiServerBaseUrl}/app/marketplace`;
            const json = await RequestHandler(url, 'GET', {}, {})
            if (json) {
                commit('insertMarketplaceApps', json);
            } else {
                return null
            }
        },


        keepAccessTokenReadyForApp: async ({ commit, getters }, payload) => {
            try {
                const { serviceId, grant_type } = payload
                const url = `${apiServerBaseUrl}/app/access-control/token?serviceId=${serviceId}&grant_type=${grant_type}`;
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));
                const json = await RequestHandler(url, 'GET', {}, headers);
                if (json?.access_token) {
                    const app = getters.getAppByAppId(serviceId)
                    // Handle different access token types based on grant type:
                    // - For CAVACH_KYB_API grant type: store as 'kyb_access_token'
                    // - For all other grant types (SSI_API, CAVACH_API): store as 'access_token'
                    // This allows KYC services to have separate tokens for KYC and KYB operations
                    if (app) {
                        if (grant_type !== config.GRANT_TYPES_ENUM.CAVACH_KYB_API) {
                            app['access_token'] = json.access_token;
                        } else {
                            app['kyb_access_token'] = json.access_token;
                        }

                        commit('insertAnApp', app);
                    }
                    return json;
                } else {
                    throw new Error(`Could not fetch accesstoken for service   ${serviceId}`)
                }


            } catch (e) {
                throw new Error(`Error ${e.message}`);
            }
        },

        fetchServicesList: async ({ commit }) => {
            // TODO: Get list of orgs 
            const url = `${apiServerBaseUrl}/services`;
            // TODO: // use proper authToken
            const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));
            let resp = await RequestHandler(url, 'GET', {}, headers)

            if (resp) {
                resp = resp.filter(x => !(x.id == 'DASHBOARD'))
                commit('insertAllServices', resp);
            } else {
                return null
            }
        },

        // eslint-disable-next-line 
        generateAPISecretKey: ({ commit }, payload) => {
            return new Promise((resolve, reject) => {
                const { appId } = payload;
                if (!appId) {
                    return reject(new Error(`appId is not specified`))
                }
                const url = `${apiServerBaseUrl}/app/${appId}/secret/new`;

                // TODO: // use proper authToken
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));
                fetch(url, {
                    method: 'POST',
                    headers,
                    credentials: 'include',
                })
                    .then(response => response.json())
                    .then(json => {

                        if (json.error) {
                            return reject(json)
                        }
                        resolve(json)
                    }).catch((e) => {
                        return reject(new Error(`while generating new secret key app  ${e}`))
                    })
            })
        },
        fetchAppKybs: ({ commit, getters, dispatch }) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_KYB_API,
                    tokenStorageKey: 'kyb_access_token'
                })
                    .then((token) => {
                        let url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyb/verification/company`;
                        // let url = 'http://localhost:3001/api/v1/e-kyb/verification/company'
                        const headers = UtilsMixin.methods.getKycServiceHeader(token);
                        return fetch(url, {
                            method: 'GET',
                            headers,
                        })
                    }).then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(json.error?.details?.join(' ') || json.error?.join?.(' ') || json.error || 'Unknown error'))
                        }

                        const companiesData = json.data || json;

                        // Transform the data to match component structure
                        const transformedCompanies = Array.isArray(companiesData) ?
                            companiesData.map(company => ({
                                id: company._id || company.id,
                                companyId: company._id || company.id,
                                countryCode: company.countryOfRegistration || company.address?.country || 'IN',
                                companyName: company.name || 'Unknown Company',
                                registrationNumber: company.registrationNumber,
                                representative: company.representative?.name || 'N/A',
                                startDate: company.createdAt ? new Date(company.createdAt).toISOString().split('T')[0] : 'N/A',
                                status: company.status || 'Submitted',
                                // statusReason is the company's status history ({ status, reason, owner, time },
                                // old records: plain reason strings). statusReasons = what's wrong right now.
                                statusReasons: currentStatusReasonCodes(company.statusReason),
                                statusReasonHistory: normalizeStatusReasons(company.statusReason),
                                steps: {
                                    flag: true,
                                    building: true,
                                    document: company.documents && company.documents.length > 0,
                                    user: ['Submitted', 'InProgress', 'Approved'].includes(company.status),
                                    verification: ['Approved', 'Completed'].includes(company.status)
                                },
                                region: company.region || 'Unknown',
                                domain: company.domain || 'N/A',
                                registrationNumberType: company.registrationNumberType,
                                taxIdType: company.taxIdType,
                                taxIdNumber: company.taxIdNumber,
                                address: company.address || {},
                                documents: company.documents || [],
                                createdAt: company.createdAt,
                                updatedAt: company.updatedAt
                            })) : [];

                        // Commit the transformed companies data to store
                        commit('setCompanies', transformedCompanies);
                        resolve(transformedCompanies);
                    }).catch((e) => {
                        return reject(new Error(`Error while fetching KYB companies: ${e.message}`));
                    })
            })
        },
        fetchAppKybById: async ({ getters, dispatch }, payload) => {
            try {
                const { companyId, accessToken } = payload
                const serviceId = payload.serviceId || getters.getSelectedService?.appId
                if (!companyId || !serviceId) {
                    throw new Error('Company and service IDs are required')
                }
                let token = accessToken || getters.getAppByAppId(serviceId)?.kyb_access_token
                if (!token || UtilsMixin.methods.isTokenExpired(token)) {
                    const response = await dispatch('keepAccessTokenReadyForApp', {
                        serviceId,
                        grant_type: config.GRANT_TYPES_ENUM.CAVACH_KYB_API
                    })
                    token = response?.access_token
                }
                if (!token) {
                    throw new Error('Could not prepare the KYB access token')
                }
                const headers = { 'x-kyb-access-token': token }
                const url = `${sanitizeUrl(config.KYC_SERVER_BASE_URL)}/api/v1/e-kyb/verification/company/${companyId}`;
                // const url = `http://localhost:3001/api/v1/e-kyb/verification/company/${companyId}`;
                const response = await fetch(url, {
                    method: 'GET',
                    headers,
                })
                const json = await response.json()
                if (json.error) {
                    throw new Error(json.error?.details?.join(' ') || json.error?.join?.(' ') || json.error || 'Unknown error')
                }
                return json.data
            } catch (e) {
                throw new Error(`Error while fetching KYB company: ${e.message}`)
            }
        },
        fetchAppsUsersSessions: ({ commit, getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }

                let url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/session`;
                // let url = 'http://localhost:3001/api/v1/e-kyc/verification/session'

                const paramsObject = {}

                // page
                if (payload.page) {
                    paramsObject['page'] = payload.page
                }

                if (payload.limit) {
                    paramsObject['limit'] = payload.limit
                }

                if (payload.userId) {
                    paramsObject['userId'] = payload.userId
                }

                if (payload.sessionIds) {
                    paramsObject['sessionIds'] = payload.sessionIds
                }
                if (payload.status) {
                    paramsObject['status'] = payload.status

                }
                if (Object.keys(paramsObject).length > 0) {
                    const params = new URLSearchParams({ ...paramsObject });
                    url = url + '?' + params.toString();
                }

                // // limit
                // url = url + '&limit=' + (payload.limit ? payload.limit : 20)

                // const url = 'http://localhost:3001/api/v1/e-kyc/verification/session'
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(json.error?.details.join(' ') || json.error.join(' ')))
                        }
                        commit('insertSessions', {
                            sessionList: json.data.sessionDetails,
                            totalCount: json.data.totalCount || 0
                        });
                        resolve(json.data.sessionDetails)
                    }).catch((e) => {
                        return reject(`Error while fetching apps ` + e.message);
                    })
            })

        },


        fetchAppsUsers: ({ commit, getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }

                let url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/user`;
                // let url = 'http://localhost:3001/api/v1/user'

                const paramsObject = {}
                if (payload.env) {
                    paramsObject['env'] = payload.env
                }
                // page
                if (payload.page) {
                    paramsObject['page'] = payload.page
                }

                if (payload.limit) {
                    paramsObject['limit'] = payload.limit
                }

                if (payload.userId) {
                    paramsObject['userId'] = payload.userId
                }

                if (payload.sessionIds) {
                    paramsObject['sessionIds'] = payload.sessionIds
                }

                if (payload.status) {
                    paramsObject['status'] = payload.status

                }

                if (Object.keys(paramsObject).length > 0) {
                    const params = new URLSearchParams({ ...paramsObject });
                    url = url + '?' + params.toString();
                }

                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                        }

                        commit('insertUsers', {
                            userList: json.data.users,
                            totalCount: json.data.totalCount || 0
                        });
                        resolve(json.data.users)
                    }).catch((e) => {
                        return reject(`Error while fetching apps ` + e.message);
                    })
            })

        },

        // Onchain config --------------------------------
        fetchAppsOnChainConfigs: ({ commit, getters, dispatch }) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/onchainkyc-config`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/onchainkyc-config`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API, // or correct KYC grant
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                        }
                        commit('insertAppsOnChainConfigs', json.data.reverse());
                        resolve()
                    }).catch((e) => {
                        return reject(`Error while fetching apps ` + e.message);
                    })
            })
        },

        createAppsOnChainConfig: ({ commit, getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/onchainkyc-config`;
                //const url = `http://localhost:3001/api/v1/e-kyc/verification/onchainkyc-config`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API, // or correct KYC grant
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(payload),
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(json.error?.details.join(' ') || json.error.join(' ')))
                        }
                        commit('setOnChainConfig', json.data);
                        resolve(json.data)
                    }).catch((e) => {
                        return reject(`Error while fetching apps ` + e.message);
                    })
            })
        },

        onboardCustomer: ({ commit, getters }, payload) => {
            return new Promise((resolve, reject) => {

                const url = `${studioServer.BASE_URL}api/v1/customer-onboarding`;
                const headers = UtilsMixin.methods.getHeader(getters.getAuthToken);
                const resp = RequestHandler(url, 'POST', payload, headers);

                resp.then(json => {
                    if (json.error) {
                        let errorMessage = 'Unknown error';

                        // Handle different error response formats
                        if (typeof json.error === 'string') {
                            errorMessage = json.error;
                        } else if (json.error.details && Array.isArray(json.error.details)) {
                            errorMessage = json.error.details.join(' ');
                        } else if (Array.isArray(json.error)) {
                            errorMessage = json.error.join(' ');
                        } else if (json.error.message) {
                            errorMessage = json.error.message;
                        } else if (typeof json.error === 'object') {
                            errorMessage = JSON.stringify(json.error);
                        }

                        return reject(new Error(errorMessage));
                    }
                    resolve(json.data);
                }).catch((error) => {
                    return reject(`Error while onboarding customer: ` + error.message);
                });
            })
        },
        // Go-live compliance details: registered address, tax applicability and
        // business documents (base64 data URLs). Compliance reviews them after the
        // app is switched to production.
        submitProductionDetails: ({ getters }, payload) => {
            return new Promise((resolve, reject) => {
                const onboardingID = payload.get('onboardingID');
                const url = `${studioServer.BASE_URL}api/v1/customer-onboarding/${onboardingID}`;
                const headers = UtilsMixin.methods.getHeader(getters.getAuthToken);
                RequestHandler(url, 'PATCH', payload, headers).then(json => {
                    if (json && json.error) {
                        const err = json.error;
                        let errorMessage = 'Unknown error';
                        if (typeof err === 'string') errorMessage = err;
                        else if (Array.isArray(err.details)) errorMessage = err.details.join(' ');
                        else if (Array.isArray(err)) errorMessage = err.join(' ');
                        else if (err.message) errorMessage = err.message;
                        return reject(new Error(errorMessage));
                    }
                    resolve(json && json.data);
                }).catch(reject);
            })
        },
        checkIfAlreadyExistOnBoarding: ({ commit, getters }, payload) => {
            return new Promise((resolve, reject) => {

                const url = `${studioServer.BASE_URL}api/v1/customer-onboarding`;
                const resp = RequestHandler(url, 'GET', {}, {});

                resp.then(json => {
                    if (json.error) {
                        let errorMessage = 'Unknown error';

                        // Handle different error response formats
                        if (typeof json.error === 'string') {
                            errorMessage = json.error;
                        } else if (json.error.details && Array.isArray(json.error.details)) {
                            errorMessage = json.error.details.join(' ');
                        } else if (Array.isArray(json.error)) {
                            errorMessage = json.error.join(' ');
                        } else if (json.error.message) {
                            errorMessage = json.error.message;
                        } else if (typeof json.error === 'object') {
                            errorMessage = JSON.stringify(json.error);
                        }

                        return reject(new Error(errorMessage));
                    }
                    resolve(json);
                }).catch((error) => {
                    return reject(`Error while checking if customer already exists: ` + error.message);
                });
            })
        },
        updateAppsOnChainConfig: ({ commit, getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/onchainkyc-config`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/onchainkyc-config`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API, // or correct KYC grant
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'PATCH',
                        headers,
                        body: JSON.stringify(payload),
                    })
                }).then(response => response.json()).then(json => {
                    if (json.error) {
                        return reject(new Error(json.error?.details.join(' ') || json.error.join(' ')))
                    }
                    // restting
                    commit('setOnChainConfig', {});
                    dispatch('fetchAppsOnChainConfigs')
                    resolve(json.data)
                }).catch((e) => {
                    return reject(`Error while fetching apps ` + e.message);
                })
            })
        },

        deleteAppOnChainConfig: ({ getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/onchainkyc-config/${payload._id}`;
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'DELETE',
                        headers,
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(json.error?.details.join(' ') || json.error.join(' ')))
                        }
                        dispatch('fetchAppsOnChainConfigs')
                        resolve(json)
                    }).catch((e) => {
                        return reject(`Error while fetching apps ` + e.message);
                    })
            })
        },



        // Widget Config --------------------------------
        fetchAppsWidgetConfigs: ({ commit, getters, dispatch }, payload = {}) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const page = payload.page || 1
                const limit = payload.limit || 6
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/widget-config/all?page=${page}&limit=${limit}`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/widget-config/all?page=${page}&limit=${limit}`
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    return fetch(url, {
                        method: 'GET',
                        headers: UtilsMixin.methods.getKycServiceHeader(token)
                    })
                }).then(response => response.json()).then(json => {
                    if (json.error) {
                        return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                    }
                    commit('setWidgetConfigs', json.data.widgetConfigs)
                    commit('setTotalWidgetConfigCount', json.data.totalCount)
                    resolve(json.data.widgetConfigs)
                }).catch(e => reject(`Error while fetching widget configurations ${e.message}`))
            })
        },

        createAppsWidgetConfig: ({ commit, getters, dispatch }) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/widget-config`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/widget-config`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    const data = getters.getWidgetnConfig;
                    return fetch(url, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(data),
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                        }
                        commit('setWidgetConfig', json.data);
                        resolve(json.data)
                    }).catch((e) => {
                        return reject(new Error(`Error while creating widget configuration: ${e.message}`));
                    })
            })
        },

        fetchAppsWidgetConfig: ({ commit, getters, dispatch }, widgetConfigId = null) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = widgetConfigId
                    ? `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/widget-config/${encodeURIComponent(widgetConfigId)}`
                    : `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/widget-config/`;
                // const url = widgetConfigId
                //     ? `http://localhost:3001/api/v1/e-kyc/verification/widget-config/${encodeURIComponent(widgetConfigId)}`
                //     : `http://localhost:3001/api/v1/e-kyc/verification/widget-config/`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json) {
                            if (json.error) {
                                return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                            } else {
                                commit('setWidgetConfig', json.data);
                                return resolve()
                            }
                        } else {
                            return resolve()
                        }

                    }).catch((e) => {
                        return reject(`Error while fetching widget configuration ` + e.message);
                    })
            })
        },

        updateAppsWidgetConfig: ({ commit, getters, dispatch }) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const data = getters.getWidgetnConfig;
                if (!data._id) {
                    return reject(new Error('Widget configuration id is required'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/widget-config/${encodeURIComponent(data._id)}`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/widget-config/${encodeURIComponent(data._id)}`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    const data = getters.getWidgetnConfig;
                    return fetch(url, {
                        method: 'PATCH',
                        headers,
                        body: JSON.stringify(data),
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                        }
                        // restting
                        commit('setWidgetConfig', json.data);
                        resolve(json)
                    }).catch((e) => {
                        return reject(`Error while fetching apps ` + e.message);
                    })
            })
        },

        updateAllAppsWidgetConfigs: ({ getters, dispatch }, data) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/widget-config/all`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/widget-config/all`
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'PATCH',
                        headers,
                        body: JSON.stringify(data),
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                        }
                        resolve(json)
                    }).catch((e) => {
                        return reject(`Error while updating widget configurations ` + e.message);
                    })
            })
        },

        deleteAppsWidgetConfig: ({ commit, getters, dispatch }, widgetConfigId) => {
            return new Promise((resolve, reject) => {
                if (!widgetConfigId) {
                    return reject(new Error('Widget configuration id is required'))
                }
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/widget-config/${encodeURIComponent(widgetConfigId)}`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/widget-config/${encodeURIComponent(widgetConfigId)}`
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then(token => fetch(url, {
                    method: 'DELETE',
                    headers: UtilsMixin.methods.getKycServiceHeader(token)
                })).then(response => response.json()).then(json => {
                    if (json.error) {
                        return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                    }
                    commit('setWidgetConfigs', getters.getWidgetConfigs.filter(config => config._id !== widgetConfigId))
                    resolve(json.data)
                }).catch(e => reject(`Error while deleting widget configuration ${e.message}`))
            })
        },


        // Analytics
        fetchAnalyticsOverview: ({ commit, getters, dispatch }, payload = {}) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                let url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/analytics/overview`;
                // let url = `http://localhost:3001/api/v1/e-kyc/analytics/overview`;
                // append env query param if provided
                if (payload.env) {
                    url += `?env=${encodeURIComponent(payload.env)}`;
                }
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    // resolve({
                    //     "success": true,
                    //     "message": "success",
                    //     "data": {
                    //         "totalVerifications": 348,
                    //         "completionRate": 75.01,
                    //         "successRate": 70,
                    //         "dropOffRate": 24.09
                    //     }
                    // })
                    .then(response => response.json()).then(json => {
                        if (json) {
                            if (json.error) {
                                return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                            } else {
                                return resolve(json)
                            }
                        } else {
                            return reject(`No join body`);
                        }

                    }).catch((e) => {
                        return reject(`Error while fetching widget configuration ` + e.message);
                    })
            })
        },


        fetchAnalyticsDemographicStats: ({ commit, getters, dispatch }, payload = {}) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                let url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/analytics/demographic-stats`;
                if (payload.env) {
                    url += `?env=${encodeURIComponent(payload.env)}`;
                }
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    // resolve({
                    //     "success": true,
                    //     "message": "success",
                    //     "data": {
                    //         "continents": {
                    //             "Asia": 23,
                    //             "North America": 10,
                    //             "Europe": 5
                    //         },
                    //         "countries": {
                    //             "IN": 5,
                    //             "US": 62,
                    //             "NL": 28,
                    //             "GB": 22,
                    //             "DE": 18,
                    //             "CA": 20,
                    //             "AU": 12,
                    //             "SG": 45,
                    //             "AE": 15,
                    //             "BR": 9,
                    //             "ZA": 21,
                    //             "DK": 12,
                    //         }
                    //     }
                    // })
                    .then(response => response.json()).then(json => {
                        if (json) {
                            if (json.error) {
                                return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                            } else {
                                return resolve(json)
                            }
                        } else {
                            return reject(`No join body`);
                        }

                    }).catch((e) => {
                        return reject(`Error while fetching widget configuration ` + e.message);
                    })
            })
        },


        fetchAnalyticsDeviceStats: ({ commit, getters, dispatch }, payload = {}) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                let url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/analytics/device-stats`;
                if (payload.env) {
                    url += `?env=${encodeURIComponent(payload.env)}`;
                }
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    // resolve({
                    //     "success": true,
                    //     "message": "success",
                    //     "data": [
                    //         {
                    //             "deviceType": "Desktop",
                    //             "percentage": 20
                    //         },
                    //         {
                    //             "deviceType": "Mobile",
                    //             "percentage": 5
                    //         }
                    //     ]
                    // })
                    .then(response => response.json()).then(json => {
                        if (json) {
                            if (json.error) {
                                return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                            } else {
                                return resolve(json)
                            }
                        } else {
                            return reject(`No join body`);
                        }

                    }).catch((e) => {
                        return reject(`Error while fetching widget configuration ` + e.message);
                    })
            })
        },

        // .... 

        createAppsKybWidgetConfig: ({ commit, getters, dispatch }) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyb/verification/widget-config`;
                // const url = `http://localhost:3001/api/v1/e-kyb/verification/widget-config`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    const data = getters.getKybWidgetConfig;
                    data['issuerVerificationMethodId'] = getters.getKybWidgetConfig.issuerDID + '#key-1';
                    return fetch(url, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(data),
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(json.error?.details.join(' ') || json.error.join(' ')))
                        }
                        commit('setKybWidgetConfig', json.data);
                        resolve(json.data)
                    }).catch((e) => {
                        return reject(`Error while creating KYB widget config ` + e.message);
                    })
            })
        },

        fetchAppsKybWidgetConfig: ({ commit, getters, dispatch }) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyb/verification/widget-config`;
                // const url = `http://localhost:3001/api/v1/e-kyb/verification/widget-config`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json) {
                            if (json.error) {
                                return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                            } else {
                                commit('setKybWidgetConfig', json.data);
                                return resolve()
                            }
                        } else {
                            return resolve()
                        }
                    }).catch((e) => {
                        return reject(`Error while fetching KYB widget configuration ` + e.message);
                    })
            })
        },

        updateAppsKybWidgetConfig: ({ commit, getters, dispatch }) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyb/verification/widget-config`;
                // const url = `http://localhost:3001/api/v1/e-kyb/verification/widget-config`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    const data = getters.getKybWidgetConfig;
                    data['issuerVerificationMethodId'] = getters.getKybWidgetConfig.issuerDID + '#key-1';
                    return fetch(url, {
                        method: 'PATCH',
                        headers,
                        body: JSON.stringify(data),
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(json.error?.details.join(' ') || json.error.join(' ')))
                        }
                        commit('setKybWidgetConfig', json.data);
                        resolve(json)
                    }).catch((e) => {
                        return reject(`Error while updating KYB widget config ` + e.message);
                    })
            })
        },


        // webhook config
        createAppWebhookConfig: ({ commit, getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/webhook-config`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/webhook-config`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);

                    return fetch(url, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(payload)
                    })
                })
                    .then(response => response.json())
                    .then(json => {
                        if (json.error) {
                            return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                        }
                        commit('setWebhookConfig', json.data);
                        resolve(json.data)
                    }).catch((e) => {
                        return reject(`Error while fetching apps ` + e.message);
                    })
            })
        },

        createMasterWallet: ({ getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/wallet`;
                // const url = `http://localhost:3001/api/v1/wallet`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(payload)
                    })
                })
                    .then(response => response.json())
                    .then(json => {
                        if (json.error) {
                            return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                        }
                        // commit('setWebhookConfig', json.data);
                        resolve(json.data)
                    }).catch((e) => {
                        return reject(`Error while fetching apps ` + e.message);
                    })
            })
        },

        fetchAppWebhookConfig: ({ commit, getters, dispatch }) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/webhook-config`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/webhook-config/`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json) {
                            if (json.error) {
                                return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                            } else {
                                commit('setWebhookConfig', json.data);
                                return resolve()
                            }
                        } else {
                            return resolve()
                        }

                    }).catch((e) => {
                        return reject(`Error while fetching widget configuration ` + e.message);
                    })
            })
        },

        updateAppWebhookConfig: ({ commit, getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/webhook-config/${payload._id}`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/webhook-config/${payload._id}`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'PATCH',
                        headers,
                        body: JSON.stringify(payload),
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                        }
                        // restting
                        commit('setWebhookConfig', json.data);
                        resolve(json)
                    }).catch((e) => {
                        return reject(`Error while fetching apps ` + e.message);
                    })
            })
        },


        deleteAppWebhookConfig: ({ commit, getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/webhook-config/${payload._id}`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/webhook-config/${payload._id}`
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'DELETE',
                        headers,
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(JWTExpiredErrorMessageHandling(json)))
                        }
                        // restting
                        commit('setWebhookConfig', {});
                        resolve(json)
                    }).catch((e) => {
                        return reject(`Error while fetching apps ` + e.message);
                    })
            })
        },

        // KYC webpage config - DUMMY IMPLEMENTATION (Backend calls commented out)
        createKYCWebpageConfig: ({ commit, getters }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.appId) {
                    return reject(new Error('App ID is not available, service is not selected'));
                }

                const url = `${apiServerBaseUrl}/app/verifier?appId=${getters.getSelectedService.appId}`;
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));

                // Use RequestHandler instead of fetch
                RequestHandler(url, 'POST', payload, headers)
                    .then(json => {
                        if (json.error) {
                            return reject(new Error(json.message));
                        }
                        commit('setKYCWebpageConfig', json);
                        resolve(json);
                    })
                    .catch((e) => {
                        return reject(`Error while creating KYC webpage configuration: ` + e.message);
                    });
            });
        },

        fetchKYCWebpageConfig: ({ commit, getters }) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.appId) {
                    return reject(new Error('App ID is not available, service is not selected'));
                }
                const url = `${apiServerBaseUrl}/app/${getters.getSelectedService.appId}/verifier?pageType=kyc`;
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));

                RequestHandler(url, 'GET', {}, headers)
                    .then(json => {
                        if (json) {
                            if (json.error) {
                                return reject(new Error(json.message));
                            } else {
                                if (json.expiryType === 'custom' && json.expiryDate) {
                                    json.customExpiryDate = json.expiryDate.split('T')[0];
                                }
                                commit('setKYCWebpageConfig', json);
                                return resolve();
                            }
                        } else {
                            return resolve();
                        }
                    })
                    .catch((e) => {
                        return reject(`Error while fetching KYC webpage configuration: ` + e.message);
                    });
            });
        },

        updateKYCWebpageConfig: ({ commit, getters }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.appId) {
                    return reject(new Error('App ID is not available, service is not selected'));
                }
                const url = `${apiServerBaseUrl}/app/verifier/${payload._id}?appId=${getters.getSelectedService.appId}`;
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));

                RequestHandler(url, 'PATCH', payload, headers)
                    .then(json => {
                        if (json.error) {
                            return reject(new Error(json.message));
                        }
                        commit('setKYCWebpageConfig', json);
                        resolve(json);
                    })
                    .catch((e) => {
                        return reject(`Error while updating KYC webpage configuration: ` + e.message);
                    });
            });
        },

        deleteKYCWebpageConfig: ({ commit, getters }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.appId) {
                    return reject(new Error('App ID is not available, service is not selected'));
                }
                const url = `${apiServerBaseUrl}/app/verifier/${payload._id}?appId=${getters.getSelectedService.appId}`;
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));

                RequestHandler(url, 'DELETE', {}, headers)
                    .then(json => {
                        if (json.error) {
                            return reject(new Error(json.message));
                        }
                        commit('setKYCWebpageConfig', {});
                        resolve({ success: true });
                    })
                    .catch((e) => {
                        return reject(`Error while deleting KYC webpage configuration: ` + e.message);
                    });
            });
        },


        fetchSessionsDetailsById2: ({ commit, getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                const { sessionId } = payload
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/session/${sessionId}`;
                // const url = `http://localhost:3001/api/v1/e-kyc/verification/session/${sessionId}`;
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    .then(async response => {
                        const json = await response.json()
                        if (!response.ok) {
                            const details = json.error?.details
                            const message = Array.isArray(details)
                                ? details.join(' ')
                                : json.error?.message || json.error || json.message || 'Unable to fetch session details'
                            throw new Error(message)
                        }
                        return json
                    }).then(json => {
                        if (json.error) {
                            const details = json.error?.details
                            const message = Array.isArray(details)
                                ? details.join(' ')
                                : json.error?.message || json.error || json.message || 'Unable to fetch session details'
                            return reject(new Error(message))
                        }

                        if (json.data && Object.keys(json.data)?.length > 0) {
                            return resolve(json.data)
                        } else {
                            return reject(new Error('Invalid session Id or details not found'))
                        }

                    }).catch((e) => {
                        reject(new Error(`Error while fetching apps ` + e.message));
                    })
            })
        },
        createKYBWebpageConfig: ({ commit, getters }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.appId) {
                    return reject(new Error('App ID is not available, service is not selected'));
                }
                const url = `${apiServerBaseUrl}/app/verifier?appId=${getters.getSelectedService.appId}`;
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));

                RequestHandler(url, 'POST', payload, headers)
                    .then(json => {
                        if (json.error) {
                            return reject(new Error(json.message));
                        }
                        commit('setKYBWebpageConfig', json);
                        resolve(json);
                    })
                    .catch((e) => {
                        return reject(`Error while creating KYB webpage configuration: ` + e.message);
                    });
            });
        },

        fetchKYBWebpageConfig: ({ commit, getters }) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.appId) {
                    return reject(new Error('App ID is not available, service is not selected'));
                }
                const url = `${apiServerBaseUrl}/app/${getters.getSelectedService.appId}/verifier?pageType=kyb`;
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));

                RequestHandler(url, 'GET', {}, headers)
                    .then(json => {
                        if (json) {
                            if (json.error) {
                                return reject(new Error(json.message));
                            } else {
                                if (json.expiryType === 'custom' && json.expiryDate) {
                                    json.customExpiryDate = json.expiryDate.split('T')[0];
                                }
                                commit('setKYBWebpageConfig', json);
                                return resolve();
                            }
                        } else {
                            return resolve();
                        }
                    })
                    .catch((e) => {
                        return reject(`Error while fetching KYB webpage configuration: ` + e.message);
                    });
            });
        },

        updateKYBWebpageConfig: ({ commit, getters }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.appId) {
                    return reject(new Error('App ID is not available, service is not selected'));
                }
                const url = `${apiServerBaseUrl}/app/verifier/${payload._id}?appId=${getters.getSelectedService.appId}`;
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));

                RequestHandler(url, 'PATCH', payload, headers)
                    .then(json => {
                        if (json.error) {
                            return reject(new Error(json.message));
                        }
                        commit('setKYBWebpageConfig', json);
                        resolve(json);
                    })
                    .catch((e) => {
                        return reject(`Error while updating KYB webpage configuration: ` + e.message);
                    });
            });
        },

        deleteKYBWebpageConfig: ({ commit, getters }, payload) => {
            return new Promise((resolve, reject) => {
                if (!getters.getSelectedService || !getters.getSelectedService.appId) {
                    return reject(new Error('App ID is not available, service is not selected'));
                }
                const url = `${apiServerBaseUrl}/app/verifier/${payload._id}?appId=${getters.getSelectedService.appId}`;
                const headers = UtilsMixin.methods.getHeader(localStorage.getItem('authToken'));

                RequestHandler(url, 'DELETE', {}, headers)
                    .then(json => {
                        if (json.error) {
                            return reject(new Error(json.message));
                        }
                        commit('setKYBWebpageConfig', {});
                        resolve({ success: true });
                    })
                    .catch((e) => {
                        return reject(`Error while deleting KYB webpage configuration: ` + e.message);
                    });
            });
        },
        fetchSessionsDetailsById: ({ getters, dispatch }, payload) => {
            return new Promise((resolve, reject) => {
                const { sessionId, env, businessId } = payload
                let envVal = env
                if (env === '' || env === null || env === undefined) {
                    envVal = 'prod'
                }
                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }
                let url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/user/${sessionId}?env=${encodeURIComponent(envVal)}`;
                // let url = `http://localhost:3001/api/v1/user/${sessionId}?env=${encodeURIComponent(envVal)}`;
                if (businessId !== '' && businessId !== null && businessId !== undefined) {
                    url += `&businessId=${encodeURIComponent(businessId)}`
                }
                const authToken = getters.getSelectedService.access_token
                if (!authToken) {
                    return reject(new Error('authToken is invalid, service is not selected'))
                }
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                    tokenStorageKey: "access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);
                    return fetch(url, {
                        method: 'GET',
                        headers
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (json.error) {
                            return reject(new Error(json.error?.details.join(' ') || json.error.join(' ')))
                        }
                        if (json.data && Object.keys(json.data)?.length > 0) {
                            // commit('updateSessionDetails', json.data);
                            return resolve(json.data)
                        } else {
                            return reject(new Error('Invalid user Id or details not found'))
                        }

                    }).catch((e) => {
                        reject(new Error(`Error while fetching userId ` + e.message));
                    })
            })
        },
        submitManualReviewDecision: async ({ getters, dispatch }, payload) => {
            const { sessionId, action, reasonCode, comments } = payload
            if (!sessionId) {
                throw new Error('Session Id is required')
            }
            if (!action) {
                throw new Error('Decision action is required')
            }
            if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                throw new Error('Tenant url is null or empty, service is not selected')
            }
            if (!getters.getSelectedService.access_token) {
                throw new Error('authToken is invalid, service is not selected')
            }

            const token = await dispatch('getValidToken', {
                serviceId: getters.getSelectedService.appId,
                grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                tokenStorageKey: "access_token"
            });
            const headers = UtilsMixin.methods.getKycServiceHeader(token);
            const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyc/verification/sessions/${encodeURIComponent(sessionId)}/decision`;
            const resp = await fetch(url, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    action,
                    reasonCode,
                    comments
                })
            })
            const json = await resp.json()
            if (!resp.ok || json.error) {
                const errorDetails = json.error?.details;
                const message = Array.isArray(errorDetails)
                    ? errorDetails.join(' ')
                    : json.error?.message || json.error || json.message || 'Error while submitting manual review decision'
                throw new Error(message)
            }

            return json.data || json
        },
        async fetchUsageForASSIService({ getters, dispatch }, payload) {
            const { startDate, endDate } = payload
            if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                throw new Error('Tenant url is null or empty, service is not selected')
            }
            const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/usage?serviceId=${getters.getSelectedService.appId}&startDate=${startDate}&endDate=${endDate}`;
            // const url = `http://localhost:3008/api/v1/usage?serviceId=${getters.getSelectedService.appId}&startDate=${startDate}&endDate=${endDate}`;
            const authToken = getters.getSelectedService.access_token
            const token = await dispatch('getValidToken', {
                serviceId: getters.getSelectedService.appId,
                grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                tokenStorageKey: "access_token"
            });
            const headers = UtilsMixin.methods.getHeader(token);
            const resp = await fetch(url, {
                method: 'GET',
                headers
            })
            const json = await resp.json()
            if (json?.data) {
                return json?.data
            } else {
                return json
            }
        },


        // GET a KYC service usage endpoint (e.g. 'usage/transactions') for the selected app,
        // with the same token as the usage page. Used by utils/apiTransactions.js.
        async fetchKycUsageEndpoint({ getters, dispatch }, { path, query = {} }) {
            if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                throw new Error('Tenant url is null or empty, service is not selected')
            }
            const params = new URLSearchParams({ serviceId: getters.getSelectedService.appId })
            Object.entries(query).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') params.set(key, value)
            })
            const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/${path}?${params.toString()}`
            const token = await dispatch('getValidToken', {
                serviceId: getters.getSelectedService.appId,
                grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                tokenStorageKey: "access_token"
            })
            const resp = await fetch(url, { method: 'GET', headers: UtilsMixin.methods.getKycServiceHeader(token) })
            // A proxy or gateway error can come back as HTML rather than the usual JSON envelope
            const json = await resp.json().catch(() => null)
            if (!json) {
                throw new Error(`Request failed with status ${resp.status}`)
            }
            if (json.error) {
                throw new Error(JWTExpiredErrorMessageHandling(json))
            }
            return json?.data ?? json
        },
        async fetchUsageForAService({ getters, dispatch }, payload) {
            const { startDate, endDate, env } = payload
            let envVal = env
            if (env === '' || env === null || env === undefined) {
                envVal = 'prod'
            }
            if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                throw new Error('Tenant url is null or empty, service is not selected')
            }
            const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/usage?serviceId=${getters.getSelectedService.appId}&startDate=${startDate}&endDate=${endDate}&env=${envVal}`;
            // const url = `http://localhost:3001/api/v1/usage?serviceId=${getters.getSelectedService.appId}&startDate=${startDate}&endDate=${endDate}`;            
            const authToken = getters.getSelectedService.access_token
            const token = await dispatch('getValidToken', {
                serviceId: getters.getSelectedService.appId,
                grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                tokenStorageKey: "access_token"
            });
            const headers = UtilsMixin.methods.getKycServiceHeader(token);
            const resp = await fetch(url, {
                method: 'GET',
                headers
            })
            const json = await resp.json()
            if (json.error) {
                throw new Error(JWTExpiredErrorMessageHandling(json))
            }
            if (json?.data) {
                return json?.data
            } else {
                return json
            }
        },
        async fetchUsageDetailsForASSIService({ getters, commit, dispatch }, payload) {
            const { startDate, endDate } = payload
            if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                throw new Error('Tenant url is null or empty, service is not selected')
            }
            const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/usage/detail?serviceId=${getters.getSelectedService.appId}&startDate=${startDate}&endDate=${endDate}`;
            // const url = `http://localhost:3008/api/v1/usage/detail?serviceId=${getters.getSelectedService.appId}&startDate=${startDate}&endDate=${endDate}`;
            const authToken = getters.getSelectedService.access_token
            const token = await dispatch('getValidToken', {
                serviceId: getters.getSelectedService.appId,
                grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                tokenStorageKey: "access_token"
            });
            const headers = UtilsMixin.methods.getHeader(token);
            const resp = await fetch(url, {
                method: 'GET',
                headers
            })
            const json = await resp.json()
            if (json.error) {
                throw new Error(JWTExpiredErrorMessageHandling(json))
            }
            if (json?.data) {
                commit('setUsageDetails', json?.data)
                return json?.data
            } else {
                commit('setUsageDetails', json)
                return json
            }
        },

        async downloadKybUploadedFile({ getters, dispatch }, payload) {
            const { fileId } = payload
            const serviceId = payload.serviceId || getters.getSelectedService?.appId
              if ( !serviceId) {
                    throw new Error('Service ID is required');
                }
            const url = `${sanitizeUrl(config.KYC_SERVER_BASE_URL)}/api/v1/document/download/${fileId}`;
            const token = await dispatch('getValidToken', {
                serviceId,
                grant_type: config.GRANT_TYPES_ENUM.CAVACH_KYB_API,
                tokenStorageKey: 'kyb_access_token'
            });
            const headers = UtilsMixin.methods.getKycServiceHeader(token);



            const resp = await fetch(url, {
                method: 'GET',
                headers
            })

            if (!resp.ok) {
                const errorText = await resp.text();
                console.error('Download error response:', errorText);
                throw new Error(`Download failed: ${resp.status} ${resp.statusText} - ${errorText}`);
            }


            const blob = await resp.blob();


            return blob;

        },
        async fetchUsageDetailsForAService({ getters, commit, dispatch }, payload) {
            const { startDate, endDate, env } = payload
            let envVal = env
            if (env === '' || env === null || env === undefined) {
                envVal = 'prod'
            }
            if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                throw new Error('Tenant url is null or empty, service is not selected')
            }
            const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/usage/detail?serviceId=${getters.getSelectedService.appId}&startDate=${startDate}&endDate=${endDate}&env=${envVal}`;
            // const url = `http://localhost:3001/api/v1/usage/detail?serviceId=${getters.getSelectedService.appId}&startDate=${startDate}&endDate=${endDate}&env=${envVal}`;
            const authToken = getters.getSelectedService.access_token
            const token = await dispatch('getValidToken', {
                serviceId: getters.getSelectedService.appId,
                grant_type: config.GRANT_TYPES_ENUM.CAVACH_API,
                tokenStorageKey: "access_token"
            });
            const headers = UtilsMixin.methods.getKycServiceHeader(token);
            const resp = await fetch(url, {
                method: 'GET',
                headers
            })
            const json = await resp.json()
            if (json.error) {
                throw new Error(JWTExpiredErrorMessageHandling(json))
            }
            if (json?.data) {
                commit('setUsageDetails', json?.data)
                return json?.data
            } else {
                commit('setUsageDetails', json)
                return json
            }
        },
        async fetchCompanyExecutives({ getters, commit, dispatch }, payload) {
            const { companyId } = payload
            if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                throw new Error('Tenant url is null or empty, service is not selected')
            }
            if (!companyId) {
                throw new Error('Company Id is null or empty')
            }
            const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyb/verification/company/${companyId}/company-executives`;
            // const url = `http://localhost:3001/api/v1/e-kyb/verification/company/${companyId}/company-executives`;
            const authToken = getters.getSelectedService.kyb_access_token
            if (!authToken) {
                throw (new Error('authToken is invalid, service is not selected'))
            }
            const token = await dispatch('getValidToken', {
                serviceId: getters.getSelectedService.appId,
                grant_type: config.GRANT_TYPES_ENUM.CAVACH_KYB_API,
                tokenStorageKey: 'kyb_access_token'
            });
            const headers = UtilsMixin.methods.getKycServiceHeader(token);
            const resp = await fetch(url, {
                method: 'GET',
                headers
            })
            const json = await resp.json()
            if (json.error) {
                throw new Error(JWTExpiredErrorMessageHandling(json))
            }
            if (json?.data) {
                commit('setCompanyExecutives', json?.data)
                return json?.data
            } else {
                commit('setCompanyExecutives', [])
                return []
            }

        },
        async approveOrRejectVerification({ getters, dispatch }, payload) {
            return new Promise((resolve, reject) => {
                const { companyId, reason, status } = payload;

                if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                    return reject(new Error('Tenant url is null or empty, service is not selected'))
                }

                if (!companyId) {
                    return reject(new Error('Company ID is required'))
                }

                if (!['Approved', 'Rejected'].includes(status)) {
                    return reject(new Error('Invalid status'))
                }

                // Status has its own route, gated by UPDATE_COMPANY_STATUS. PATCH :id is
                // for company details only and will stop accepting status.
                let url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/e-kyb/verification/company/${companyId}/status`;
                // let url = `http://localhost:3001/api/v1/e-kyb/verification/company/${companyId}/status`;
                dispatch('getValidToken', {
                    serviceId: getters.getSelectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.CAVACH_KYB_API,
                    tokenStorageKey: "kyb_access_token"
                }).then((token) => {
                    const headers = UtilsMixin.methods.getKycServiceHeader(token);

                    const requestBody = {
                        status,
                        ...(status === 'Rejected' && reason?.trim() && {
                            rejectReason: reason.trim()
                        })
                    };

                    return fetch(url, {
                        method: 'PATCH',
                        headers: {
                            ...headers,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(requestBody),
                        // Sends the dashboard cookie so a super admin's decision is
                        // recorded under them (otherwise under the app owner).
                        credentials: 'include'
                    })
                })
                    .then(response => response.json()).then(json => {
                        if (!json.success) {
                            const details = json.error?.details;
                            const msg = (Array.isArray(details) && details.length)
                                ? details.join(' ')
                                : (json.message || 'Unknown error');
                            return reject(new Error(msg));
                        }

                        // Refresh the companies list after approval/rejection
                        dispatch('fetchAppKybs').then(() => {
                            resolve(json);
                        }).catch((error) => {
                            resolve(json); // Still resolve the main action
                        });
                    }).catch((e) => {
                        return reject(new Error(`Error while company verification: ${e.message}`));
                    })
            })

        },
        async checkComplianceStatus({ getters, commit, dispatch }, payload) {
            const { companyId } = payload
            if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                throw new Error('Tenant url is null or empty, service is not selected')
            }
            if (!companyId) {
                throw new Error('Company Id is null or empty')
            }
            const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/compliance?entityId=${companyId}`;
            const authToken = getters.getSelectedService.kyb_access_token
            if (!authToken) {
                throw (new Error('authToken is invalid, service is not selected'))
            }
            const token = await dispatch('getValidToken', {
                serviceId: getters.getSelectedService.appId,
                grant_type: config.GRANT_TYPES_ENUM.CAVACH_KYB_API,
                tokenStorageKey: 'kyb_access_token'
            });
            const headers =
                UtilsMixin.methods.getKycServiceHeader(token)

            const resp = await fetch(url, {
                method: 'GET',
                headers
            })
            const json = await resp.json()
            if (json.error) {
                throw new Error(JWTExpiredErrorMessageHandling(json))
            }
            if (json?.data) {
                commit('setComplianceData', json?.data)
                return json?.data
            } else {
                commit('setComplianceData', null)
                return json
            }

        },
        // - KYC Credit
        async fetchKYCCredits({ getters, commit }) {
            const appId = getters.getSelectedService?.appId;
            if (!appId) {
                throw new Error('App Id is null or empty, service is not selected');
            }

            const url = `${apiServerBaseUrl}/app/${appId}/credits`;
            const resp = await RequestHandler(
                url,
                'GET',
                {},
                UtilsMixin.methods.getHeader(getters.getAuthToken)
            );
            const credits = Array.isArray(resp) ? resp : (Array.isArray(resp?.data) ? resp.data : []);

            commit('setKYCCredits', credits);
            return credits;
        },
        async submitComplianceDetail({ getters, dispatch }, payload) {
            const { companyId, type, status, reasonDetail, reason, accessToken, serviceId } = payload;
            if (!companyId) {
                throw new Error('Company Id is null or empty')
            }
            const url = `${sanitizeUrl(config.KYC_SERVER_BASE_URL)}/api/v1/compliance?type=${type}`;
            // const url = `http://localhost:3001/api/v1/compliance?type=${type}`;

            const token = await dispatch('getValidToken', {
                token: accessToken,
                serviceId,
                grant_type: config.GRANT_TYPES_ENUM.CAVACH_KYB_API,
                tokenStorageKey: 'kyb_access_token'
            });
            const headers = UtilsMixin.methods.getKycServiceHeader(token);
            const body = {
                companyId,
                status
            };
            if (reason) body.reason = reason;
            if (reason && !reasonDetail) {
                throw new Error('Reason detail is required when reason is provided')
            }
            if (reasonDetail) body.reasonDetail = reasonDetail;
            const resp = await fetch(url, {
                method: 'POST',
                headers,
                body: JSON.stringify(body),
                credentials: 'include'
            });
            const json = await resp.json();
            if (json.error) {
                throw new Error(JWTExpiredErrorMessageHandling(json));
            }
            return json;
        },
        async finalizeCompanyReview({ getters, dispatch }, payload) {
            const { companyId, status, accessToken, serviceId } = payload;
            if (!companyId) {
                throw new Error('Company Id is null or empty')
            }
            const url = `${sanitizeUrl(config.KYC_SERVER_BASE_URL)}/api/v1/e-kyb/verification/company/${companyId}/status`;
            // const url = `http://localhost:3001/api/v1/e-kyb/verification/company/${companyId}/status`;
            const token = await dispatch('getValidToken', {
                token: accessToken,
                serviceId,
                grant_type: config.GRANT_TYPES_ENUM.CAVACH_KYB_API,
                tokenStorageKey: 'kyb_access_token'
            });
            const headers = UtilsMixin.methods.getKycServiceHeader(token);
            const body = {
                status
            };
            const resp = await fetch(url, {
                method: 'PATCH',
                headers,
                body: JSON.stringify(body),
                credentials: 'include'
            });
            const json = await resp.json();
            if (json.error) {
                throw new Error(JWTExpiredErrorMessageHandling(json));
            }
            return json;
        },
        // - KYC Credit

        async activateCredit({ getters, dispatch }, payload) {
            const appId = getters.getSelectedService?.appId;
            const { creditId } = payload;
            if (!appId) {
                throw new Error('App Id is null or empty, service is not selected');
            }
            if (!creditId) {
                throw new Error('Credit Id is null or empty');
            }

            const url = `${apiServerBaseUrl}/app/${appId}/credits/${creditId}/activate`;
            const resp = await RequestHandler(
                url,
                'POST',
                {},
                UtilsMixin.methods.getHeader(getters.getAuthToken)
            );
            await dispatch('fetchKYCCredits');
            return resp;
        },


        // --- SSI
        async fetchDIDsForAService({ state, commit, getters, dispatch }, payload = {}) {
            const selected = getters.getSelectedService;
            const tenantUrl = payload.tenantUrl || selected?.tenantUrl;
            const accessToken = payload.accessToken || selected?.access_token;
            const serviceId = payload.serviceId || selected?.appId;
            if (!tenantUrl || !accessToken) throw new Error('Tenant url is null or empty, service is not selected');
            const page = Math.max(1, Number(payload.page) || 1);
            const limit = Math.max(1, Number(payload.limit) || 10);
            const serviceKey = String(serviceId || tenantUrl);
            const cachedPage = state.didListsByService[serviceKey]?.[page];
            if (payload.useCache === true && cachedPage) {
                commit('activateDIDService', serviceKey);
                return cachedPage.map(item => item.did);
            }
            const token = await dispatch('getValidToken', {
                serviceId, grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                tokenStorageKey: 'access_token', token: accessToken
            });

            const response = await fetch(`${sanitizeUrl(tenantUrl)}/api/v1/did?page=${page}&limit=${limit}`, {
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, Origin: '*' }
            });
            const json = await response.json();
            if (!response.ok || json?.error) throw new Error(json?.message?.[0] || json?.message || 'Could not fetch DIDs for this service');
            const dids = (json?.data || []).map(did => ({ did, didDocument: {}, status: '', name: '' }));
            commit('cacheDIDPage', { serviceKey, page, limit, totalCount: Number(json.totalCount) || 0, dids });
            if (payload.resolve === true) {
                // Resolve only uncached records, one at a time, to avoid a request burst.
                for (const did of json.data || []) {
                    const cached = Object.values(state.didListsByService[serviceKey] || {})
                        .flat().find(item => item.did === did);
                    if (!cached?.status || !cached?.didDocument || !Object.keys(cached.didDocument).length) {
                        await dispatch('resolveDIDForAService', did);
                    }
                }
            }
            if (payload.allPages === true && Number(json.totalCount) > page * limit) {
                const allDids = [...(json.data || [])];
                const pageCount = Math.ceil(Number(json.totalCount) / limit);
                for (let nextPage = page + 1; nextPage <= pageCount; nextPage += 1) {
                    allDids.push(...await dispatch('fetchDIDsForAService', { ...payload, page: nextPage, allPages: false }));
                }
                return allDids;
            }
            return json.data || [];
        },



        resolveDIDForAKycService({ commit, getters, dispatch }, payload = {}) {
            return new Promise(function (resolve, reject) {
                {
                    let tenantUrl = ""
                    let accessToken = ""
                    let serviceId = ''

                    if (payload && payload.tenantUrl && payload.accessToken) {
                        tenantUrl = payload.tenantUrl
                        accessToken = payload.accessToken
                        serviceId = payload.serviceId || getters.getSelectedService?.appId
                    } else if (getters.getSelectedService && getters.getSelectedService.tenantUrl && getters.getSelectedService.access_token) {
                        tenantUrl = getters.getSelectedService.tenantUrl;
                        accessToken = getters.getSelectedService.access_token
                        serviceId = getters.getSelectedService.appId
                    } else {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }
                    if (!payload.did) {
                        throw new Error("could not resolve did");

                    }
                    dispatch('getValidToken', {
                        serviceId: serviceId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token",
                        token: accessToken
                    }).then((token) => {

                        const url = `${sanitizeUrl(tenantUrl)}/api/v1/did/resolve/${payload.did}`;
                        const options = {
                            method: "GET",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }

                        return fetch(url, {
                            headers: options.headers
                        })
                    })
                        .then(response => response.json())
                        .then(json => {

                            if (json) {
                                if (json.error) {
                                    reject(new Error(json.message[0]))
                                }
                                if (payload.serviceId && payload.did && json.didDocument) {
                                    commit('cacheResolvedDIDDocument', {
                                        serviceKey: String(payload.serviceId),
                                        did: payload.did,
                                        didDocument: json.didDocument,
                                        name: json.name
                                    });
                                }
                                resolve(json.didDocument)
                            } else {
                                reject(new Error('Could not resolve'))
                            }

                        }).catch(e => {
                            reject(e)
                        })
                }
            })

        },
        resolveDIDForAService({ commit, getters, dispatch }, payload) {
            return new Promise(function (resolve, reject) {
                {

                    let selectedService = {};
                    if (getters.getSelectedService.services[0].id === 'SSI_API') {
                        selectedService = getters.getSelectedService
                    } else if (getters.getSelectedService.services[0].id === 'CAVACH_API') {
                        const ssiSserviceId = getters.getSelectedService.dependentServices[0];
                        const associatedSSIService = getters.getAppsWithSSIServices.find(
                            (x) => x.appId === ssiSserviceId
                        );
                        selectedService = associatedSSIService
                    }

                    if (!selectedService || !selectedService.tenantUrl) {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }
                    dispatch('getValidToken', {
                        serviceId: selectedService.appId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token",
                        token: selectedService.access_token
                    }).then((token) => {
                        const url = `${sanitizeUrl(selectedService.tenantUrl)}/api/v1/did/resolve/${payload}`;
                        // const url = `http://localhost:3008/api/v1/did/resolve/${payload}`;
                        const options = {
                            method: "GET",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }

                        return fetch(url, {
                            headers: options.headers
                        })
                    })
                        .then(response => response.json())
                        .then(json => {
                            if (json) {
                                if (json.error) {
                                    reject(new Error(json.message[0]))
                                }
                                const data = {
                                    did: payload,
                                    didDocument: json.didDocument,
                                    status: json.didDocumentMetadata && Object.keys(json.didDocumentMetadata).length > 0 ? 'Registered' : 'Created',
                                    name: json.name,
                                    serviceKey: String(selectedService.appId || selectedService.tenantUrl)
                                }
                                commit('updateADID', data);
                                resolve()
                            } else {
                                reject(new Error('Could not fetch DID for this service'))
                            }

                        }).catch(e => {
                            reject(e)
                        })
                }
            })

        },
        createDIDsForAService({ commit, getters, dispatch }, payload) {
            return new Promise(function (resolve, reject) {
                {
                    // const payload = data.requestBody
                    if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }
                    dispatch('getValidToken', {
                        serviceId: getters.getSelectedService.appId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token"
                    }).then((token) => {
                        const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/did/create`;
                        const options = {
                            method: "POST",
                            body: JSON.stringify(payload),
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }
                        return fetch(url, {
                            ...options
                        })
                    })
                        .then(response => response.json())
                        .then(async json => {
                            if (json.error) {
                                reject(new Error(json.message[0]))
                            }
                            if (json && json.did) {
                                commit('insertDIDList', {
                                    did: json.did,
                                    didDocument: {},
                                    status: 'Created'
                                })
                                dispatch('resolveDIDForAService', json.did)
                                resolve(json)
                            } else {
                                reject(new Error('Could not create DID for this service'))
                            }
                        }).catch(e => {
                            reject(e)
                        })
                }
            })

        },

        registerDIDsForAService({ commit, getters, dispatch }, payload) {
            return new Promise(function (resolve, reject) {
                const body = {
                    didDocument: payload.didDocument,
                    signInfos: payload.signInfos,
                };
                {
                    if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }
                    dispatch('getValidToken', {
                        serviceId: getters.getSelectedService.appId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token"
                    }).then((token) => {
                        const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/did/register/v2`;
                        const options = {
                            method: "POST",
                            body: JSON.stringify(body),
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }
                        return fetch(url, {
                            ...options
                        })
                    })
                        .then(response => response.json())
                        .then(async json => {
                            if (json && json.did) {
                                const data = {
                                    did: json.did,
                                    didDocument: json?.metaData?.didDocument,
                                    status: json.didDocumentMetadata && Object.keys(json.didDocumentMetadata).length > 0 ? 'Registered' : 'Created',
                                    name: json.name,
                                    serviceKey: String(getters.getSelectedService.appId || getters.getSelectedService.tenantUrl)
                                }
                                commit('updateADID', data)
                                resolve(json)
                            } else {
                                if (json && json.statusCode != 200 && json.message && json.message.length > 0) {
                                    reject(new Error(json.message.join(',')))
                                }

                            }
                        }).catch(e => {
                            reject(e)
                        })
                }
            })

        },

        checkBlockchainStatusOfSSI({ getters, dispatch }, payload) {
            return new Promise(function (resolve, reject) {
                {
                    if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }
                    dispatch('getValidToken', {
                        serviceId: getters.getSelectedService.appId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token"
                    }).then((token) => {
                        const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/status/ssi/${payload}?page=1&limit=10`;
                        const options = {
                            method: "GET",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }

                        return fetch(url, {
                            ...options
                        })
                    })
                        .then(response => response.json())
                        .then(json => {
                            if (json) {
                                resolve(json)
                            } else {
                                reject(new Error('Could not get SSI status of id ' + payload))
                            }
                        }).catch(e => {
                            reject(e)
                        })
                }
            })

        },

        updateDIDsForAService({ commit, getters, dispatch }, payload) {
            return new Promise(function (resolve, reject) {
                let body;
                if (payload.didDocument) {
                    body = {
                        "didDocument": payload.didDocument,
                        "verificationMethodId": payload.verificationMethodId,
                        "deactivate": payload.deactivate
                    }
                } else {
                    if (!payload.name || payload.name == '') {
                        return reject(new Error('Please Provide name for the did'))
                    }
                    body = { ...payload }
                }
                //fetct all dids
                {
                    if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }
                    dispatch('getValidToken', {
                        serviceId: getters.getSelectedService.appId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token"
                    }).then((token) => {

                        // const url = `http://ent-2af45c1.localhost:4001/api/v1/did/`;
                        const url = `${sanitizeUrl((getters.getSelectedService.tenantUrl))}/api/v1/did/`;
                        const options = {
                            method: "PATCH",
                            body: JSON.stringify(body),
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }
                        return fetch(url, {

                            ...options
                        })

                    })
                        .then(async response => {
                            const json = await response.json().catch(() => null)
                            if (!response.ok || json?.error || (json?.statusCode && json.statusCode >= 400)) {
                                const message = Array.isArray(json?.message)
                                    ? json.message.join(', ')
                                    : json?.message || json?.error || 'Could not update DID for this service'
                                throw new Error(message)
                            }
                            return json
                        })
                        .then(json => {
                            if (json) {
                                if (!payload.didDocument && payload.did) {
                                    commit('updateADID', {
                                        did: payload.did,
                                        name: payload.name,
                                        serviceKey: String(getters.getSelectedService.appId || getters.getSelectedService.tenantUrl)
                                    })
                                }
                                resolve(json)
                            } else {
                                reject(new Error('Could not update DID for this service'))
                            }
                        }).catch(e => {
                            reject(e)
                        })
                }
            })

        },

        // eslint-disable-next-line 
        async ssiDashboardTxStats({ getters }, payload) {

            if (!payload.wallet) {
                // throw new Error('Wallet must be passed to pull transactions')
                payload.wallet = getters.getSelectedService.walletAddress
            }

            const getDayKey = (date) => {
                const d = new Date(date);
                return d.toISOString().split('T')[0];
            };

            const groupByDay = (data) => {
                return data.reduce((acc, item) => {
                    const dayKey = getDayKey(item.timestamp);
                    if (!acc[dayKey]) {
                        acc[dayKey] = 0;
                    }
                    acc[dayKey]++;
                    return acc;
                }, {});
            };

            const getWeekStart = (date) => {
                const d = new Date(date);
                const day = d.getDay();
                const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Sunday
                return new Date(d.setDate(diff)).toISOString().split('T')[0];
            };

            const groupByWeek = (data) => {
                return data.reduce((acc, item) => {
                    const weekStart = getWeekStart(item.timestamp);
                    if (!acc[weekStart]) {
                        acc[weekStart] = 0;
                    }
                    acc[weekStart]++;
                    return acc;
                }, {});
            };

            const countByProperty = (array, property) => {
                return array.reduce((acc, obj) => {
                    const key = obj[property];
                    if (!acc[key]) {
                        acc[key] = 0;
                    }
                    acc[key]++;
                    return acc;
                }, {});
            };

            const sorted = (a, b) => {
                return new Date(a.timestamp) - new Date(b.timestamp)
            }

            async function callApi() {
                const wallet = payload.wallet
                let txApi = `https://api.atman.hypersign.id/cosmos/tx/v1beta1/txs?order_by=2&events=message.sender='${wallet}'&pagination.limit=5000&pagination.offset=0`
                const resp = await fetch(txApi)
                const json = await resp.json()
                return json
            }


            const result = await callApi()
            const { tx_responses } = result

            let dids = []
            let credentials = []
            let schemas = []

            if (tx_responses && tx_responses.length > 0) {
                tx_responses.forEach(eachResp => {
                    const { timestamp, tx } = eachResp
                    const { body } = tx;
                    const { messages } = body;
                    if (messages && messages.length > 0) {
                        messages.forEach(eachMessage => {
                            const { msgs } = eachMessage
                            if (msgs && msgs.length > 0) {
                                const type = msgs[0]['@type']
                                if (type === ('/hypersign.ssi.v1.MsgRegisterDID' || '/hypersign.ssi.v1.MsgUpdateDID' || '/hypersign.ssi.v1.MsgDeactivateDID')) {
                                    dids.push({
                                        timestamp,
                                        type
                                    })
                                } else if (type === ('/hypersign.ssi.v1.MsgRegisterCredentialStatus' || '/hypersign.ssi.v1.MsgUpdateCredentialStatus')) {
                                    credentials.push({
                                        timestamp,
                                        type
                                    })
                                } else if (type === ('/hypersign.ssi.v1.MsgRegisterCredentialSchema')) {
                                    schemas.push({
                                        timestamp,
                                        type
                                    })
                                }
                            }
                        })
                    }
                });
            }


            let did_data = {};
            let cred_data = {};
            let schema_data = {};



            const sorted_did_data = dids.sort(sorted);
            const sorted_creds_data = credentials.sort(sorted);
            const sorted_schema_data = schemas.sort(sorted);



            if (!payload.groupBy) {
                payload.groupBy = 'daily'
            }

            if (payload.groupBy === 'daily') {
                did_data = groupByDay(sorted_did_data);
                cred_data = groupByDay(sorted_creds_data);
                schema_data = groupByDay(sorted_schema_data);

            } else if (payload.groupBy === 'weekly') {
                did_data = groupByWeek(sorted_did_data);
                cred_data = groupByWeek(sorted_creds_data);
                schema_data = groupByWeek(sorted_schema_data);

            } else if (payload.groupBy === 'count') {
                did_data = countByProperty(sorted_did_data, 'timestamp');
                cred_data = countByProperty(sorted_creds_data, 'timestamp');
                schema_data = countByProperty(sorted_schema_data, 'timestamp');
            }

            return {
                did_data,
                cred_data,
                schema_data
            }

        },

        // eslint-disable-next-line 
        async fetchSSICredits({ getters, commit }) {
            const appId = getters.getSelectedService?.appId;
            if (!appId) {
                throw new Error('App Id is null or empty, service is not selected');
            }

            const url = `${apiServerBaseUrl}/app/${appId}/credits`;
            const resp = await RequestHandler(
                url,
                'GET',
                {},
                UtilsMixin.methods.getHeader(getters.getAuthToken)
            );
            const credits = Array.isArray(resp) ? resp : (Array.isArray(resp?.data) ? resp.data : []);

            commit('setSSICredits', credits);
            return credits;
        },

        async activateSSICredit({ getters, dispatch }, payload) {
            const appId = getters.getSelectedService?.appId;
            const { creditId } = payload;
            if (!appId) {
                throw new Error('App Id is null or empty, service is not selected');
            }
            if (!creditId) {
                throw new Error('Credit Id is null or empty');
            }

            const url = `${apiServerBaseUrl}/app/${appId}/credits/${creditId}/activate`;
            const resp = await RequestHandler(
                url,
                'POST',
                {},
                UtilsMixin.methods.getHeader(getters.getAuthToken)
            );
            await dispatch('fetchSSICredits');
            return resp;
        },
        // eslint-disable-next-line 
        async ssiDashboardAllowanceStats({ getters }, payload) {

            if (!payload.wallet) {
                // throw new Error('Wallet must be passed to pull transactions')
                payload.wallet = getters.getSelectedService.walletAddress
            }

            async function callApi() {
                const wallet = payload.wallet
                const granterWallet = "hid10d36jvc7regxe6npw8gxvrzap7lcrnrpjfwmal"; //TODO need to take this variable in env
                let txApi = `https://api.atman.hypersign.id/cosmos/feegrant/v1beta1/allowance/${granterWallet}/${wallet}`
                const resp = await fetch(txApi)
                const json = await resp.json()
                return json
            }

            const data = await callApi()

            if (data.code && data.code === 13) {
                throw new Error(data.message)
            }

            return data.allowance
        },

        // eslint-disable-next-line 
        async ssiDashboardGrantsStats({ getters }, payload) {

            if (!payload.wallet) {
                // throw new Error('Wallet must be passed to pull transactions')
                payload.wallet = getters.getSelectedService.walletAddress
            }

            async function callApi() {
                const wallet = payload.wallet
                let txApi = `https://api.atman.hypersign.id/cosmos/authz/v1beta1/grants/grantee/${wallet}`
                const resp = await fetch(txApi)
                const json = await resp.json()
                return json
            }

            const data = await callApi()

            // const { allowance } = data;
            if (data.grants && data.grants.length == 0) {
                throw new Error('No grants found for this wallet')
            }

            return data.grants
        },

        // eslint-disable-next-line 
        generateDIDProof({ commit, getters, dispatch }, payload) {
            return new Promise(function (resolve, reject) {
                {

                    let selectedService = {};
                    if (getters.getSelectedService.services[0].id === 'SSI_API') {
                        selectedService = getters.getSelectedService
                    } else if (getters.getSelectedService.services[0].id === 'CAVACH_API') {
                        const ssiSserviceId = getters.getSelectedService.dependentServices[0];
                        const associatedSSIService = getters.getAppsWithSSIServices.find(
                            (x) => x.appId === ssiSserviceId
                        );
                        selectedService = associatedSSIService
                    } else {
                        throw new Error('Proof can not be generated for service')
                    }


                    if (!selectedService || !selectedService.tenantUrl) {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }
                    dispatch('getValidToken', {
                        serviceId: selectedService.appId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token",
                        token: selectedService.access_token
                    }).then((token) => {
                        const url = `${sanitizeUrl(selectedService.tenantUrl)}/api/v1/did/auth/sign`;
                        const options = {
                            method: "POST",
                            body: JSON.stringify(payload),
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }

                        return fetch(url, {
                            ...options
                        })
                    })
                        .then(response => response.json())
                        .then(async json => {
                            if (json) {
                                resolve(json)
                            } else {
                                reject(new Error('Could not generate DID proof for this service'))
                            }
                        }).catch(e => {
                            reject(e)
                        })
                }
            })
        },



        // schema

        async fetchSchemaList({ state, commit, getters, dispatch }, payload = {}) {
            const selected = getters.getSelectedService;
            const tenantUrl = payload.tenantUrl || selected?.tenantUrl;
            const accessToken = payload.accessToken || selected?.access_token;
            const serviceId = payload.serviceId || selected?.appId;
            if (!tenantUrl || !accessToken) throw new Error('Tenant url is null or empty, service is not selected');
            const page = Math.max(1, Number(payload.page) || 1);
            const limit = Math.max(1, Number(payload.limit) || 10);
            const serviceKey = String(serviceId || tenantUrl);
            const cachedPage = state.schemaListsByService[serviceKey]?.[page];
            if (payload.useCache === true && cachedPage) {
                commit('activateSchemaService', serviceKey);
                return cachedPage.map(schema => schema.id);
            }
            const token = await dispatch('getValidToken', {
                serviceId,
                grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                tokenStorageKey: 'access_token',
                token: accessToken,
            });
            const response = await fetch(`${sanitizeUrl(tenantUrl)}/api/v1/schema?page=${page}&limit=${limit}`, {
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, Origin: '*' }
            });
            const json = await response.json();
            if (!response.ok || json?.error) throw new Error(json?.message?.[0] || json?.message || 'Could not fetch schemas for this service');
            const ids = json?.data || [];
            const schemas = ids.map(id => ({ id, schemaDocument: {}, status: '' }));
            commit('cacheSchemaPage', { serviceKey, page, limit, totalCount: Number(json.totalCount) || 0, schemas });
            if (payload.resolve === true) {
                for (const id of ids) {
                    const cached = Object.values(state.schemaListsByService[serviceKey] || {})
                        .flat().find(schema => schema.id === id);
                    if (!cached?.status || !cached?.schemaDocument || !Object.keys(cached.schemaDocument).length) {
                        await dispatch('resolveSchema', id);
                    }
                }
            }
            return ids;
        },

        async resolveSchema({ state, commit, getters, dispatch }, payload) {
            let serviceKey;
            try {
                let selectedService = {};
                if (getters.getSelectedService.services[0].id === 'SSI_API') {
                    selectedService = getters.getSelectedService
                } else if (getters.getSelectedService.services[0].id === 'CAVACH_API') {
                    const ssiSserviceId = getters.getSelectedService.dependentServices[0];
                    const associatedSSIService = getters.getAppsWithSSIServices.find(
                        (x) => x.appId === ssiSserviceId
                    );
                    selectedService = associatedSSIService
                }

                if (!selectedService || !selectedService.tenantUrl) {
                    throw new Error('Tenant url is null or empty, service is not selected')
                }
                serviceKey = String(selectedService.appId || selectedService.tenantUrl);
                const cached = Object.values(state.schemaListsByService[serviceKey] || {})
                    .flat().find(schema => schema.id === payload && schema.schemaDocument?.schema);
                if (cached) return cached;
                const token = await dispatch('getValidToken', {
                    serviceId: selectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                    tokenStorageKey: "access_token",
                    token: selectedService.access_token
                })
                const url = `${sanitizeUrl(selectedService.tenantUrl)}/api/v1/schema/${payload}`;
                // const url = `http://ent-8ee83cc.localhost:3003/api/v1/schema/${payload}`;

                const options = {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`,
                        "Origin": '*'
                    }
                }
                const response = await fetch(url, {
                    headers: options.headers
                })
                const json = await response.json()

                if (json && json.id) {
                    const data = {
                        id: payload,
                        schemaDocument: json,
                        status: json.proof && Object.keys(json.proof).length > 0 ? 'Registered' : 'Created',
                        serviceKey,
                    }
                    commit('updateASchema', data);
                    return data;
                } else {
                    const data = {
                        id: payload,
                        schemaDocument: {},
                        status: 'Error',
                        serviceKey,
                        error: json?.message?.[0]?.data || 'Could not resolve schema'
                    }
                    commit('updateASchema', data);
                    return data;
                    //   console.error('Could not fetch Schema for this service id = ' + payload)
                }
            } catch (e) {
                const data = {
                    id: payload,
                    schemaDocument: {},
                    status: 'Error',
                    ...(serviceKey ? { serviceKey } : {}),
                    error: e.message
                }
                commit('updateASchema', data);
                console.error(e)
            }
        },


        async createSchemaForAService({ commit, getters, dispatch }, payload) {
            return new Promise(function (resolve, reject) {
                {
                    // const payload = data.requestBody
                    if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }
                    dispatch('getValidToken', {
                        serviceId: getters.getSelectedService.appId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token"
                    }).then((token) => {
                        const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/schema`;
                        const options = {
                            method: "POST",
                            body: JSON.stringify(payload),
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }

                        return fetch(url, {
                            ...options
                        })

                    })
                        .then(response => response.json())
                        .then(async json => {
                            if (json && json.schemaId) {
                                commit('insertSchemaList', {
                                    id: json.schemaId,
                                    schemaDocument: {},
                                    status: 'Please wait...',
                                    serviceKey: String(getters.getSelectedService.appId || getters.getSelectedService.tenantUrl)
                                })
                                //dispatch('resolveSchema', json.schemaId)
                                resolve(json)
                            } else {
                                const message = json?.message?.[0] || 'Could not create schema for this service'
                                reject(new Error(message))
                            }
                        }).catch(e => {
                            reject(e)
                        })
                }
            })

        },

        // credential 
        // eslint-disable-next-line
        fetchCredentialList({ commit, getters, dispatch }, payload = {}) {
            return new Promise(function (resolve, reject) {
                {
                    let tenantUrl = ''
                    let accessToken = ""
                    let serviceId = ''
                    let page = 1
                    let limit = 20
                    if (payload && payload.tenantUrl && payload.accessToken) {
                        tenantUrl = payload.tenantUrl
                        accessToken = payload.accessToken
                        serviceId = payload.appId
                    } else if (getters.getSelectedService && getters.getSelectedService.tenantUrl && getters.getSelectedService.access_token) {
                        tenantUrl = getters.getSelectedService.tenantUrl;
                        accessToken = getters.getSelectedService.access_token
                        serviceId = getters.getSelectedService.appId
                    } else {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }

                    if (payload && payload.page && payload.limit) {
                        page = payload.page
                        limit = payload.limit
                    }
                    dispatch('getValidToken', {
                        serviceId: serviceId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token",
                        token: accessToken

                    }).then((token) => {
                        const url = `${sanitizeUrl(tenantUrl)}/api/v1/credential?page=${page}&limit=${limit}`;
                        // const url = `${sanitizeUrl('http://localhost:3008')}/api/v1/credential?page=${page}&limit=${limit}`;
                        const options = {
                            method: "GET",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }

                        return fetch(url, {
                            headers: options.headers
                        })
                    })
                        .then(response => response.json())
                        .then(json => {
                            if (json) {
                                if (json.error) {
                                    reject(new Error(json.message[0]))
                                }
                                if (json.data.length > 0) {
                                    const payload = json.data.map(x => {
                                        return {
                                            id: x.credentialId,
                                            createdAt: x.createdAt,
                                            credentialDocument: {},
                                            credentialStatus: {},
                                            credentialMetadata: {},
                                            status: ""
                                        }
                                    })

                                    if (getters.getSelectedService) {
                                        json.data.map(x => {
                                            dispatch('resolveCredential', { credentialId: x.credentialId })
                                        })
                                        commit('setCredentialList', { credentialList: payload, totalCount: json.totalCount })
                                    }

                                    resolve(json.data)
                                } else {
                                    resolve({ credentialList: [], totalCount: 0 })
                                    commit('setCredentialList', { credentialList: [], totalCount: 0 })
                                }
                            } else {
                                reject(new Error('Could not fetch DID for this service'))
                            }

                        }).catch(e => {
                            reject(e)
                        })
                }
            })

        },


        async resolveCredential({ commit, getters, dispatch }, payload) {
            try {
                let selectedService = {};
                if (getters.getSelectedService.services[0].id === 'SSI_API') {
                    selectedService = getters.getSelectedService
                } else if (getters.getSelectedService.services[0].id === 'CAVACH_API') {
                    const ssiSserviceId = getters.getSelectedService.dependentServices[0];
                    const associatedSSIService = getters.getAppsWithSSIServices.find(
                        (x) => x.appId === ssiSserviceId
                    );
                    selectedService = associatedSSIService
                }

                if (!selectedService || !selectedService.tenantUrl) {
                    throw new Error('Tenant url is null or empty, service is not selected')
                }
                const token = await dispatch('getValidToken', {
                    serviceId: selectedService.appId,
                    grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                    tokenStorageKey: "access_token",
                    token: selectedService.access_token

                })
                const url = `${sanitizeUrl(selectedService.tenantUrl)}/api/v1/credential/${payload.credentialId}?retrieveCredential=${payload.retrieveCredential ? payload.retrieveCredential : false}`;
                const options = {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`,
                        "Origin": '*'
                    }
                }
                const response = await fetch(url, {
                    headers: options.headers
                })
                let json = await response.json()


                if (json && json.metadata) {
                    let status = "";
                    let error = "";
                    if (json.metadata.transactionStatus) {
                        if (json.metadata.transactionStatus.findIndex((x) => x['status'] == 0) >= 0) {
                            status = 'Registered'
                        } else {
                            status = 'Error'
                            error = json.metadata.transactionStatus
                        }
                    } else if (json?.metadata?.registerCredentialStatus) { // this is temporary fix as our transaction server is down. This may lead to incorrect daat in case of registration failure
                        // make call to rpc and check if it is registered
                        const url = `${config.nodeServer.BASE_URL_REST}hypersign-protocol/hidnode/ssi/credential/${payload.credentialId}`
                        const res = await fetch(url);
                        if (!res.ok) {
                            status = 'Created'
                        } else {
                            const data = await res.json();
                            json = {
                                credentialDocument: json.credentialDocument,
                                credentialStatus: data?.credentialStatus?.credentialStatusDocument,
                                metadata: json?.metadata
                            }
                            if (data) status = 'Registered'

                        }
                    } else {
                        status = 'Created'
                    }


                    const data = {
                        id: payload.credentialId,
                        credentialDocument: json.credentialDocument,
                        credentialStatus: json.credentialStatus,
                        credentialMetadata: json.metadata,
                        status: status,
                        error
                    }
                    commit('updateACredential', data);
                }

                // else {
                //     const data = {
                //         id: payload,
                //         credentialDocument: {},
                //         credentialStatus: {},
                //         credentialMetadata: {},
                //         status: 'Error',
                //         error: json?.message[0].data
                //     }
                //     commit('updateACredential', data);

                // }
            } catch (e) {
                const data = {
                    id: payload.credentialId,
                    credentialDocument: {},
                    credentialStatus: {},
                    credentialMetadata: {},
                    status: 'Error',
                    error: e.message
                }
                commit('updateACredential', data);
                console.error(e)
            }
        },

        issueCredentialForAService({ commit, getters, dispatch }, payload) {
            return new Promise(function (resolve, reject) {
                {
                    // const payload = data.requestBody
                    if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }
                    dispatch('getValidToken', {
                        serviceId: getters.getSelectedService.appId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token"
                    }).then((token) => {
                        const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/credential/issue`;
                        const options = {
                            method: "POST",
                            body: JSON.stringify(payload),
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }

                        return fetch(url, {
                            ...options
                        })
                    })
                        .then(response => response.json())
                        .then(async json => {
                            if (json.error) {
                                reject(new Error(json.message[0]))
                            }
                            if (json && json.metadata) {
                                const data = {
                                    id: json.metadata.credentialId,
                                    credentialDocument: json.credentialDocument,
                                    credentialStatus: json.credentialStatus,
                                    credentialMetadata: json.metadata,
                                    status: ''//json.proof && Object.keys(json.proof).length > 0 ? 'Registered' : 'Created',
                                }
                                commit('insertCredentialList', data)
                                resolve(data)
                            } else {
                                reject(new Error('Could not issue credential'))
                            }
                        }).catch(e => {
                            reject(e)
                        })
                }
            })

        },
        updateCredentialForAService({ getters, dispatch }, payload) {
            return new Promise(function (resolve, reject) {
                {
                    if (!getters.getSelectedService || !getters.getSelectedService.tenantUrl) {
                        return reject(new Error('Tenant url is null or empty, service is not selected'))
                    }
                    dispatch('getValidToken', {
                        serviceId: getters.getSelectedService.appId,
                        grant_type: config.GRANT_TYPES_ENUM.SSI_API,
                        tokenStorageKey: "access_token"
                    }).then((token) => {
                        const url = `${sanitizeUrl(getters.getSelectedService.tenantUrl)}/api/v1/credential/status/${payload.credentialId}`;
                        const options = {
                            method: "PATCH",
                            body: JSON.stringify(payload),
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`,
                                "Origin": '*'
                            }
                        }
                        return fetch(url, {
                            ...options
                        })

                    })
                        .then(response => response.json())
                        .then(async json => {
                            if (json) {
                                if (json.error) {
                                    reject(new Error(json.message[0]))
                                }
                                const data = {
                                    id: json.id,
                                    status: ''//json.proof && Object.keys(json.proof).length > 0 ? 'Registered' : 'Created',
                                }
                                resolve(data)
                            } else {
                                reject(new Error('Could not update credential'))
                            }
                        }).catch(e => {
                            reject(e)
                        })
                }
            })

        },

        async getValidToken({ getters, dispatch }, {
            serviceId,
            grant_type,
            token,
            tokenStorageKey = 'access_token'
        }) {
            let service = getters.getSelectedService;
            const isPayloadToken = !!token;
            if (isPayloadToken) {
                if (!UtilsMixin.methods.isTokenExpired(token)) {
                    return token;
                }
                const response = await dispatch('keepAccessTokenReadyForApp', {
                    serviceId,
                    grant_type
                });
                if (response?.access_token) {
                    return response.access_token
                }
                const app = getters.getAppByAppId(serviceId);
                return app?.[tokenStorageKey];
            }

            let storeToken = service?.[tokenStorageKey];
            if (!storeToken || UtilsMixin.methods.isTokenExpired(storeToken)) {
                const response = await dispatch('keepAccessTokenReadyForApp', {
                    serviceId,
                    grant_type
                });
                if (response?.access_token) {
                    return response.access_token;
                }
                service = getters.getAppByAppId(serviceId);
                storeToken = service?.[tokenStorageKey];
            }
            return storeToken;
        }
    }
}

export default mainStore;
