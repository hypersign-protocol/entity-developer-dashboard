<template>
  <section class="cst-card">
    <div class="cst-section-head">
      <div>
        <h2 class="cst-section-title">Timeline</h2>
        <p class="cst-section-text">All times are in UTC.</p>
      </div>
    </div>
    <ol class="timeline">
      <li v-for="step in steps" :key="step.key" :class="{ done: step.at || step.done, proven: step.proven && step.at }">
        <span class="timeline-dot" aria-hidden="true"><v-icon v-if="step.at || step.done">{{ step.proven ? 'mdi-cube-outline' : 'mdi-check' }}</v-icon></span>
        <div class="timeline-body">
          <div class="timeline-title">
            <strong>{{ step.title }}</strong>
            <span v-if="step.proven && step.at" class="cst-pill is-info">Proven by the blockchain</span>
          </div>
          <p>{{ step.text }}</p>
        </div>
        <time v-if="step.at" class="timeline-time" :datetime="step.at">{{ formatDateTime(step.at, UTC, { seconds: true }) }}</time>
        <span v-else class="timeline-time cst-muted">{{ step.missing || (step.proven ? 'Not yet' : 'Not known') }}</span>
      </li>
    </ol>
    <p v-if="conclusion" class="cst-notice is-muted mb-0">{{ conclusion }}</p>
  </section>
</template>

<script>
import { formatDateTime, UTC } from '../../utils/consentFormat';

export default {
  name: 'ConsentTimeline',
  props: {
    // From timelineSteps() or requestSteps()
    steps: { type: Array, required: true },
    conclusion: { type: String, default: '' },
  },
  data() {
    return { UTC };
  },
  methods: { formatDateTime },
};
</script>

<style scoped>
.timeline { margin: 0 0 18px; padding: 0; list-style: none; }
.timeline li { position: relative; display: flex; gap: 14px; padding-bottom: 20px; }
.timeline li:not(:last-child)::before { position: absolute; top: 26px; bottom: 0; left: 12px; width: 1px; background: #d7e0ea; content: ''; }
.timeline-dot { display: inline-flex; flex: 0 0 25px; width: 25px; height: 25px; align-items: center; justify-content: center; border: 1px dashed #cbd5e1; border-radius: 50%; background: #fff; }
.timeline-dot .v-icon { color: #64748b; font-size: 14px; }
.done .timeline-dot { border: 1px solid #d7e0ea; background: #f8fafc; }
.proven .timeline-dot { border-color: #c7d7fe; background: #eef4ff; }
.proven .timeline-dot .v-icon { color: #2563dc; }
.timeline-body { flex: 1 1 auto; min-width: 0; }
.timeline-title { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
.timeline-title strong { color: #263244; font-size: 13px; }
.timeline-body p { margin: 2px 0 0; color: #718198; font-size: 12px; line-height: 1.5; }
.timeline-time { flex: 0 0 auto; color: #475467; font-size: 12px; font-variant-numeric: tabular-nums; }
@media (max-width: 650px) {
  .timeline li { flex-wrap: wrap; }
  .timeline-body { flex-basis: calc(100% - 39px); }
  .timeline-time { margin-left: 39px; }
}
</style>
