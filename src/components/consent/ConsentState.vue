<template>
  <!-- What a consent page shows before it has content: no permission, loading, or a failed load -->
  <AccessDenied v-if="denied" />
  <div v-else-if="error" class="cst-notice is-error" role="alert">
    <v-icon small>mdi-alert-circle-outline</v-icon>
    <div>
      <p>{{ error.message }}</p>
      <hf-buttons class="mt-2" name="Try again" size="sm" icon-class="mdi mdi-refresh" @executeAction="$emit('retry')" />
    </div>
  </div>
  <div v-else class="cst-loading" role="status">
    <b-spinner small variant="primary" aria-hidden="true" />
    <span>{{ loadingText }}</span>
  </div>
</template>

<script>
import AccessDenied from '../../views/AccessDenied.vue';

export default {
  name: 'ConsentState',
  components: { AccessDenied },
  props: {
    // The failed load, if there was one
    error: { type: Error, default: null },
    loadingText: { type: String, default: 'Loading…' },
  },
  computed: {
    denied() {
      return Boolean(this.error) && this.error.status === 403;
    },
  },
};
</script>
