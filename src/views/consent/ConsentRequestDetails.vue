<template>
  <div class="cst-page" :class="containerShift ? 'homeShift' : 'home'">
    <button type="button" class="cst-back" @click="goBack"><v-icon small>mdi-arrow-left</v-icon> Consents</button>

    <ConsentState v-if="!request" :error="error" loading-text="Loading the request…" @retry="load" />

    <template v-else>
      <header class="app-page-header">
        <div>
          <h1 class="app-page-title">{{ request.reference || 'Consent request' }}</h1>
          <p class="app-page-subtitle cst-id">
            <span class="cst-mono">{{ request.requestId }}</span>
            <button type="button" class="cst-copy" aria-label="Copy request ID" title="Copy request ID" @click="copyToClip(request.requestId, 'Request ID')"><v-icon>mdi-content-copy</v-icon></button>
            <span class="cst-pill" :class="`is-${status.tone}`"><v-icon>{{ status.icon }}</v-icon>{{ status.label }}</span>
          </p>
        </div>
        <div v-if="request.status === 'open'" class="cst-actions">
          <hf-buttons name="Refresh" icon-class="mdi mdi-refresh" :disabled="loading" @executeAction="load" />
        </div>
      </header>

      <div v-if="error" class="cst-notice is-error" role="alert"><p>{{ error.message }}</p></div>
      <div class="cst-notice" :class="`is-${advice.tone}`"><p>{{ advice.text }}</p></div>

      <section class="cst-card">
        <dl class="cst-facts">
          <div><dt>{{ request.referenceLabel || 'Reference' }}</dt><dd>{{ request.reference || 'None' }}</dd></div>
          <div class="wide"><dt>Purpose</dt><dd>{{ purpose }}</dd></div>
          <div><dt>Notice</dt><dd>Version {{ request.noticeVersion }}<span class="cst-mono cst-muted cst-facts-id">{{ request.noticeId }}</span></dd></div>
          <div><dt>User DID</dt><dd><CopyId v-if="request.userDid" :value="request.userDid" label="User DID" /><template v-else>Not known yet</template></dd></div>
        </dl>
      </section>

      <ConsentTimeline :steps="steps" />
      <AuditRecord v-if="documents" :consent="documents" />
      <p v-else class="cst-notice is-muted">The notice and the signed request appear here once the request is on the blockchain.</p>
    </template>
  </div>
</template>

<script>
import { mapMutations, mapState } from 'vuex';
import UtilsMixin from '../../mixins/utils';
import AuditRecord from '../../components/consent/AuditRecord.vue';
import ConsentState from '../../components/consent/ConsentState.vue';
import ConsentTimeline from '../../components/consent/ConsentTimeline.vue';
import CopyId from '../../components/consent/CopyId.vue';
import { getConsentRequest, listConsentRequests } from '../../utils/consentApi';
import { requestAdvice, requestAsConsent, requestSteps } from '../../utils/consentEvidence';
import { requestStatus } from '../../utils/consentFormat';

export default {
  name: 'ConsentRequestDetails',
  components: { AuditRecord, ConsentState, ConsentTimeline, CopyId },
  mixins: [UtilsMixin],
  data() {
    return { request: null, error: null, loading: false, cameFromList: false };
  },
  computed: {
    ...mapState({ containerShift: state => state.playgroundStore.containerShift }),
    status() {
      return requestStatus(this.request);
    },
    advice() {
      return requestAdvice(this.request);
    },
    steps() {
      return requestSteps(this.request);
    },
    documents() {
      return requestAsConsent(this.request);
    },
    purpose() {
      return this.documents ? this.documents.request.notice.credentialSubject.purpose : 'Shown once the request is on the blockchain';
    },
  },
  beforeRouteEnter(to, from, next) {
    next(page => { page.cameFromList = from.name === 'ConsentRecords'; });
  },
  created() {
    this.updateSideNavStatus(true);
    this.load();
  },
  methods: {
    ...mapMutations('playgroundStore', ['updateSideNavStatus']),
    // Back in history keeps the list's filters
    goBack() {
      if (this.cameFromList) this.$router.back();
      else this.$router.push({ name: 'ConsentRecords', params: { appId: this.$route.params.appId } });
    },
    async load() {
      const { appId, requestId } = this.$route.params;
      this.loading = true;
      this.error = null;
      try {
        const request = await getConsentRequest(requestId);
        // Agreed since the list was loaded: the consent has everything, this page only the request
        const recordId = request.status === 'used' && await this.findRecordId(requestId);
        if (recordId) {
          this.$router.replace({ name: 'ConsentRecordDetails', params: { appId, recordId } }).catch(() => {});
          return;
        }
        this.request = request;
      } catch (error) {
        this.error = error;
      } finally {
        this.loading = false;
      }
    },
    async findRecordId(requestId) {
      if (!this.$can('CAVACH_API', 'READ_CONSENT_RECORD')) return null;
      const { data } = await listConsentRequests({ search: requestId, page: 1, limit: 1 });
      return data.length ? data[0].recordId : null;
    },
  },
};
</script>

<style src="../../assets/css/consent.css"></style>
