<template>
  <hf-pop-up :value="value" size="lg" icon="mdi-shield-search" title="What an auditor sees" description="The stored evidence, checked again now against the blockchain." @input="$emit('input', $event)">
    <div v-if="loading" class="cst-loading" role="status">
      <b-spinner small variant="primary" aria-hidden="true" /><span>Checking the evidence…</span>
    </div>
    <div v-else-if="error" class="cst-notice is-error mb-0" role="alert">
      <v-icon small>mdi-alert-circle-outline</v-icon>
      <div>
        <p>{{ error.message }}</p>
        <hf-buttons class="mt-2" name="Try again" size="sm" icon-class="mdi mdi-refresh" @executeAction="check" />
      </div>
    </div>
    <template v-else-if="report">
      <div class="audit-result" :class="verified ? 'is-verified' : 'is-failed'">
        <v-icon>{{ verified ? 'mdi-check-decagram-outline' : 'mdi-alert-decagram-outline' }}</v-icon>
        <div>
          <strong>{{ verified ? 'The record is verified' : 'The record did not verify' }}</strong>
          <p>{{ report.summary }}. Checked {{ formatDateTime(report.checkedAt, UTC, { seconds: true }) }} UTC.</p>
        </div>
      </div>

      <div v-if="report.notProven && report.notProven.length" class="audit-panel">
        <h3>What this does not prove</h3>
        <ul><li v-for="item in report.notProven" :key="item">{{ item }}</li></ul>
      </div>

      <div class="audit-panel">
        <h3>Checks</h3>
        <CheckList :checks="report.checks" />
      </div>
      <p class="hf-field-help">We ran this on our own blockchain node{{ report.node ? ` (${report.node})` : '' }}. For independent proof, an auditor runs the audit SDK on the exported record with a node of their choice.</p>
    </template>
  </hf-pop-up>
</template>

<script>
import HfPopUp from '../element/hfPopup.vue';
import CheckList from './CheckList.vue';
import { auditConsent } from '../../utils/consentApi';
import { formatDateTime, UTC } from '../../utils/consentFormat';

export default {
  name: 'AuditCheckPopup',
  components: { CheckList, HfPopUp },
  props: {
    // v-model: open or closed. Opening it runs the check
    value: { type: Boolean, default: false },
    recordId: { type: String, required: true },
  },
  data() {
    return { UTC, error: null, loading: false, report: null };
  },
  computed: {
    verified() {
      return this.report.result === 'verified';
    },
  },
  watch: {
    value(open) {
      if (open && !this.loading) this.check();
    },
  },
  methods: {
    formatDateTime,
    async check() {
      this.loading = true;
      this.error = null;
      this.report = null;
      try {
        this.report = await auditConsent(this.recordId);
      } catch (error) {
        this.error = error;
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped>
.audit-result { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 16px; padding: 14px 16px; border: 1px solid; border-radius: 10px; }
.audit-result .v-icon { color: inherit; }
.audit-result strong { font-size: 14px; }
.audit-result p { margin: 2px 0 0; font-size: 12px; line-height: 1.5; }
.audit-result.is-verified { border-color: #b7e2cb; background: #eaf8f0; color: #218459; }
.audit-result.is-failed { border-color: #fecdca; background: #fef3f2; color: #b42318; }
.audit-panel { margin-bottom: 16px; padding: 16px 18px; border: 1px solid #e1e6ed; border-radius: 10px; background: #fff; }
.audit-panel h3 { margin: 0 0 6px; color: #263244; font-size: 13px; font-weight: 700; }
.audit-panel ul:not(.checks) { margin: 0; padding-left: 18px; color: #475467; font-size: 12px; line-height: 1.6; }
</style>
