<template>
  <span class="cst-pill" :class="`is-${proof.tone}`"><v-icon>{{ proof.icon }}</v-icon>{{ proof.label }}</span>
</template>

<script>
import { proofStatus } from '../../utils/consentFormat';

export default {
  name: 'ProofPill',
  props: {
    // anchored | pending | failed
    status: { type: String, required: true },
  },
  computed: {
    proof() {
      return proofStatus(this.status);
    },
  },
};
</script>
