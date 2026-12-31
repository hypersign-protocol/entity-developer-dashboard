<template>
  <div class="cst-page" :class="containerShift ? 'homeShift' : 'home'">
    <header class="app-page-header">
      <div>
        <h1 class="app-page-title">Notices</h1>
        <p class="app-page-subtitle">A published notice cannot be edited. Every consent stays linked to the version the user saw.</p>
      </div>
      <div v-if="canWrite && notices && notices.length" class="cst-actions">
        <hf-buttons name="Create notice" variant="primary" icon-class="mdi mdi-plus" @executeAction="openForm(null)" />
      </div>
    </header>

    <ConsentState v-if="!notices || error" :error="error" loading-text="Loading notices…" @retry="load(selectedId)" />

    <empty-container v-else-if="!notices.length" icon="mdi mdi-file-document-outline" title="No notices yet" description="A notice tells people why you need their data. Create one before you ask for consent.">
      <hf-buttons v-if="canWrite" name="Create notice" variant="primary" icon-class="mdi mdi-plus" @executeAction="openForm(null)" />
    </empty-container>

    <template v-else>
      <div class="cst-filters notice-bar">
        <label class="hf-field wide">
          <span>Notice</span>
          <select class="hf-input" :value="selectedId" @change="select($event.target.value)">
            <option v-for="notice in notices" :key="notice.noticeId" :value="notice.noticeId">{{ noticeLabel(notice) }}</option>
          </select>
        </label>
        <div v-if="notice && canWrite && !notice.archivedAt" class="cst-actions">
          <hf-buttons name="Publish new version" icon-class="mdi mdi-file-document-plus-outline" @executeAction="openForm(notice)" />
          <hf-buttons :name="removeLabel" variant="danger-outline" :icon-class="unused ? 'mdi mdi-trash-can-outline' : 'mdi mdi-archive-outline'" @executeAction="confirmRemove = true" />
        </div>
      </div>

      <template v-if="notice">
        <p class="notice-id">
          <span class="cst-muted">Notice ID, for your API calls</span>
          <span class="cst-mono">{{ notice.noticeId }}</span>
          <button type="button" class="cst-copy" aria-label="Copy notice ID" title="Copy notice ID" @click="copyToClip(notice.noticeId, 'Notice ID')"><v-icon>mdi-content-copy</v-icon></button>
        </p>
        <div v-if="notice.archivedAt" class="cst-notice is-muted">
          <v-icon small>mdi-archive-outline</v-icon>
          <p>Archived on {{ formatDate(notice.archivedAt, utcOffset) }}. It can't be used for new requests. Consents given with it are not affected.</p>
        </div>
        <div class="versions" :class="{ 'cst-refreshing': loadingNotice }">
          <NoticeVersionCard v-for="version in versions" :key="version.version" :version="version" :utc-offset="utcOffset" />
        </div>
      </template>
      <ConsentState v-else :error="noticeError" loading-text="Loading the notice…" @retry="loadNotice" />
    </template>

    <NoticeFormPopup v-model="formOpen" :version="formVersion" :company="company" @published="onPublished" />

    <hf-pop-up v-model="confirmRemove" :icon="unused ? 'mdi-trash-can-outline' : 'mdi-archive-outline'" :title="`${removeLabel} this notice?`" @hide="keepOpenWhileRemoving">
      <div v-if="removeError" class="cst-notice is-error" role="alert"><p>{{ removeError }}</p></div>
      <p class="mb-0">{{ removeText }}</p>
      <template #footer>
        <hf-buttons name="Cancel" :disabled="removing" @executeAction="confirmRemove = false" />
        <hf-buttons :name="removing ? 'Working…' : removeLabel" variant="danger" :disabled="removing" @executeAction="remove" />
      </template>
    </hf-pop-up>
  </div>
</template>

<script>
import { mapGetters, mapMutations, mapState } from 'vuex';
import UtilsMixin from '../../mixins/utils';
import HfPopUp from '../../components/element/hfPopup.vue';
import ConsentState from '../../components/consent/ConsentState.vue';
import NoticeFormPopup from '../../components/consent/NoticeFormPopup.vue';
import NoticeVersionCard from '../../components/consent/NoticeVersionCard.vue';
import { getNotice, listAllNotices, removeNotice } from '../../utils/consentApi';
import { browserUtcOffset, formatDate, noticeCompany, noticeLabel } from '../../utils/consentFormat';
import { getOnboarding } from '../../utils/onboardingApi';

export default {
  name: 'ConsentNotices',
  components: { ConsentState, HfPopUp, NoticeFormPopup, NoticeVersionCard },
  mixins: [UtilsMixin],
  data() {
    return {
      utcOffset: browserUtcOffset(),
      notices: null,
      error: null,
      selectedId: '',
      // The selected notice with every version, from GET /consent/notices/{id}
      notice: null,
      noticeError: null,
      loadingNotice: false,
      // The organisation's onboarding record, loaded when it is first needed
      organisation: null,
      formOpen: false,
      formVersion: null,
      confirmRemove: false,
      removing: false,
      removeError: '',
    };
  },
  computed: {
    ...mapState({ containerShift: state => state.playgroundStore.containerShift }),
    ...mapGetters('mainStore', ['getSelectedService']),
    canWrite() {
      return this.$can('CAVACH_API', 'WRITE_CONSENT_NOTICE');
    },
    versions() {
      return [...this.notice.versions].sort((a, b) => b.version - a.version);
    },
    // Without consents the service deletes the notice, unless a request for it is still open
    unused() {
      return Boolean(this.notice) && this.versions.every(version => !version.consents);
    },
    removeLabel() {
      return this.unused ? 'Delete' : 'Archive';
    },
    removeText() {
      return this.unused
        ? 'Nobody has agreed to this notice yet, so it will be deleted. If someone is being asked right now, it will be archived instead. You can\'t undo this.'
        : 'New requests can no longer use this notice. Consents already given stay valid and keep their own copy of it. You can\'t undo this.';
    },
    company() {
      return noticeCompany({
        organisation: this.organisation,
        app: this.getSelectedService,
        lastCompany: this.notice && this.notice.content.company,
      });
    },
  },
  watch: {
    confirmRemove(open) {
      if (open) this.removeError = '';
    },
  },
  created() {
    this.updateSideNavStatus(true);
    this.load();
  },
  methods: {
    ...mapMutations('playgroundStore', ['updateSideNavStatus']),
    formatDate,
    noticeLabel,
    async load(preferredId) {
      this.error = null;
      try {
        this.notices = await listAllNotices();
      } catch (error) {
        this.error = error;
        return;
      }
      const wanted = this.notices.find(notice => notice.noticeId === preferredId) || this.notices[0];
      this.select(wanted ? wanted.noticeId : '');
    },
    select(noticeId) {
      this.selectedId = noticeId;
      this.loadNotice();
    },
    async loadNotice() {
      const noticeId = this.selectedId;
      this.noticeError = null;
      if (!noticeId) {
        this.notice = null;
        return;
      }
      this.loadingNotice = true;
      try {
        const notice = await getNotice(noticeId);
        // Another notice may have been picked while this one loaded
        if (noticeId === this.selectedId) this.notice = notice;
      } catch (error) {
        if (noticeId !== this.selectedId) return;
        this.notice = null;
        this.noticeError = error;
      } finally {
        if (noticeId === this.selectedId) this.loadingNotice = false;
      }
    },
    openForm(version) {
      this.formVersion = version;
      this.formOpen = true;
      if (!version) this.loadOrganisation();
    },
    // Only prefills the form, so it works without: accounts may have no onboarding record. Asked for
    // once, because the onboarding routes allow just 10 requests a minute
    async loadOrganisation() {
      if (this.organisation) return;
      this.organisation = await getOnboarding().catch(() => null);
    },
    onPublished(notice) {
      this.notifySuccess(`Version ${notice.version} was published`);
      this.load(notice.noticeId);
    },
    keepOpenWhileRemoving(event) {
      if (this.removing) event.preventDefault();
    },
    async remove() {
      if (this.removing) return;
      this.removing = true;
      this.removeError = '';
      try {
        const { noticeId, deleted } = await removeNotice(this.notice.noticeId);
        this.removing = false;
        this.confirmRemove = false;
        this.notifySuccess(deleted ? 'The notice was deleted' : 'The notice was archived');
        this.load(deleted ? undefined : noticeId);
      } catch (error) {
        this.removeError = error.message;
      } finally {
        this.removing = false;
      }
    },
  },
};
</script>

<style src="../../assets/css/consent.css"></style>
<style scoped>
.notice-bar { margin-bottom: 10px; }
.notice-id { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin: 0 0 18px; font-size: 12px; }
.versions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
@media (max-width: 900px) {
  .versions { grid-template-columns: minmax(0, 1fr); }
}
</style>
