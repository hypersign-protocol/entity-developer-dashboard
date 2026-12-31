<template>
  <section class="cst-card">
    <div class="cst-section-head">
      <div>
        <h2 class="cst-section-title">Consents recorded per day</h2>
        <p class="cst-section-text">Days are in {{ zone }}.</p>
      </div>
      <div class="cst-tabs" role="tablist" aria-label="Show as">
        <button type="button" role="tab" :aria-selected="String(!asTable)" :class="{ active: !asTable }" @click="asTable = false">Chart</button>
        <button type="button" role="tab" :aria-selected="String(asTable)" :class="{ active: asTable }" @click="asTable = true">Table</button>
      </div>
    </div>

    <p v-if="!summary.total" class="cst-notice is-muted mb-0">No consents were recorded in this period.</p>

    <template v-else>
      <ul v-if="series.length > 1" class="legend" aria-label="Notice versions">
        <li v-for="item in series" :key="item.key"><span :style="{ background: item.color }" aria-hidden="true"></span>{{ item.label }}</li>
      </ul>

      <div v-if="asTable" class="cst-table-wrap table-view">
        <table class="cst-table">
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th v-for="item in series" :key="item.key" scope="col" class="is-number">{{ item.label }}</th>
              <th v-if="series.length > 1" scope="col" class="is-number">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="day in days" :key="day.date">
              <td>{{ formatDay(day.date) }}</td>
              <td v-for="(value, index) in day.values" :key="series[index].key" class="is-number">{{ formatCount(value) }}</td>
              <td v-if="series.length > 1" class="is-number"><strong>{{ formatCount(day.total) }}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="chart" @mouseleave="hovered = null">
        <div class="axis" aria-hidden="true">
          <span v-for="tick in ticks" :key="tick" :style="{ bottom: `${height(tick)}%` }">{{ formatCount(tick) }}</span>
        </div>
        <div class="plot-scroll">
          <div class="plot" :style="{ minWidth: `${plotWidth}px` }">
            <span v-for="tick in ticks" :key="tick" class="gridline" :class="{ baseline: tick === 0 }" :style="{ bottom: `${height(tick)}%` }" aria-hidden="true"></span>
            <div
              v-for="(day, index) in days"
              :key="day.date"
              class="slot"
              :class="{ hovered: hovered === index }"
              :tabindex="day.total ? 0 : -1"
              role="img"
              :aria-label="describe(day)"
              @mouseenter="hovered = index"
              @focus="hovered = index"
              @blur="hovered = null"
            >
              <div class="bar" :style="{ height: `${height(day.total)}%` }">
                <span v-for="part in parts(day)" :key="part.key" :style="{ flexGrow: part.value, background: part.color }"></span>
              </div>
              <span v-if="isLabelled(index)" class="day-label" aria-hidden="true">{{ formatShortDay(day.date) }}</span>
              <div v-if="hovered === index" class="tooltip-box" :class="tooltipSide(index)">
                <span class="tooltip-day">{{ formatDay(day.date) }}</span>
                <strong>{{ formatCount(day.total) }} recorded</strong>
                <template v-if="series.length > 1">
                  <span v-for="part in parts(day)" :key="part.key" class="tooltip-row">
                    <i :style="{ background: part.color }"></i><b>{{ formatCount(part.value) }}</b> {{ part.label }}
                  </span>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="reading">
        <h3>How to read this chart</h3>
        <p>{{ reading }}</p>
      </div>
    </template>
  </section>
</template>

<script>
import { axisTicks, chartDays, chartSeries, chartSummary, dayKey, formatCount, formatDay, formatShortDay, zoneLabel } from '../../utils/consentFormat';

export default {
  name: 'ConsentDailyChart',
  props: {
    // GET /consent/stats
    stats: { type: Object, required: true },
    // Versions the chosen notice has. 0: all notices together, not split by version
    latestVersion: { type: Number, default: 0 },
  },
  data() {
    return { asTable: false, hovered: null };
  },
  computed: {
    zone() {
      return zoneLabel(this.stats.utcOffset);
    },
    series() {
      return chartSeries(this.latestVersion);
    },
    days() {
      return chartDays(this.stats, this.series);
    },
    ticks() {
      return axisTicks(Math.max(...this.days.map(day => day.total)));
    },
    summary() {
      return chartSummary(this.days, dayKey(new Date(), this.stats.utcOffset));
    },
    reading() {
      const { average, busiest, completeDays, includesToday } = this.summary;
      const sentences = ['Each bar shows how many consents were recorded that day.'];
      if (this.series.length > 1) sentences.push('Its colours show which version of the notice people agreed to.');
      if (average !== null && completeDays > 1) {
        const value = average >= 10 ? formatCount(Math.round(average)) : Number(average.toFixed(1));
        sentences.push(`The average is ${value} a day${includesToday ? ', not counting today because it is not over' : ''}.`);
      }
      if (busiest) sentences.push(`The most in one day was ${formatCount(busiest.total)}, on ${formatDay(busiest.date)}.`);
      return sentences.join(' ');
    },
    labelEvery() {
      return Math.max(1, Math.ceil(this.days.length / 10));
    },
    // The least width at which bars stay readable and day labels don't touch; scrolls below that
    plotWidth() {
      return Math.max(this.days.length * 8, Math.ceil(this.days.length / this.labelEvery) * 52);
    },
  },
  methods: {
    formatCount,
    formatDay,
    formatShortDay,
    height(value) {
      return (value / this.ticks[this.ticks.length - 1]) * 100;
    },
    // Newest version first, because the first part is drawn at the top
    parts(day) {
      return this.series
        .map((item, index) => ({ ...item, value: day.values[index] }))
        .filter(part => part.value > 0)
        .reverse();
    },
    describe(day) {
      const parts = this.series.length > 1 ? this.parts(day).map(part => `${part.label}: ${part.value}`) : [];
      return [`${formatDay(day.date)}: ${day.total} recorded`, ...parts].join(', ');
    },
    isLabelled(index) {
      return index % this.labelEvery === 0;
    },
    tooltipSide(index) {
      if (index < this.days.length * 0.2) return 'to-right';
      return index > this.days.length * 0.8 ? 'to-left' : '';
    },
  },
};
</script>

<style scoped>
.legend { display: flex; flex-wrap: wrap; gap: 6px 18px; margin: 0 0 14px; padding: 0; color: #475467; font-size: 12px; list-style: none; }
.legend li { display: inline-flex; align-items: center; gap: 6px; }
.legend span { width: 10px; height: 10px; border-radius: 3px; }

.chart { display: flex; height: 270px; }
.axis { position: relative; flex: 0 0 44px; height: 200px; margin-top: 44px; }
.axis span { position: absolute; right: 10px; color: #8793a5; font-size: 11px; font-variant-numeric: tabular-nums; line-height: 1; transform: translateY(50%); }
/* The room above the bars keeps the tooltip inside the scrolling box */
.plot-scroll { flex: 1 1 auto; min-width: 0; padding-top: 44px; overflow-x: auto; overflow-y: hidden; }
.plot { position: relative; display: flex; height: 200px; }
.gridline { position: absolute; right: 0; left: 0; height: 1px; background: #eef2f6; pointer-events: none; }
.gridline.baseline { background: #cbd5e1; }
.slot { position: relative; display: flex; flex: 1 1 0; align-items: flex-end; justify-content: center; outline: none; }
.slot.hovered { background: rgba(37, 99, 220, .06); }
.slot:focus-visible { box-shadow: inset 0 0 0 1px #2f6fec; }
.bar { display: flex; width: 70%; max-width: 24px; flex-direction: column; gap: 2px; overflow: hidden; border-radius: 4px 4px 0 0; }
.bar span { flex: 1 1 0; min-height: 1px; }
.hovered .bar { filter: brightness(1.08); }
.day-label { position: absolute; top: 100%; left: 50%; margin-top: 8px; color: #8793a5; font-size: 11px; line-height: 1; transform: translateX(-50%); white-space: nowrap; }
.slot:first-of-type .day-label { left: 0; transform: none; }

.tooltip-box { position: absolute; z-index: 5; top: -36px; left: 50%; display: flex; flex-direction: column; gap: 2px; padding: 9px 12px; border: 1px solid #dbe3ef; border-radius: 8px; background: #fff; box-shadow: 0 10px 24px rgba(15, 23, 42, .12); color: #475467; font-size: 12px; pointer-events: none; transform: translateX(-50%); white-space: nowrap; }
.tooltip-box.to-right { left: 0; transform: none; }
.tooltip-box.to-left { right: 0; left: auto; transform: none; }
.tooltip-day { color: #8793a5; font-size: 11px; }
.tooltip-box strong { color: #263244; font-size: 13px; }
.tooltip-row { display: flex; align-items: center; gap: 6px; }
.tooltip-row i { width: 12px; height: 3px; border-radius: 2px; }
.tooltip-row b { color: #263244; }

.table-view { max-height: 320px; overflow-y: auto; }
.reading { margin-top: 18px; padding: 14px 16px; border-radius: 10px; background: #f8fafc; }
.reading h3 { margin: 0 0 3px; color: #263244; font-size: 13px; font-weight: 700; }
.reading p { margin: 0; color: #475467; font-size: 12px; line-height: 1.6; }
</style>
