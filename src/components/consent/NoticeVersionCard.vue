<template>
  <article class="version-card">
    <header class="version-head">
      <h2 class="cst-section-title">Version {{ version.version }}</h2>
      <span class="cst-pill" :class="`is-${status.tone}`">{{ status.label }}</span>
    </header>

    <dl class="version-facts">
      <div><dt>Published</dt><dd>{{ formatDate(version.publishedAt, utcOffset) }}</dd></div>
      <div><dt>Consents</dt><dd>{{ formatCount(version.consents) }}</dd></div>
      <div><dt>Language</dt><dd>{{ version.content.language }}</dd></div>
      <div class="full"><dt>What changed</dt><dd>{{ whatChanged }}</dd></div>
    </dl>

    <h3 class="version-purpose">{{ version.content.purpose }}</h3>
    <div class="version-text">
      <span class="version-text-label">Text shown to the user</span>
      <!-- Plain text with its own line breaks: this is the wording that was signed -->
      <p>{{ version.content.displayedText }}</p>
    </div>
  </article>
</template>

<script>
import { formatCount, formatDate, versionStatus } from '../../utils/consentFormat';

export default {
  name: 'NoticeVersionCard',
  props: {
    // One of `versions` from GET /consent/notices/{id}
    version: { type: Object, required: true },
    utcOffset: { type: String, required: true },
  },
  computed: {
    status() {
      return versionStatus(this.version);
    },
    whatChanged() {
      if (this.version.whatChanged) return this.version.whatChanged;
      return this.version.version === 1 ? 'First version' : 'Not noted';
    },
  },
  methods: { formatCount, formatDate },
};
</script>

<style scoped>
.version-card { display: flex; min-width: 0; flex-direction: column; padding: 24px 26px; border: 1px solid #d7e0ea; border-radius: 12px; background: #fff; }
.version-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.version-facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 16px; margin: 0 0 18px; }
.version-facts .full { grid-column: 1 / -1; }
.version-facts dt { color: #8793a5; font-size: 11px; font-weight: 600; }
.version-facts dd { margin: 1px 0 0; color: #263244; font-size: 13px; overflow-wrap: anywhere; }
.version-text { flex: 1 1 auto; padding: 16px 18px; border: 1px solid #e1e6ed; border-radius: 10px; background: #f8fafc; }
.version-text-label { color: #8793a5; font-size: 11px; font-weight: 600; }
.version-purpose { margin: 0 0 12px; color: #263244; font-size: 14px; font-weight: 700; line-height: 1.45; overflow-wrap: anywhere; }
.version-text p { max-height: 320px; margin: 6px 0 0; overflow-y: auto; color: #475467; font-size: 13px; line-height: 1.6; overflow-wrap: anywhere; white-space: pre-wrap; }
</style>
