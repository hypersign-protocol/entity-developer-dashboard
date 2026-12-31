<template>
  <!-- Icon beside a notice field's label: hover, focus or tap it to see where the law asks for the field -->
  <button v-b-tooltip.hover.focus.top="{ title: text, boundary: 'scrollParent', customClass: 'law-hint-tooltip' }" type="button" class="law-hint" :aria-label="`Law: ${text}`" @click.prevent>
    <v-icon>mdi-scale-balance</v-icon>
  </button>
</template>

<script>
export default {
  name: 'NoticeLawHint',
  props: {
    // One of the fields in utils/consentNoticeFields.js, with a `law`
    field: { type: Object, required: true },
  },
  computed: {
    text() {
      return `${this.field.inLaw === false ? 'Not required in a notice by law. ' : ''}${this.field.law}`;
    },
  },
};
</script>

<style scoped>
.law-hint { display: inline-flex; width: 22px; height: 18px; align-items: center; justify-content: center; margin-left: 2px; padding: 0; border: 0; border-radius: 4px; background: transparent; vertical-align: middle; }
.law-hint .v-icon { color: #8793a5; font-size: 14px; }
.law-hint:hover .v-icon, .law-hint:focus .v-icon { color: #2563dc; }
.law-hint:focus { outline: none; }
.law-hint:focus-visible { box-shadow: 0 0 0 2px rgba(47, 111, 236, .3); }
</style>

<style>
/* Drawn at the end of the page, outside this component */
.law-hint-tooltip .tooltip-inner { max-width: 280px; padding: 8px 11px; font-size: 12px; line-height: 1.5; text-align: left; }
</style>
