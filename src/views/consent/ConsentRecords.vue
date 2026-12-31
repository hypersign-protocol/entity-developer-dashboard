<template>
  <div class="cst-page" :class="containerShift ? 'homeShift' : 'home'">
    <header class="app-page-header">
      <div>
        <h1 class="app-page-title">Consents</h1>
        <p class="app-page-subtitle">Everyone you asked for consent, and what came of it. We do not hold names: match the reference to your own system.</p>
      </div>
    </header>

    <form class="cst-filters" @submit.prevent="setFilters({ search: searchText.trim() })">
      <label class="hf-field wide">
        <span>Search</span>
        <input v-model="searchText" class="hf-input" type="search" placeholder="Exact reference, request ID or consent ID" @search="setFilters({ search: searchText.trim() })" />
      </label>
      <label class="hf-field">
        <span>Notice</span>
        <select class="hf-input" :value="filters.noticeId" @change="setFilters({ noticeId: $event.target.value, noticeVersion: '' })">
          <option value="">All notices</option>
          <option v-for="notice in notices" :key="notice.noticeId" :value="notice.noticeId">{{ noticeLabel(notice) }}</option>
        </select>
      </label>
      <label class="hf-field">
        <span>Version</span>
        <select class="hf-input" :value="filters.noticeVersion" :disabled="!selectedNotice" @change="setFilters({ noticeVersion: $event.target.value })">
          <option value="">All versions</option>
          <option v-for="version in versions" :key="version" :value="String(version)">Version {{ version }}</option>
        </select>
      </label>
      <label class="hf-field">
        <span>Status</span>
        <select class="hf-input" :value="filters.status" @change="setFilters({ status: $event.target.value })">
          <option value="">All</option>
          <option v-for="filter in REQUEST_FILTERS" :key="filter.value" :value="filter.value">{{ filter.label }}</option>
        </select>
      </label>
      <label class="hf-field date"><span>Asked from</span><input class="hf-input" type="date" :value="filters.from" :max="filters.to" @change="setFilters({ from: $event.target.value })" /></label>
      <label class="hf-field date"><span>Asked to</span><input class="hf-input" type="date" :value="filters.to" :min="filters.from" @change="setFilters({ to: $event.target.value })" /></label>
      <hf-buttons name="Search" icon-class="mdi mdi-magnify" @executeAction="setFilters({ search: searchText.trim() })" />
    </form>

    <ConsentState v-if="!page || error" :error="error" loading-text="Loading consents…" @retry="load()" />

    <template v-else>
      <empty-container v-if="!page.data.length && hasFilters" icon="mdi mdi-magnify-close" title="No matching requests" description="Search finds only an exact reference, request ID or consent ID.">
        <hf-buttons name="Clear filters" @executeAction="clearFilters" />
      </empty-container>
      <empty-container v-else-if="!page.data.length" icon="mdi mdi-file-sign" title="Nobody asked yet" description="A row appears here when your server creates a consent request. Its status changes when the user agrees or the time runs out." />

      <div v-else :class="{ 'cst-refreshing': loading }">
        <RequestTable :requests="page.data" :notices="notices" :utc-offset="utcOffset" />
        <div class="list-footer">
          <span>Showing {{ formatCount(firstRow) }} to {{ formatCount(lastRow) }} of {{ formatCount(page.totalCount) }}</span>
          <div class="cst-actions">
            <hf-buttons name="Previous" size="sm" icon-class="mdi mdi-chevron-left" :disabled="page.page <= 1" @executeAction="load(page.page - 1)" />
            <hf-buttons name="Next" size="sm" icon-class="mdi mdi-chevron-right" :disabled="lastRow >= page.totalCount" @executeAction="load(page.page + 1)" />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import { mapMutations, mapState } from 'vuex';
import ConsentState from '../../components/consent/ConsentState.vue';
import RequestTable from '../../components/consent/RequestTable.vue';
import { listAllNotices, listConsentRequests } from '../../utils/consentApi';
import { browserUtcOffset, formatCount, noticeLabel, REQUEST_FILTERS, requestFilterQuery } from '../../utils/consentFormat';

const PAGE_SIZE = 20;
const FILTERS = ['search', 'noticeId', 'noticeVersion', 'status', 'from', 'to'];

export default {
  name: 'ConsentRecords',
  components: { ConsentState, RequestTable },
  data() {
    return {
      REQUEST_FILTERS,
      utcOffset: browserUtcOffset(),
      searchText: this.$route.query.search || '',
      notices: [],
      page: null,
      loading: false,
      error: null,
      loadId: 0,
    };
  },
  computed: {
    ...mapState({ containerShift: state => state.playgroundStore.containerShift }),
    // The filters live in the URL, so they survive opening a consent and going back
    filters() {
      return FILTERS.reduce((all, name) => ({ ...all, [name]: String(this.$route.query[name] || '') }), {});
    },
    hasFilters() {
      return FILTERS.some(name => this.filters[name]);
    },
    selectedNotice() {
      return this.notices.find(notice => notice.noticeId === this.filters.noticeId);
    },
    versions() {
      return this.selectedNotice ? this.selectedNotice.versions : [];
    },
    firstRow() {
      return (this.page.page - 1) * PAGE_SIZE + 1;
    },
    lastRow() {
      return this.firstRow + this.page.data.length - 1;
    },
  },
  watch: {
    '$route.query'() {
      if (this.$route.name !== this.$options.name) return;
      this.searchText = this.filters.search;
      this.load();
    },
  },
  created() {
    this.updateSideNavStatus(true);
    this.loadNotices();
    this.load();
  },
  methods: {
    ...mapMutations('playgroundStore', ['updateSideNavStatus']),
    formatCount,
    noticeLabel,
    // Only names for the filter and the table: the list works without them
    async loadNotices() {
      if (!this.$can('CAVACH_API', 'READ_CONSENT_NOTICE')) return;
      this.notices = await listAllNotices().catch(() => []);
    },
    setFilters(changes) {
      const next = { ...this.filters, ...changes };
      if (FILTERS.every(name => next[name] === this.filters[name])) return;
      const query = FILTERS.filter(name => next[name]).reduce((all, name) => ({ ...all, [name]: next[name] }), {});
      // Enter fires both "search" and "submit" in some browsers: the second one is a duplicate
      this.$router.replace({ query }).catch(() => {});
    },
    clearFilters() {
      this.$router.replace({ query: {} });
    },
    async load(pageNumber = 1) {
      const loadId = ++this.loadId;
      this.loading = true;
      this.error = null;
      try {
        const { status, ...filters } = this.filters;
        const query = { ...filters, ...requestFilterQuery(status), utcOffset: this.utcOffset };
        const page = await listConsentRequests({ ...query, page: pageNumber, limit: PAGE_SIZE });
        // Only the newest load counts: filters may have changed since
        if (loadId !== this.loadId) return;
        this.page = page;
      } catch (error) {
        if (loadId === this.loadId) this.error = error;
      } finally {
        if (loadId === this.loadId) this.loading = false;
      }
    },
  },
};
</script>

<style src="../../assets/css/consent.css"></style>
<style scoped>
.list-footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding-top: 14px; color: #718198; font-size: 12px; }
/* Narrow enough for all filters and the button on one line, also with the side menu open */
@media (min-width: 651px) {
  .cst-filters .hf-field { flex: 0 1 130px; }
  .cst-filters .hf-field.date { flex-basis: 138px; }
  .cst-filters .hf-field.wide { flex: 1 1 200px; }
}
</style>
