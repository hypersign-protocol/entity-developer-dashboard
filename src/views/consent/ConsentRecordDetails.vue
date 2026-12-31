<template>
  <div class="cst-page" :class="containerShift ? 'homeShift' : 'home'">
    <button type="button" class="cst-back" @click="goBack"><v-icon small>mdi-arrow-left</v-icon> Consents</button>

    <ConsentState v-if="!consent" :error="error" loading-text="Loading the consent…" @retry="load" />

    <template v-else>
      <header class="app-page-header">
        <div>
          <h1 class="app-page-title">{{ consent.reference || 'Consent' }}</h1>
          <p class="app-page-subtitle cst-id">
            <span class="cst-mono">{{ consent.recordId }}</span>
            <button type="button" class="cst-copy" aria-label="Copy consent ID" title="Copy consent ID" @click="copyToClip(consent.recordId, 'Consent ID')"><v-icon>mdi-content-copy</v-icon></button>
            <ProofPill :status="consent.proofStatus" />
          </p>
        </div>
        <div class="cst-actions">
          <hf-buttons v-if="!anchored" name="Refresh" icon-class="mdi mdi-refresh" :disabled="loading" @executeAction="load" />
          <hf-buttons name="See what an auditor sees" icon-class="mdi mdi-shield-search" :disabled="!anchored" :title="anchored ? undefined : notReady" @executeAction="auditOpen = true" />
          <hf-buttons :name="exporting ? 'Exporting…' : 'Export record'" variant="primary" icon-class="mdi mdi-download" :disabled="!anchored || exporting" :title="anchored ? undefined : notReady" @executeAction="exportReport" />
        </div>
      </header>

      <div v-if="error" class="cst-notice is-error" role="alert"><p>{{ error.message }}</p></div>
      <div v-if="!anchored" class="cst-notice is-warning">
        <v-icon small>mdi-clock-outline</v-icon>
        <p>{{ consent.proofStatus === 'failed'
          ? 'The consent is saved, but writing its fingerprint to the blockchain failed. Send the same agreement to the verify API again to retry it.'
          : 'The consent is saved. Its fingerprint is on the way to the blockchain, which usually takes under a minute. You can export the record after that.' }}</p>
      </div>

      <section class="cst-card">
        <dl class="cst-facts">
          <div><dt>Decision</dt><dd>{{ decision }}</dd></div>
          <div class="wide"><dt>Purpose</dt><dd>{{ consent.purpose }}</dd></div>
          <div><dt>Notice</dt><dd>Version {{ consent.noticeVersion }}<span class="cst-mono cst-muted cst-facts-id">{{ consent.noticeId }}</span></dd></div>
          <div><dt>{{ consent.referenceLabel || 'Reference' }}</dt><dd>{{ consent.reference || 'None' }}</dd></div>
        </dl>
      </section>

      <ConsentTimeline :steps="timelineSteps(consent)" :conclusion="timelineConclusion(consent)" />
      <AuditRecord :consent="consent" />
      <AuditCheckPopup v-model="auditOpen" :record-id="consent.recordId" />
    </template>
  </div>
</template>

<script>
import { mapMutations, mapState } from 'vuex';
import UtilsMixin from '../../mixins/utils';
import AuditCheckPopup from '../../components/consent/AuditCheckPopup.vue';
import AuditRecord from '../../components/consent/AuditRecord.vue';
import ConsentState from '../../components/consent/ConsentState.vue';
import ConsentTimeline from '../../components/consent/ConsentTimeline.vue';
import ProofPill from '../../components/consent/ProofPill.vue';
import { getConsent, getConsentReport } from '../../utils/consentApi';
import { timelineConclusion, timelineSteps } from '../../utils/consentEvidence';

export default {
  name: 'ConsentRecordDetails',
  components: { AuditCheckPopup, AuditRecord, ConsentState, ConsentTimeline, ProofPill },
  mixins: [UtilsMixin],
  data() {
    return {
      notReady: 'Ready once the record is anchored',
      consent: null,
      error: null,
      loading: false,
      exporting: false,
      auditOpen: false,
      cameFromList: false,
    };
  },
  computed: {
    ...mapState({ containerShift: state => state.playgroundStore.containerShift }),
    anchored() {
      return this.consent.proofStatus === 'anchored';
    },
    decision() {
      const decision = this.consent.decision || '';
      return decision.charAt(0).toUpperCase() + decision.slice(1);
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
    timelineConclusion,
    timelineSteps,
    // Back in history keeps the list's filters
    goBack() {
      if (this.cameFromList) this.$router.back();
      else this.$router.push({ name: 'ConsentRecords', params: { appId: this.$route.params.appId } });
    },
    async load() {
      this.loading = true;
      this.error = null;
      try {
        this.consent = await getConsent(this.$route.params.recordId);
      } catch (error) {
        this.error = error;
      } finally {
        this.loading = false;
      }
    },
    async exportReport() {
      if (this.exporting) return;
      this.exporting = true;
      try {
        const report = await getConsentReport(this.consent.recordId);
        const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `consent-record-${this.consent.recordId}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (error) {
        this.notifyErr(error.message);
      } finally {
        this.exporting = false;
      }
    },
  },
};
</script>

<style src="../../assets/css/consent.css"></style>
