<template>
  <div class="config-page">
    <load-ing :active.sync="isLoading" :can-cancel="true" :is-full-page="fullPage" />

    <header class="page-header app-page-header">
      <div>
        <h1 class="app-page-title">App configuration</h1>
        <p class="app-page-subtitle">Manage application details, domain verification, issuer settings, and browser access.</p>
      </div>
      <span class="environment-badge" :class="isProd ? 'is-production' : 'is-development'">
        <span></span>{{ isProd ? 'Production' : 'Development' }}
      </span>
    </header>

    <nav class="config-tabs" aria-label="Application configuration sections">
      <button
        v-for="tab in tabs"
        :key="tab.value"
        type="button"
        :class="{ active: activeTab === tab.value }"
        :disabled="isEditing && activeTab !== tab.value"
        @click="selectTab(tab.value)"
      >
        {{ tab.label }}
      </button>
    </nav>

    <div class="config-layout">
      <main class="config-content">
        <template v-if="activeTab === 'general'">
          <section class="config-card">
            <div class="card-header-row">
              <div>
                <h2>Application details</h2>
                <p>The name and branding people see when they interact with this application.</p>
              </div>
              <div class="edit-actions">
                <button v-if="!isEditing" type="button" class="icon-button" title="Edit application" aria-label="Edit application details" @click="startEdit('details')">
                  <v-icon small>mdi-pencil-outline</v-icon>
                </button>
              </div>
            </div>

            <div class="details-grid">
              <div class="detail-field">
                <label>Application name <span class="required-marker" aria-hidden="true">*</span></label>
                <input v-if="isEditing && editingSection === 'details'" v-model.trim="formData.appName" class="hf-input" type="text" required />
                <p v-else>{{ formData.appName || '—' }}</p>
              </div>
              <div class="detail-field">
                <label>Application ID</label>
                <div class="copy-value">
                  <code>{{ formData.appId || '—' }}</code>
                  <button v-if="formData.appId" type="button" class="copy-icon-button" title="Copy application ID" aria-label="Copy application ID" @click="copyToClip(formData.appId, 'App ID')">
                    <i class="mdi mdi-content-copy"></i>
                  </button>
                </div>
              </div>
              <div class="detail-field">
                <label>Description</label>
                <textarea v-if="isEditing && editingSection === 'details'" v-model.trim="formData.description" class="hf-input" rows="3"></textarea>
                <p v-else>{{ formData.description || '—' }}</p>
              </div>
              <div class="detail-field">
                <label>Logo</label>
                <div class="logo-row">
                  <LogoUploader v-model="formData.logoUrl" :allow-reupload="isEditing && editingSection === 'details'" />
                </div>
              </div>
            </div>
            <div v-if="isEditing && editingSection === 'details'" class="card-footer-actions">
              <button type="button" class="secondary-button" @click="cancelEdit">Cancel</button>
              <button type="button" class="primary-button" @click="saveChanges">Save changes</button>
            </div>
          </section>

          <section class="config-card">
            <div class="card-header-row">
              <div>
                <h2>Allowed origins</h2>
                <p>Control which browser origins can call this application.</p>
              </div>
              <div class="edit-actions">
                <button v-if="!isEditing" type="button" class="icon-button" title="Edit allowed origins" aria-label="Edit allowed origins" @click="startEdit('origins')">
                  <v-icon small>mdi-pencil-outline</v-icon>
                </button>
              </div>
            </div>
            <div class="origins-editor">
              <label>Whitelisted CORS origins</label>
              <CorsChipsInput
                v-model="formData.whitelistedCors"
                :readonly="!(isEditing && editingSection === 'origins')"
                placeholder="Add an origin, for example https://app.example.com"
              />
              <p>Only HTTP or HTTPS origins are accepted. Paths, query strings, and fragments are removed.</p>
            </div>
            <div v-if="isEditing && editingSection === 'origins'" class="card-footer-actions">
              <button type="button" class="secondary-button" @click="cancelEdit">Cancel</button>
              <button type="button" class="primary-button" @click="saveChanges">Save changes</button>
            </div>
          </section>
        </template>

        <template v-else-if="activeTab === 'go-live'">
          <GoLivePanel :app="formData" @updated="onAppUpdated" />
        </template>

        <template v-else>
          <section class="config-card">
            <div class="card-header-row">
              <div>
                <h2>Issuer configuration</h2>
                <p>Configure the decentralized identity used to issue credentials.</p>
              </div>
              <div class="edit-actions">
                <button v-if="!isEditing" type="button" class="icon-button" title="Edit issuer configuration" aria-label="Edit issuer configuration" @click="startEdit('issuer')">
                  <v-icon small>mdi-pencil-outline</v-icon>
                </button>
              </div>
            </div>

            <div class="identity-fields">
              <div class="detail-field">
                <label>Issuer DID <span class="required-marker" aria-hidden="true">*</span></label>
                <HfSelect
                  v-if="isEditing && editingSection === 'issuer'"
                  id="service-issuer-did"
                  v-model="formData.issuerDid"
                  :options="associatedSSIServiceDIDOptions"
                  placeholder="Select a DID"
                  :has-more="associatedSSIServiceDIDs.length < didTotalCount"
                  :scroll-only="true"
                  :loading="isLoadingDIDPage"
                  required
                  @load-more="loadMoreDIDs"
                  @change="onIssuerDIDSelected"
                />
                <div v-else class="copy-value read-only-value">
                  <code>{{ formData.issuerDid || 'Not configured' }}</code>
                  <button v-if="formData.issuerDid" type="button" class="copy-icon-button" title="Copy Issuer DID" aria-label="Copy Issuer DID" @click="copyToClip(formData.issuerDid, 'Issuer DID')">
                    <i class="mdi mdi-content-copy"></i>
                  </button>
                </div>
              </div>

              <div class="detail-field">
                <label>Verification Method ID <span class="required-marker" aria-hidden="true">*</span></label>
                <select v-if="isEditing && editingSection === 'issuer'" v-model="formData.issuerVerificationMethodId" class="hf-input hf-mono" :disabled="!formData.issuerDid" required>
                  <option value="" disabled>{{ formData.issuerDid ? 'Select a verification method' : 'Select a DID first' }}</option>
                  <option v-for="vm in issuerVerificationMethodIds" :key="vm.id" :value="vm.id">{{ vm.id }} ({{ vm.type }})</option>
                </select>
                <div v-else class="copy-value read-only-value">
                  <code>{{ formData.issuerVerificationMethodId || 'Not configured' }}</code>
                  <button v-if="formData.issuerVerificationMethodId" type="button" class="copy-icon-button" title="Copy Verification Method ID" aria-label="Copy Verification Method ID" @click="copyToClip(formData.issuerVerificationMethodId, 'Verification Method ID')">
                    <i class="mdi mdi-content-copy"></i>
                  </button>
                </div>
                <span v-if="selectedVerificationMethodType" class="key-type">{{ selectedVerificationMethodType }}</span>
              </div>
            </div>
            <div v-if="isEditing && editingSection === 'issuer'" class="card-footer-actions">
              <button type="button" class="secondary-button" @click="cancelEdit">Cancel</button>
              <button type="button" class="primary-button" @click="saveChanges">Save changes</button>
            </div>
          </section>
        </template>
      </main>

      <aside class="config-sidebar">
        <section class="side-card">
          <h2>About this app</h2>
          <dl>
            <div><dt>App name</dt><dd>{{ formData.appName || '—' }}</dd></div>
            <div>
              <dt>Application ID</dt>
              <dd class="copy-value">
                <code :title="formData.appId">{{ formData.appId || '—' }}</code>
                <button v-if="formData.appId" type="button" class="copy-icon-button" title="Copy application ID" aria-label="Copy application ID" @click="copyToClip(formData.appId, 'App ID')">
                  <i class="mdi mdi-content-copy"></i>
                </button>
              </dd>
            </div>
            <div><dt>Description</dt><dd>{{ formData.description || '—' }}</dd></div>
            <div>
              <dt>Domain</dt>
              <dd>{{ formData.domain || '—' }} <span v-if="formData.hasDomainVerified" class="inline-verified">✓ Verified</span></dd>
            </div>
          </dl>
          <div class="about-note">Changes are saved to Hypersign only after you select Save changes.</div>
        </section>
        <section class="side-card environment-card">
          <div class="side-card-header">
            <div>
              <h2>Environment</h2>
              <p>Choose an environment the app uses.</p>
            </div>
            <button
              v-if="!isEditing && savedEnv === 'prod'"
              type="button"
              class="side-edit-button"
              title="Edit environment"
              aria-label="Edit environment"
              @click="startEdit('environment')"
            >
              <v-icon small>mdi-pencil-outline</v-icon>
            </button>
          </div>
          <!-- Dev -> prod only goes through the Go live checklist; the toggle is for switching back -->
          <template v-if="savedEnv === 'prod'">
            <div class="environment-toggle side-environment-toggle" :class="{ disabled: !(isEditing && editingSection === 'environment') }">
              <button type="button" :class="{ active: !isProd }" :disabled="!(isEditing && editingSection === 'environment')" @click="setEnv(false)">Development</button>
              <button type="button" :class="{ active: isProd }" :disabled="!(isEditing && editingSection === 'environment')" @click="setEnv(true)">Production</button>
            </div>
            <p class="environment-help">Switching environments can affect credentials, integrations, and available services.</p>
          </template>
          <template v-else>
            <p class="production-requirement">This app is in Development. Complete the go-live checklist to move it to Production.</p>
            <button v-if="activeTab !== 'go-live'" type="button" class="secondary-button go-live-link" :disabled="isEditing" @click="selectTab('go-live')">
              Go live <v-icon x-small>mdi-arrow-right</v-icon>
            </button>
          </template>
          <p v-if="isEditing && editingSection === 'environment'" class="pending-message">The environment change will be applied when you save.</p>
          <div v-if="isEditing && editingSection === 'environment'" class="side-card-actions">
            <button type="button" class="secondary-button" @click="cancelEdit">Cancel</button>
            <button type="button" class="primary-button" @click="saveChanges">Save environment</button>
          </div>
        </section>
        <section v-if="canDeleteApp" class="side-card danger-card">
          <h2>Danger zone</h2>
          <p>Remove this application and its associated metadata.</p>
          <button type="button" class="danger-button" @click="openDeleteServicePopUp">Delete application</button>
        </section>
      </aside>
    </div>

    <hf-pop-up id="entity-linked-service-detail-popup" Header="Linked Service Detail">
      <div>
        <p class="modal-error" v-html="formattedErrorMessage"></p>
        <div class="text-center mt-3"><hf-buttons name="Ok" customClass="btn btn-danger" @executeAction="closeLinkedServiceDetailPopup" /></div>
      </div>
    </hf-pop-up>

    <hf-pop-up id="entity-delete-service-confirmation-popup" Header="Delete Confirmation">
      <div>
        <p class="modal-error">This permanently removes the application metadata and data vault. Enter the exact Application ID to continue.</p>
        <input id="appId" v-model="appIdToGenerateSecret" type="text" class="hf-input hf-mono" aria-label="Application ID" :placeholder="formData.appId" />
        <div class="text-center mt-3"><hf-buttons name="Delete" customClass="btn btn-danger" iconClass="fa fa-trash-alt" @executeAction="deleteOrg" /></div>
      </div>
    </hf-pop-up>

  </div>
</template>

<style scoped>
.config-page { padding: 16px 15px 64px; color: #273448; background: #fff; }
.app-page-header { min-height: 52px; margin-bottom: 24px; }
.app-page-title { margin: 0 0 4px; color: #263244; font-size: 24px; font-weight: 700; letter-spacing: -.02em; line-height: 1.25; }
.app-page-subtitle { margin: 0; color: #718198; font-size: 13px; font-weight: 400; line-height: 1.45; }
.page-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; }
.environment-badge { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border: 1px solid; border-radius: 18px; font-size: 12px; font-weight: 700; }
.environment-badge span { width: 8px; height: 8px; border-radius: 50%; }
.is-development { border-color: #efd4a5; background: #fff9ee; color: #956625; }
.is-development span { background: #d99833; }
.is-production { border-color: #b7e2cb; background: #effaf4; color: #237d52; }
.is-production span { background: #2daf78; }
.config-tabs { display: flex; gap: 31px; border-bottom: 1px solid #dce4ed; }
.config-tabs button { padding: 12px 2px 12px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: #5e6d82; font-size: 13px; font-weight: 700; }
.config-tabs button.active { border-color: #2563dc; color: #2563dc; }
.config-tabs button:disabled { cursor: default; opacity: .55; }
.config-tabs button.active:disabled { opacity: 1; }
.config-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 320px); gap: 28px; width: 100%; margin-top: 29px; align-items: start; }
.config-content, .config-sidebar { display: grid; gap: 18px; }
.config-card, .side-card { border: 1px solid #d7e0ea; border-radius: 12px; background: #fff; box-shadow: 0 1px 2px rgba(15,23,42,.015); }
.config-card { padding: 28px 30px; }
.side-card { padding: 22px 22px; }
.card-header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; }
.card-header-row.compact { margin-bottom: 20px; }
.card-header-row h2, .side-card h2 { margin: 0 0 5px; color: #263244; font-size: 17px; font-weight: 700; line-height: 1.25; }
.card-header-row p, .side-card > p { margin: 0; color: #718198; font-size: 12px; line-height: 1.45; }
.edit-actions { display: flex; gap: 8px; }
.icon-button { width: 42px; height: 42px; border: 1px solid #6c757d; border-radius: 8px; background: #fff; color: #6c757d; font-size: 17px; }
.icon-button:hover { background: #6c757d; color: #fff; }
.icon-button:hover >>> .v-icon { color: #fff !important; }
.primary-button, .secondary-button, .danger-button { min-height: 36px; padding: 0 14px; border-radius: 6px; font-size: 12px; font-weight: 700; }
.primary-button { border: 1px solid #6c757d; background: #6c757d; color: #fff; }
.primary-button:hover:not(:disabled) { border-color: #545b62; background: #5a6268; }
.primary-button:disabled { cursor: not-allowed; opacity: .55; }
.secondary-button { border: 1px solid #6c757d; background: #fff; color: #6c757d; }
.secondary-button:hover { border-color: #6c757d; background: #6c757d; color: #fff; }
.danger-button { border: 1px solid #dc3545; background: #fff; color: #dc3545; }
.danger-button:hover { background: #dc3545; color: #fff; }
.details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 27px 56px; margin-top: 27px; }
.detail-field { min-width: 0; }
.detail-field label, .origins-editor > label { display: block; margin-bottom: 9px; color: #718096; font-size: 11px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; }
.detail-field > p { margin: 0; color: #344054; font-size: 13px; line-height: 1.45; }
/* Fields use the shared .hf-input / .hf-mono classes (src/assets/css/gblStyle.css) */
.detail-field small { display: block; margin-top: 6px; color: #8793a5; font-size: 11px; }
.copy-value { display: flex; min-width: 0; align-items: center; gap: 10px; }
.copy-value code { overflow: hidden; color: #3e4b5e; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.required-marker { color: #dc3545; }
.copy-icon-button { display: inline-flex; flex: 0 0 auto; width: 30px; height: 30px; align-items: center; justify-content: center; padding: 0; border: 0; border-radius: 5px; background: transparent; color: #2563dc; font-size: 16px; }
.copy-icon-button:hover { background: #edf3ff; color: #1d4fc4; }
.read-only-value { min-height: 38px; padding: 0 6px 0 10px; border: 1px solid #e1e6ed; border-radius: 6px; background: #f8fafc; }
.logo-row { display: flex; align-items: center; gap: 12px; color: #657287; font-size: 12px; }
.logo-row >>> .logo-upload-circle, .logo-row >>> .logo-preview-circle { width: 56px; height: 56px; border-radius: 9px; }
.logo-row >>> .logo-preview-circle img { border-radius: 9px; }
.verification-help-button { display: inline-flex; width: 24px; height: 24px; align-items: center; justify-content: center; padding: 0; border: 0; border-radius: 50%; background: transparent; color: #9a641c; }
.verification-help-button:hover { background: #fff4e5; }
.verification-help-button >>> .v-icon { color: inherit !important; }
.card-footer-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 22px; padding-top: 18px; border-top: 1px solid #e8edf3; }
.inline-verified, .key-type { display: inline-flex; align-items: center; border-radius: 14px; font-size: 11px; font-weight: 700; }
.verified, .inline-verified { background: #eaf8f0; color: #218459; }
.inline-verified { margin-left: 5px; padding: 3px 7px; }
.environment-toggle { display: inline-flex; padding: 4px; border: 1px solid #d8e0ea; border-radius: 9px; background: #edf2f7; }
.environment-toggle button { min-width: 126px; height: 37px; border: 1px solid transparent; border-radius: 6px; background: transparent; color: #64748b; font-size: 12px; font-weight: 700; }
.environment-toggle button.active { border-color: #c7d5e8; background: #fff; color: #2563dc; box-shadow: 0 1px 3px rgba(15,23,42,.08); }
.environment-toggle button:disabled { cursor: default; opacity: 1; }
.environment-help { margin: 14px 0 0; color: #7b8798; font-size: 11px; }
.pending-message { margin: 12px 0 0; color: #218459; font-size: 12px; }
.go-live-link { display: inline-flex; align-items: center; gap: 4px; margin-top: 12px; }
.go-live-link:hover >>> .v-icon { color: #fff !important; }
.production-requirement { margin: 10px 0 0; padding: 9px 10px; border-radius: 6px; background: #fff8e8; color: #8a611d; font-size: 11px; line-height: 1.45; }
.identity-fields { display: grid; gap: 22px; margin-top: 24px; }
.key-type { margin-top: 7px; padding: 4px 8px; background: #f0f4ff; color: #315fba; }
.origins-editor { margin-top: 22px; }
.origins-editor > p { margin: 9px 0 0; color: #7c899a; font-size: 11px; }
.side-card dl { margin: 20px 0 0; }
.side-card dl div { margin-bottom: 20px; }
.side-card dl div:last-child { margin-bottom: 0; }
.side-card dt { margin-bottom: 7px; color: #758399; font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
.side-card dd { margin: 0; color: #344054; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
.about-note { margin-top: 24px; padding-top: 18px; border-top: 1px solid #e3e8ef; color: #8995a7; font-size: 11px; line-height: 1.45; }
.side-card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.side-card-header p { margin: 0; color: #718198; font-size: 12px; line-height: 1.45; }
.side-edit-button { display: inline-flex; flex: 0 0 auto; width: 34px; height: 34px; align-items: center; justify-content: center; padding: 0; border: 1px solid #6c757d; border-radius: 7px; background: #fff; color: #6c757d; }
.side-edit-button:hover { background: #6c757d; color: #fff; }
.side-edit-button:hover >>> .v-icon { color: #fff !important; }
.side-environment-toggle { display: flex; width: 100%; margin-top: 18px; }
.side-environment-toggle button { min-width: 0; flex: 1 1 50%; padding: 0 8px; }
.side-card-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 17px; padding-top: 16px; border-top: 1px solid #e8edf3; }
.danger-card p { margin-bottom: 16px; }
.modal-error { color: #b42318; }
.modal-record { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px; border: 1px solid #dfe6ef; border-radius: 6px; background: #f8fafc; }
.modal-record code { overflow-wrap: anywhere; }
.modal-info { padding: 10px; border-radius: 5px; background: #f1f6ff; color: #52627a; font-size: 12px; }
.modal-footer-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
@media (max-width: 1100px) { .config-layout { grid-template-columns: 1fr; } .config-sidebar { grid-template-columns: 1fr 1fr; } }
@media (max-width: 650px) {
  .config-page { padding: 16px 15px 48px; }
  .app-page-header { min-height: 0; margin-bottom: 20px; }
  .app-page-title { font-size: 22px; }
  .page-header { align-items: flex-start; flex-wrap: wrap; }
  .config-tabs { gap: 16px; overflow-x: auto; }
  .details-grid, .config-sidebar { grid-template-columns: 1fr; }
  .card-header-row { align-items: flex-start; flex-direction: column; }
}
</style>

<script>
import HfPopUp from '../components/element/hfPopup.vue';
import HfSelect from '../components/element/HfSelect.vue';
import UtilsMixin from '../mixins/utils';
import messages from '../mixins/messages';
import { mapGetters, mapActions, mapMutations, mapState } from 'vuex/dist/vuex.common.js';
import LogoUploader from '../components/element/LogoUploader.vue';
import CorsChipsInput from '../components/element/CorsChips.vue';
import LoadIng from '../components/element/LoadIng.vue';
import { normalizeCorsOrigin } from '../utils/utils.js';
import GoLivePanel from '../components/production/GoLivePanel.vue';

export default {
  name: 'ServiceConfig',
  components: { HfPopUp, HfSelect, LogoUploader, CorsChipsInput, LoadIng, GoLivePanel },
  mixins: [UtilsMixin],
  data() {
    return {
      activeTab: 'general',
      tabs: [
        { value: 'general', label: 'General' },
        { value: 'go-live', label: 'Go live' },
        { value: 'issuer', label: 'Issuer Configuration' },
      ],
      isLoading: false,
      fullPage: true,
      isEditing: false,
      editingSection: null,
      isProd: false,
      appIdToGenerateSecret: '',
      linkedAppErrorMessage: '',
      associatedSSIServiceDIDs: [],
      associatedSSIServiceId: null,
      didPageLimit: 10,
      didPageCursor: 1,
      isLoadingDIDPage: false,
      issuerVerificationMethodIds: [],
      formData: { whitelistedCors: [] },
      backupData: null,
    };
  },
  computed: {
    // Hidden for team members whose role can't delete apps (owners can always delete)
    canDeleteApp() {
      return this.$store.getters['mainStore/hasAccess']('DASHBOARD', 'DELETE_SERVICE');
    },
    ...mapGetters('mainStore', ['getSelectedService', 'getAppsWithSSIServices']),
    ...mapState({
      widgetConfig: state => state.mainStore.widgetConfig,
      kybWidgetConfig: state => state.mainStore.kybWidgetConfig,
      didPaginationByService: state => state.mainStore.didPaginationByService,
      didListsByService: state => state.mainStore.didListsByService,
    }),
    formattedErrorMessage() {
      return this.linkedAppErrorMessage.replace(/\n/g, '<br>');
    },
    // Environment as saved on the server (ignores an unsaved toggle while editing)
    savedEnv() {
      return (this.isEditing && this.backupData ? this.backupData : this.formData).env;
    },
    selectedVerificationMethodType() {
      if (!this.formData.issuerVerificationMethodId || !this.issuerVerificationMethodIds.length) return null;
      const method = this.issuerVerificationMethodIds.find(item => item.id === this.formData.issuerVerificationMethodId);
      return method ? method.type : null;
    },
    didTotalCount() {
      const service = this.getAssociatedSSIService();
      return service ? this.didPaginationByService?.[String(service.appId)]?.totalCount || 0 : 0;
    },
    associatedSSIServiceDIDOptions() {
      return this.associatedSSIServiceDIDs.map(did => ({ value: did, text: did }));
    },
  },
  created() {
    this.formData = { ...this.getSelectedService };
    this.isProd = this.formData.env === 'prod';
    const origins = Array.isArray(this.formData.whitelistedCors) ? this.formData.whitelistedCors : [];
    this.formData.whitelistedCors = origins
      .map(value => normalizeCorsOrigin(value))
      .filter(Boolean)
      .filter((origin, index, all) => all.indexOf(origin) === index);
    this.activeTab = this.resolveTab(this.$route.query.tab);
  },
  watch: {
    '$route.query.tab'(tab) {
      if (this.isEditing) return;
      this.activeTab = this.resolveTab(tab);
    },
  },
  methods: {
    ...mapActions('mainStore', [
      'updateAnAppOnServer', 'deleteAnAppOnServer', 'fetchDIDsForAService',
      'resolveDIDForAKycService', 'updateAppsWidgetConfig', 'updateAllAppsWidgetConfigs',
      'updateAppsKybWidgetConfig', 'fetchAppsWidgetConfig', 'fetchAppsKybWidgetConfig',
    ]),
    ...mapMutations('mainStore', ['setWidgetConfig', 'setKybWidgetConfig']),
    getAssociatedSSIService() {
      const serviceId = this.formData.dependentServices?.[0];
      return serviceId ? this.getAppsWithSSIServices.find(item => item.appId === serviceId) : null;
    },
    async selectTab(tab) {
      if (!this.isValidTab(tab)) return;
      this.activeTab = tab;
      if (this.$route.query.tab !== tab) {
        await this.$router.replace({
          query: {
            ...this.$route.query,
            tab,
          },
        });
      }
      if (tab === 'issuer' && this.isEditing && this.editingSection === 'issuer') await this.prepareIdentityEditor();
    },
    isValidTab(tab) {
      return this.tabs.some(item => item.value === tab);
    },
    resolveTab(tab) {
      if (tab === 'domain') return 'go-live'; // old links to the Domain Verification tab
      return this.isValidTab(tab) ? tab : 'general';
    },
    async prepareIdentityEditor() {
      await this.ensureWidgetConfigsLoaded();
      const service = this.getAssociatedSSIService();
      if (this.associatedSSIServiceId !== service?.appId) {
        this.associatedSSIServiceDIDs = [];
        this.didPageCursor = 1;
        await this.fetchDIDs();
      }
      if (this.formData.issuerDid) await this.resolveDid(this.formData.issuerDid);
    },
    async fetchDIDs() {
      try {
        const service = this.getAssociatedSSIService();
        if (!service) throw new Error('No associated SSI service found');
        this.isLoading = true;
        const result = await this.fetchDIDsForAService({
          tenantUrl: service.tenantUrl, accessToken: service.access_token,
          serviceId: service.appId, page: 1, limit: this.didPageLimit, useCache: true
        });
        this.associatedSSIServiceId = service.appId;
        this.associatedSSIServiceDIDs = Array.isArray(result) ? result : [];
        this.didPageCursor = Math.max(1, Math.ceil(this.associatedSSIServiceDIDs.length / this.didPageLimit));
        if (!this.associatedSSIServiceDIDs.length) this.notifyErr('No DIDs found for the associated SSI service');
      } catch (error) {
        this.notifyErr(error.message);
      } finally {
        this.isLoading = false;
      }
    },
    async resolveDid(event) {
      try {
        const did = typeof event === 'string' ? event : event.target.value;
        if (!did) {
          this.issuerVerificationMethodIds = [];
          return;
        }
        const service = this.getAssociatedSSIService();
        if (!service) throw new Error('No associated SSI service found');
        const cached = Object.values(this.didListsByService?.[String(service.appId)] || {})
          .flat().find(item => item.did === did && item.didDocument?.verificationMethod);
        if (cached) {
          this.issuerVerificationMethodIds = cached.didDocument.verificationMethod.filter(Boolean);
          return;
        }
        this.isLoading = true;
        const document = await this.resolveDIDForAKycService({ tenantUrl: service.tenantUrl, accessToken: service.access_token, did, serviceId: service.appId });
        if (!document?.verificationMethod) throw new Error('DID document has no verification methods.');
        this.issuerVerificationMethodIds = document.verificationMethod.filter(Boolean);
      } catch (error) {
        this.notifyErr(error.message);
      } finally {
        this.isLoading = false;
      }
    },
    async onIssuerDIDSelected(did) {
      this.formData.issuerVerificationMethodId = '';
      await this.resolveDid(did);
    },
    async loadMoreDIDs() {
      if (this.isLoadingDIDPage || this.associatedSSIServiceDIDs.length >= this.didTotalCount) return;
      const service = this.getAssociatedSSIService();
      if (!service) return;
      this.isLoadingDIDPage = true;
      const nextPage = this.didPageCursor + 1;
      try {
        const dids = await this.fetchDIDsForAService({
          tenantUrl: service.tenantUrl, accessToken: service.access_token,
          serviceId: service.appId, page: nextPage, limit: this.didPageLimit, useCache: true
        });
        this.associatedSSIServiceDIDs = [...new Set([...this.associatedSSIServiceDIDs, ...dids])];
        this.didPageCursor = nextPage;
      } catch (error) {
        this.notifyErr(error.message);
      } finally {
        this.isLoadingDIDPage = false;
      }
    },
    async startEdit(section) {
      if (this.isEditing) return;
      this.backupData = JSON.parse(JSON.stringify(this.formData));
      this.editingSection = section;
      this.isEditing = true;
      if (section === 'details') await this.ensureWidgetConfigsLoaded();
      if (section === 'issuer') await this.prepareIdentityEditor();
    },
    cancelEdit() {
      if (this.backupData) this.formData = JSON.parse(JSON.stringify(this.backupData));
      this.isProd = this.formData.env === 'prod';
      this.isEditing = false;
      this.editingSection = null;
    },
    setEnv(isProduction) {
      this.isProd = Boolean(isProduction);
      this.formData.env = this.isProd ? 'prod' : 'dev';
    },
    // GoLivePanel saved the app (domain, verification or environment)
    onAppUpdated(app) {
      this.formData = { ...this.formData, ...app };
      this.isProd = this.formData.env === 'prod';
    },
    async saveChanges() {
      if (this.editingSection === 'details' && !this.formData.appName?.trim()) {
        return this.notifyErr('Application name cannot be empty.');
      }
      if (this.editingSection === 'issuer' && !this.formData.issuerDid) {
        return this.notifyErr('Issuer DID is required.');
      }
      if (this.editingSection === 'issuer' && !this.formData.issuerVerificationMethodId) {
        return this.notifyErr('Verification Method ID is required.');
      }
      try {
        this.isLoading = true;
        const backup = this.backupData || {};
        const logoChanged = this.formData.logoUrl !== backup.logoUrl;
        const issuerChanged = this.formData.issuerDid !== backup.issuerDid;
        const methodChanged = this.formData.issuerVerificationMethodId !== backup.issuerVerificationMethodId;
        const nameChanged = this.formData.appName !== backup.appName;
        const domainChanged = this.formData.domain !== backup.domain;
        if (domainChanged) this.formData.hasDomainVerified = false;
        await this.updateAnAppOnServer({ ...this.formData });

        if (logoChanged && Object.keys(this.widgetConfig || {}).length) {
          this.setWidgetConfig({ ...this.widgetConfig, userConsent: { ...(this.widgetConfig.userConsent || {}), logoUrl: this.formData.logoUrl } });
          await this.updateAppsWidgetConfig();
        }
        const widgetUpdates = {};
        if ((issuerChanged || methodChanged) && this.formData.issuerDid) {
          widgetUpdates.issuerDID = this.formData.issuerDid;
          widgetUpdates.issuerVerificationMethodId = this.formData.issuerVerificationMethodId;
        }
        if (domainChanged) widgetUpdates.domain = this.formData.domain;
        if (Object.keys(widgetUpdates).length) await this.updateAllAppsWidgetConfigs(widgetUpdates);

        if (Object.keys(this.kybWidgetConfig || {}).length) {
          const kyb = { ...this.kybWidgetConfig };
          let updateKyb = false;
          if ((issuerChanged || methodChanged) && this.formData.issuerDid) {
            kyb.issuerDID = this.formData.issuerDid;
            kyb.issuerVerificationMethodId = this.formData.issuerVerificationMethodId || this.kybWidgetConfig.issuerVerificationMethodId;
            updateKyb = true;
          }
          if (logoChanged || nameChanged) {
            kyb.branding = {
              ...(kyb.branding || {}),
              ...(logoChanged ? { logoUrl: this.formData.logoUrl } : {}),
              ...(nameChanged ? { businessName: this.formData.appName } : {}),
            };
            updateKyb = true;
          }
          if (updateKyb) {
            this.setKybWidgetConfig(kyb);
            await this.updateAppsKybWidgetConfig();
          }
        }
        this.isEditing = false;
        this.editingSection = null;
        this.backupData = JSON.parse(JSON.stringify(this.formData));
        this.notifySuccess('Service configuration updated successfully!');
      } catch (error) {
        if (this.backupData) this.formData = JSON.parse(JSON.stringify(this.backupData));
        this.isProd = this.formData.env === 'prod';
        this.notifyErr(error.message || error);
      } finally {
        this.isLoading = false;
      }
    },
    openDeleteServicePopUp() {
      this.appIdToGenerateSecret = '';
      this.$root.$emit('bv::show::modal', 'entity-delete-service-confirmation-popup');
    },
    closeLinkedServiceDetailPopup() {
      this.linkedAppErrorMessage = '';
      this.$root.$emit('bv::hide::modal', 'entity-linked-service-detail-popup');
    },
    async deleteOrg() {
      if (!this.appIdToGenerateSecret) return this.notifyErr(messages.APPLICATION.ENTER_APP_ID);
      if (this.appIdToGenerateSecret !== this.formData.appId) return this.notifyErr(messages.APPLICATION.VALID_ID);
      try {
        this.$root.$emit('bv::hide::modal', 'entity-delete-service-confirmation-popup');
        this.isLoading = true;
        await this.deleteAnAppOnServer({ appId: this.formData.appId });
        // The onboarding record survives app deletion, so go back to the services list, not the onboarding form
        await this.$router.push('/studio/dashboard');
      } catch (error) {
        const message = error?.message || error;
        if (message?.includes('This service is linked with')) {
          this.linkedAppErrorMessage = message;
          this.$root.$emit('bv::show::modal', 'entity-linked-service-detail-popup');
        } else {
          this.notifyErr(message);
        }
      } finally {
        this.isLoading = false;
      }
    },
    async ensureWidgetConfigsLoaded() {
      try {
        if (!this.widgetConfig || !Object.keys(this.widgetConfig).length) await this.fetchAppsWidgetConfig();
        if (!this.kybWidgetConfig || !Object.keys(this.kybWidgetConfig).length) await this.fetchAppsKybWidgetConfig();
      } catch (error) {
        console.warn('Widget config not found or failed to fetch:', error.message || error);
      }
    },
  },
};
</script>
