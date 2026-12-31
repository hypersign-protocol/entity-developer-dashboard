<template>
  <section class="cst-card">
    <button type="button" class="audit-toggle" :aria-expanded="String(open)" @click="open = !open">
      <span>
        <span class="cst-section-title">Audit Record</span>
        <span class="cst-section-text">{{ consent.recordId ? 'Every signed document behind this consent, exactly as stored.' : 'The signed documents so far, exactly as stored.' }}</span>
      </span>
      <v-icon>{{ open ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
    </button>

    <div v-if="open" class="audit-body">
      <div class="cst-tabs" role="tablist" aria-label="Audit documents">
        <button v-for="tab in tabs" :key="tab.key" type="button" role="tab" :aria-selected="String(activeKey === tab.key)" :class="{ active: activeKey === tab.key }" @click="select(tab.key)">{{ tab.label }}</button>
      </div>

      <template v-if="active.key === 'report'">
        <div v-if="consent.proofStatus !== 'anchored'" class="cst-notice is-muted mb-0">The full record is ready once the record is anchored.</div>
        <ConsentState v-else-if="!report" :error="reportError" loading-text="Loading the full record…" @retry="loadReport" />
      </template>
      <div v-else-if="!active.json" class="cst-notice is-muted mb-0">This document does not exist yet.</div>

      <template v-if="active.json">
        <div :class="{ 'audit-split': active.shownText }">
          <dl v-if="active.fields.length" class="audit-fields">
            <div v-for="field in active.fields" :key="field.label">
              <dt>{{ field.label }}</dt>
              <dd v-if="field.short"><CopyId :value="field.value" :label="field.label" /></dd>
              <dd v-else :class="{ 'cst-mono': field.mono }">{{ field.value }}</dd>
            </div>
          </dl>
          <section v-if="active.shownText" class="shown-text">
            <h3>Text shown to the user</h3>
            <p>{{ active.shownText }}</p>
          </section>
        </div>
        <CheckList v-if="active.checks && active.checks.length" class="mb-3" :checks="active.checks" />

        <div class="json-head">
          <h3>JSON data</h3>
          <hf-buttons name="Copy" size="sm" icon-class="mdi mdi-content-copy" @executeAction="copyToClip(json, `${active.label} JSON`)" />
        </div>
        <pre class="json" tabindex="0" :aria-label="`${active.label} JSON`">{{ json }}</pre>
      </template>
    </div>
  </section>
</template>

<script>
import UtilsMixin from '../../mixins/utils';
import CheckList from './CheckList.vue';
import CopyId from './CopyId.vue';
import ConsentState from './ConsentState.vue';
import { getConsentReport } from '../../utils/consentApi';
import { auditTabs } from '../../utils/consentEvidence';

export default {
  name: 'AuditRecord',
  components: { CheckList, ConsentState, CopyId },
  mixins: [UtilsMixin],
  props: {
    // A consent, or requestAsConsent(): that has no recordId, and only the request's documents
    consent: { type: Object, required: true },
  },
  data() {
    return { activeKey: 'notice', open: true, report: null, reportError: null };
  },
  computed: {
    tabs() {
      if (!this.consent.recordId) return auditTabs(this.consent).filter(tab => tab.json);
      return [...auditTabs(this.consent), { key: 'report', label: 'Record', json: this.report, fields: [] }];
    },
    active() {
      return this.tabs.find(tab => tab.key === this.activeKey);
    },
    json() {
      return JSON.stringify(this.active.json, null, 2);
    },
  },
  methods: {
    select(key) {
      this.activeKey = key;
      if (key === 'report' && !this.report && this.consent.proofStatus === 'anchored') this.loadReport();
    },
    async loadReport() {
      this.reportError = null;
      try {
        this.report = await getConsentReport(this.consent.recordId);
      } catch (error) {
        this.reportError = error;
      }
    },
  },
};
</script>

<style scoped>
.audit-toggle { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: 16px; padding: 0; border: 0; background: transparent; text-align: left; }
.audit-toggle span span { display: block; }
.audit-body { margin-top: 20px; }
.audit-body .cst-tabs { margin-bottom: 18px; }
.audit-fields { margin: 0 0 20px; }
.audit-fields > div { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 12px; padding: 9px 0; border-bottom: 1px solid #eef2f6; font-size: 13px; }
.audit-fields dt { color: #718198; font-weight: 500; }
.audit-fields dd { margin: 0; color: #263244; overflow-wrap: anywhere; white-space: pre-wrap; }
.audit-split { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 0 28px; }
.audit-split .audit-fields > div { grid-template-columns: 130px minmax(0, 1fr); }
.shown-text { margin-bottom: 20px; padding: 18px 20px; border: 1px solid #e1e6ed; border-radius: 10px; background: #f8fafc; }
.shown-text h3 { margin: 0 0 10px; color: #263244; font-size: 13px; font-weight: 700; }
.shown-text p { margin: 0; color: #344054; font-size: 13px; line-height: 1.6; overflow-wrap: anywhere; white-space: pre-wrap; }
.json-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.json-head h3 { margin: 0; color: #263244; font-size: 13px; font-weight: 700; }
.json { max-height: 420px; margin: 0; padding: 16px; overflow: auto; border: 1px solid #e1e6ed; border-radius: 10px; background: #f8fafc; color: #344054; font-size: 12px; line-height: 1.55; }
@media (max-width: 900px) {
  .audit-split { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 650px) {
  .audit-fields > div, .audit-split .audit-fields > div { grid-template-columns: 1fr; gap: 2px; }
}
</style>
