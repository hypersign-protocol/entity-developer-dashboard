<template>
  <div class="cst-page" :class="containerShift ? 'homeShift' : 'home'">
    <header class="app-page-header">
      <div>
        <h1 class="app-page-title">Consent dashboard</h1>
        <p class="app-page-subtitle">{{ heading }}</p>
      </div>
    </header>

    <div class="cst-filters">
      <label class="hf-field">
        <span>Period</span>
        <select v-model="preset" class="hf-input" @change="applyPreset">
          <option v-for="days in PRESETS" :key="days" :value="days">Last {{ days }} days</option>
          <option :value="0">Choose dates</option>
        </select>
      </label>
      <template v-if="!preset">
        <label class="hf-field" :class="{ invalid: periodProblem }"><span>From</span><input v-model="period.from" class="hf-input" type="date" :max="period.to" @change="load" /></label>
        <label class="hf-field" :class="{ invalid: periodProblem }"><span>To</span><input v-model="period.to" class="hf-input" type="date" :min="period.from" @change="load" /></label>
      </template>
      <label class="hf-field wide">
        <span>Notice</span>
        <select v-model="noticeId" class="hf-input" @change="load">
          <option value="">All notices</option>
          <option v-for="notice in notices" :key="notice.noticeId" :value="notice.noticeId">{{ noticeLabel(notice) }}</option>
        </select>
      </label>
    </div>
    <p v-if="periodProblem" class="hf-field-error" role="alert">{{ periodProblem }}</p>

    <ConsentState v-if="!shown || error" :error="error" loading-text="Loading your consent figures…" @retry="load" />

    <div v-else :class="{ 'cst-refreshing': loading }">
      <div class="tiles">
        <article v-for="tile in tiles" :key="tile.label" class="tile">
          <span class="tile-label">{{ tile.label }}</span>
          <strong>{{ tile.value }}</strong>
          <template v-for="line in tile.lines">
            <router-link v-if="line.status && canList" :key="line.text" :to="listRoute(line.status)" class="tile-note tile-link" :class="{ 'is-problem': line.problem }">{{ line.text }}</router-link>
            <span v-else :key="line.text" class="tile-note" :class="{ 'is-problem': line.problem }">{{ line.text }}</span>
          </template>
        </article>
      </div>

      <ConsentDailyChart :stats="shown.stats" :latest-version="shown.latestVersion" />

      <section v-if="canList" class="cst-card">
        <div class="cst-section-head">
          <div>
            <h2 class="cst-section-title">Latest requests</h2>
            <p class="cst-section-text">The newest in this period.</p>
          </div>
          <hf-buttons name="See all" size="sm" icon-class="mdi mdi-chevron-right" @executeAction="$router.push(listRoute())" />
        </div>
        <RequestTable v-if="shown.latest.length" :requests="shown.latest" :notices="notices" :utc-offset="utcOffset" />
        <p v-else class="cst-notice is-muted mb-0">Nobody was asked in this period.</p>
      </section>
    </div>
  </div>
</template>

<script>
import { mapMutations, mapState } from 'vuex';
import ConsentDailyChart from '../../components/consent/ConsentDailyChart.vue';
import ConsentState from '../../components/consent/ConsentState.vue';
import RequestTable from '../../components/consent/RequestTable.vue';
import { getConsentStats, listAllNotices, listConsentRequests } from '../../utils/consentApi';
import { browserUtcOffset, formatCount, formatDay, lastDays, noticeLabel, percent, periodProblem, zoneLabel } from '../../utils/consentFormat';

const LATEST = 5;

export default {
  name: 'ConsentDashboard',
  components: { ConsentDailyChart, ConsentState, RequestTable },
  data() {
    const utcOffset = browserUtcOffset();
    return {
      PRESETS: [7, 30, 90],
      utcOffset,
      preset: 30,
      period: lastDays(30, utcOffset),
      noticeId: '',
      notices: [],
      // What is on screen: figures, latest requests and the notice they are for, loaded together
      shown: null,
      loading: false,
      error: null,
      loadId: 0,
    };
  },
  computed: {
    ...mapState({ containerShift: state => state.playgroundStore.containerShift }),
    // Opening the list needs a permission of its own
    canList() {
      return this.$can('CAVACH_API', 'READ_CONSENT_REQUEST');
    },
    periodProblem() {
      return periodProblem(this.period);
    },
    selectedNotice() {
      return this.notices.find(notice => notice.noticeId === this.noticeId);
    },
    heading() {
      const subject = this.selectedNotice ? this.selectedNotice.purpose : 'All notices';
      if (this.periodProblem) return subject;
      return `${subject} · ${formatDay(this.period.from)} to ${formatDay(this.period.to)}, ${zoneLabel(this.utcOffset)}`;
    },
    tiles() {
      const { requests, records } = this.shown.stats;
      const recorded = records.anchored + records.pending + records.failed;
      return [
        { label: 'Asked', value: formatCount(requests.asked), lines: [{ text: `${formatCount(requests.open)} waiting for the user`, status: requests.open && 'open' }] },
        { label: 'Agreed', value: percent(requests.agreed, requests.asked), lines: [{ text: `${formatCount(requests.agreed)} of ${formatCount(requests.asked)} requests`, status: requests.agreed && 'used' }] },
        { label: 'Not agreed', value: percent(requests.expired, requests.asked), lines: [{ text: `${formatCount(requests.expired)} expired`, status: requests.expired && 'expired' }] },
        {
          label: 'Fully anchored',
          value: formatCount(records.anchored),
          lines: [
            records.pending
              ? { text: `${formatCount(records.pending)} waiting for the blockchain`, status: 'proof-pending' }
              : { text: `of ${formatCount(recorded)} recorded` },
            ...(records.failed ? [{ text: `${formatCount(records.failed)} failed`, status: 'proof-failed', problem: true }] : []),
          ],
        },
      ];
    },
  },
  async created() {
    this.updateSideNavStatus(true);
    // The picker decides what to load first: with one notice, show that one split by version
    await this.loadNotices();
    if (this.notices.length === 1) this.noticeId = this.notices[0].noticeId;
    this.load();
  },
  methods: {
    ...mapMutations('playgroundStore', ['updateSideNavStatus']),
    noticeLabel,
    async loadNotices() {
      if (!this.$can('CAVACH_API', 'READ_CONSENT_NOTICE')) return;
      this.notices = await listAllNotices().catch(() => []);
    },
    applyPreset() {
      if (!this.preset) return;
      this.period = lastDays(this.preset, this.utcOffset);
      this.load();
    },
    async load() {
      if (this.periodProblem) return;
      const loadId = ++this.loadId;
      const query = { ...this.period, utcOffset: this.utcOffset, noticeId: this.noticeId };
      const latestVersion = this.selectedNotice ? this.selectedNotice.latestVersion : 0;
      this.loading = true;
      this.error = null;
      try {
        const [stats, latest] = await Promise.all([
          getConsentStats(query),
          this.canList ? listConsentRequests({ ...query, page: 1, limit: LATEST }) : { data: [] },
        ]);
        if (loadId === this.loadId) this.shown = { stats, latest: latest.data, latestVersion };
      } catch (error) {
        if (loadId === this.loadId) this.error = error;
      } finally {
        if (loadId === this.loadId) this.loading = false;
      }
    },
    // The list for the notice and period of the figures on this page
    listRoute(status) {
      const query = { ...this.period, ...(this.noticeId && { noticeId: this.noticeId }), ...(status && { status }) };
      return { name: 'ConsentRecords', params: { appId: this.$route.params.appId }, query };
    },
  },
};
</script>

<style src="../../assets/css/consent.css"></style>
<style scoped>
.tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-bottom: 20px; }
.tile { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; padding: 18px 20px; border: 1px solid #d7e0ea; border-radius: 12px; background: #fff; }
.tile-label { color: #718198; font-size: 12px; font-weight: 600; }
.tile strong { color: #263244; font-size: 26px; font-weight: 700; letter-spacing: -.02em; line-height: 1.25; }
.tile-note { color: #8793a5; font-size: 12px; }
.tile-link { color: #2563dc; font-weight: 600; }
.tile-note.is-problem { color: #b42318; font-weight: 600; }
@media (max-width: 900px) { .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 480px) { .tiles { grid-template-columns: 1fr; } }
</style>
