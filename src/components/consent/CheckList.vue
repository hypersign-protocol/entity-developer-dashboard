<template>
  <ul class="checks">
    <li v-for="check in checks" :key="check.name">
      <span class="cst-pill" :class="`is-${tone(check.result)}`">{{ label(check.result) }}</span>
      <div>
        <strong class="cst-mono">{{ check.name }}</strong>
        <p v-if="check.detail">{{ check.detail }}</p>
      </div>
    </li>
  </ul>
</template>

<script>
const RESULTS = {
  passed: { label: 'Passed', tone: 'success' },
  failed: { label: 'Failed', tone: 'error' },
  warning: { label: 'Warning', tone: 'warning' },
  skipped: { label: 'Skipped', tone: 'neutral' },
};

export default {
  name: 'CheckList',
  props: {
    // [{ name, result, detail }] as the consent SDKs return them
    checks: { type: Array, required: true },
  },
  methods: {
    label(result) {
      return RESULTS[result] ? RESULTS[result].label : result;
    },
    tone(result) {
      return RESULTS[result] ? RESULTS[result].tone : 'neutral';
    },
  },
};
</script>

<style scoped>
.checks { margin: 0; padding: 0; list-style: none; }
.checks li { display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; border-bottom: 1px solid #eef2f6; }
.checks li:last-child { border-bottom: 0; }
.checks .cst-pill { flex: 0 0 72px; justify-content: center; }
.checks li > div { min-width: 0; }
.checks strong { color: #263244; }
.checks p { margin: 2px 0 0; color: #718198; font-size: 12px; line-height: 1.5; overflow-wrap: anywhere; }
</style>
