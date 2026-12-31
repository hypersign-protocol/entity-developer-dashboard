<template>
  <span class="copy-id">
    <span class="cst-mono" :title="value">{{ shortId(value, 14, 6) }}</span>
    <button type="button" class="cst-copy" :aria-label="`Copy ${label} ${value}`" :title="`Copy ${label}`" @click="copyToClip(value, label)"><v-icon>mdi-content-copy</v-icon></button>
  </span>
</template>

<script>
import UtilsMixin from '../../mixins/utils';
import { shortId } from '../../utils/consentFormat';

// A long ID, shortened, with a button that copies all of it
export default {
  name: 'CopyId',
  mixins: [UtilsMixin],
  props: {
    value: { type: String, required: true },
    label: { type: String, required: true },
  },
  methods: { shortId },
};
</script>

<style scoped>
.copy-id { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
</style>
