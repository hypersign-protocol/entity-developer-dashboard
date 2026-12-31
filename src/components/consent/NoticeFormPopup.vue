<template>
  <hf-pop-up
    :value="value"
    size="lg"
    icon="mdi-file-document-edit-outline"
    :title="isNewVersion ? `Publish version ${version.version + 1}` : 'Create notice'"
    :description="isNewVersion ? 'New requests will show this version. Consents already given keep the version the user saw.' : 'Publishing signs the notice. After that it can only be replaced by a new version.'"
    @input="$emit('input', $event)"
    @hide="keepOpenWhileSaving"
  >
    <form id="consent-notice-form" novalidate @submit.prevent="submit">
      <div v-if="messages.length" ref="messages" class="cst-notice is-error" role="alert">
        <v-icon small>mdi-alert-circle-outline</v-icon>
        <div><p v-for="message in messages" :key="message">{{ message }}</p></div>
      </div>

      <p class="law-note"><v-icon>mdi-scale-balance</v-icon> shows where India's Digital Personal Data Protection Act, 2023 (Act) or its 2025 Rules ask for a field. It is a guide, not legal advice.</p>

      <div class="hf-field-grid">
        <label v-for="field in fields" :key="field.name" class="hf-field" :class="{ full: field.rows, invalid: problems[field.name] }">
          <span>{{ field.label }}<span v-if="field.optional" class="hf-optional"> (optional)</span><NoticeLawHint v-if="field.law" :field="field" /></span>
          <small class="field-help">{{ field.help }}</small>
          <textarea v-if="field.rows" v-model="form[field.name]" class="hf-input" :rows="field.rows" :name="field.name" :placeholder="field.placeholder" :disabled="saving" />
          <input v-else v-model="form[field.name]" class="hf-input" type="text" :name="field.name" :placeholder="field.placeholder" :disabled="saving" />
          <small v-if="problems[field.name]" class="hf-field-error">{{ problems[field.name] }}</small>
        </label>

        <div class="hf-field full" :class="{ invalid: problems.displayedText }">
          <div class="text-head">
            <span><label for="consent-displayed-text" class="hf-label">{{ DISPLAYED_TEXT_FIELD.label }}</label><NoticeLawHint :field="DISPLAYED_TEXT_FIELD" /></span>
            <hf-buttons name="Write from the fields above" size="sm" variant="ghost" icon-class="mdi mdi-auto-fix" :disabled="saving" @executeAction="composeText" />
          </div>
          <small class="field-help">{{ DISPLAYED_TEXT_FIELD.help }}</small>
          <textarea id="consent-displayed-text" v-model="form.displayedText" class="hf-input" rows="10" name="displayedText" :disabled="saving" />
          <small v-if="problems.displayedText" class="hf-field-error">{{ problems.displayedText }}</small>
        </div>
      </div>

      <div v-if="textLooksOld" class="cst-notice is-warning mt-3 mb-0">
        <v-icon small>mdi-alert-outline</v-icon>
        <p>You changed other fields but not the text shown to the user. Check that it still says the same.</p>
      </div>
    </form>

    <template #footer>
      <hf-buttons name="Cancel" :disabled="saving" @executeAction="$emit('input', false)" />
      <hf-buttons :name="saving ? 'Publishing…' : 'Publish'" variant="primary" :disabled="saving" @executeAction="submit" />
    </template>
  </hf-pop-up>
</template>

<script>
import HfPopUp from '../element/hfPopup.vue';
import NoticeLawHint from './NoticeLawHint.vue';
import { createNotice, publishNoticeVersion } from '../../utils/consentApi';
import { composeNoticeText, emptyNoticeForm, noticeProblems, toNoticeBody, toNoticeForm } from '../../utils/consentFormat';
import { DISPLAYED_TEXT_FIELD, NOTICE_FIELDS, WHAT_CHANGED_FIELD } from '../../utils/consentNoticeFields';

export default {
  name: 'NoticeFormPopup',
  components: { HfPopUp, NoticeLawHint },
  props: {
    // v-model: open or closed
    value: { type: Boolean, default: false },
    // The version to replace. Leave out to create a new notice
    version: { type: Object, default: null },
    // Company details to start a new notice with, from noticeCompany(). They may arrive after opening
    company: { type: Object, default: null },
  },
  data() {
    return { DISPLAYED_TEXT_FIELD, form: emptyNoticeForm(), messages: [], saving: false, submitted: false };
  },
  computed: {
    isNewVersion() {
      return Boolean(this.version);
    },
    fields() {
      return this.isNewVersion ? [WHAT_CHANGED_FIELD, ...NOTICE_FIELDS] : NOTICE_FIELDS;
    },
    problems() {
      return this.submitted ? noticeProblems(this.form) : {};
    },
    // Only the content counts: a new "what changed" note alone is not a new version
    contentChanged() {
      return !this.isNewVersion || this.contentOf(this.form) !== this.contentOf(toNoticeForm(this.version.content));
    },
    textLooksOld() {
      return this.isNewVersion && this.contentChanged && this.form.displayedText === this.version.content.displayedText;
    },
  },
  watch: {
    value: {
      immediate: true,
      handler(open) {
        if (open) this.reset();
      },
    },
    // Late details replace what the form started with, but never what someone typed
    company(company, previous) {
      if (!this.value || this.isNewVersion) return;
      const started = this.startingForm(previous);
      const next = this.startingForm(company);
      Object.keys(next).forEach(field => {
        if (this.form[field] === started[field]) this.form[field] = next[field];
      });
    },
  },
  methods: {
    reset() {
      this.form = this.isNewVersion ? toNoticeForm(this.version.content) : this.startingForm(this.company);
      this.messages = [];
      this.submitted = false;
    },
    startingForm(company) {
      const { name = '', domain = '', contact = '' } = company || {};
      return { ...emptyNoticeForm(), companyName: name, domain, contact };
    },
    contentOf(form) {
      return JSON.stringify(toNoticeBody({ ...form, whatChanged: '' }));
    },
    composeText() {
      this.form.displayedText = composeNoticeText(this.form);
    },
    keepOpenWhileSaving(event) {
      if (this.saving) event.preventDefault();
    },
    async submit() {
      if (this.saving) return;
      this.submitted = true;
      this.messages = [];
      if (Object.keys(this.problems).length) return this.showMessages(['Some fields need your attention.']);
      if (!this.contentChanged) return this.showMessages(['Nothing in the notice has changed yet.']);

      this.saving = true;
      try {
        const body = toNoticeBody(this.form);
        const notice = this.isNewVersion
          ? await publishNoticeVersion(this.version.noticeId, body)
          : await createNotice(body);
        this.saving = false;
        this.$emit('input', false);
        this.$emit('published', notice);
      } catch (error) {
        this.showMessages(error.messages || [error.message]);
      } finally {
        this.saving = false;
      }
    },
    async showMessages(messages) {
      this.messages = messages;
      await this.$nextTick();
      if (this.$refs.messages) this.$refs.messages.scrollIntoView({ block: 'nearest' });
    },
  },
};
</script>

<style scoped>
.law-note { margin: 0 0 16px; color: #718198; font-size: 12px; line-height: 1.5; }
.law-note .v-icon { color: #8793a5; font-size: 14px; vertical-align: -1px; }
.field-help { color: #718198; font-size: 12px; line-height: 1.5; }
.hf-field-grid { gap: 20px 16px; }
/* Fields side by side have help of different lengths: keep their inputs in line */
.hf-field:not(.full) > .hf-input { margin-top: auto; }
.text-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.text-head .hf-label { margin: 0; }
</style>
