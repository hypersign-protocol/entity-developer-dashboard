<template>
  <div class="cst-table-wrap">
    <table class="cst-table">
      <thead>
        <tr>
          <th scope="col">Reference</th>
          <th scope="col">Request ID</th>
          <th scope="col">Asked ({{ zone }})</th>
          <th scope="col">Notice</th>
          <th scope="col">Status</th>
          <th scope="col">Proof</th>
          <th scope="col" aria-label="Details"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="{ request, status, note, notice, link } in rows" :key="request.requestId">
          <td>
            <router-link v-if="request.reference" :to="link" class="request-link">{{ request.reference }}</router-link>
            <span v-else class="cst-muted">No reference</span>
          </td>
          <td class="is-line">
            <span class="cst-mono" :title="request.requestId">{{ shortId(request.requestId) }}</span>
            <button type="button" class="cst-copy" :aria-label="`Copy request ID ${request.requestId}`" title="Copy request ID" @click="copyToClip(request.requestId, 'Request ID')">
              <v-icon>mdi-content-copy</v-icon>
            </button>
          </td>
          <td class="is-line">{{ formatDateTime(request.createdAt, utcOffset) }}</td>
          <td>
            <span class="request-notice" :title="notice">{{ notice }}</span>
            <span class="cst-muted">Version {{ request.noticeVersion }}</span>
          </td>
          <td>
            <span class="cst-pill" :class="`is-${status.tone}`"><v-icon>{{ status.icon }}</v-icon>{{ status.label }}</span>
            <span class="request-note cst-muted">{{ note }}</span>
          </td>
          <td>
            <ProofPill v-if="request.proofStatus" :status="request.proofStatus" />
            <span v-else class="cst-muted">-</span>
          </td>
          <td class="is-line"><router-link :to="link" class="request-link">View details</router-link></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script>
import UtilsMixin from '../../mixins/utils';
import ProofPill from './ProofPill.vue';
import { formatDateTime, requestStatus, requestStatusNote, shortId, zoneLabel } from '../../utils/consentFormat';

export default {
  name: 'RequestTable',
  components: { ProofPill },
  mixins: [UtilsMixin],
  props: {
    requests: { type: Array, required: true },
    // From listAllNotices(), to show a purpose instead of a notice ID. May be empty
    notices: { type: Array, default: () => [] },
    utcOffset: { type: String, required: true },
  },
  computed: {
    zone() {
      return zoneLabel(this.utcOffset);
    },
    rows() {
      return this.requests.map(request => ({
        request,
        status: requestStatus(request),
        note: requestStatusNote(request, this.utcOffset),
        notice: this.noticePurpose(request),
        link: this.detailsRoute(request),
      }));
    },
  },
  methods: {
    formatDateTime,
    shortId,
    noticePurpose({ noticeId }) {
      const notice = this.notices.find(item => item.noticeId === noticeId);
      return notice ? notice.purpose : noticeId;
    },
    // The consent, or what there is of the request so far
    detailsRoute({ recordId, requestId }) {
      const { appId } = this.$route.params;
      return recordId && this.$can('CAVACH_API', 'READ_CONSENT_RECORD')
        ? { name: 'ConsentRecordDetails', params: { appId, recordId } }
        : { name: 'ConsentRequestDetails', params: { appId, requestId } };
    },
  },
};
</script>

<style scoped>
.request-link { color: #2563dc; font-weight: 600; overflow-wrap: anywhere; }
.is-line { white-space: nowrap; }
.request-notice { display: block; max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.request-note { display: block; margin-top: 3px; font-size: 11px; }
</style>
