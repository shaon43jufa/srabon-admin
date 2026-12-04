<script setup>
// Entries of one exhibition: look at each work, accept or not, set places, keep a private note.
import { computed, onMounted, ref } from "vue";
import { api } from "../../api.js";
import { ago, stateLabel } from "../../format.js";
import StatusPill from "../../components/StatusPill.vue";
import Loading from "../../components/Loading.vue";

const props = defineProps({ exhibition: Object });
const emit = defineEmits(["changed"]);
const list = ref(null);
const error = ref(null);
const show = ref("pending");
const busy = ref(0);
const open = ref(null); // the entry shown large

const base = `/v1/admin/gallery/exhibitions/${props.exhibition.id}`;
onMounted(async () => {
  try {
    list.value = await api(`${base}/entries/`);
    if (!list.value.some((x) => x.status === "pending")) show.value = "all";
  } catch (e) {
    error.value = e;
  }
});

const counts = computed(() => {
  const c = { all: 0, pending: 0, accepted: 0, rejected: 0, withdrawn: 0 };
  for (const x of list.value || []) {
    c[x.status]++;
    if (x.status !== "withdrawn") c.all++;
  }
  return c;
});
const shown = computed(() => (list.value || []).filter((x) => (show.value === "all" ? x.status !== "withdrawn" : x.status === show.value)));

async function patch(x, body) {
  busy.value = x.id;
  error.value = null;
  try {
    const r = await api(`${base}/entries/${x.id}/`, { method: "PATCH", body });
    if (r.place) for (const y of list.value) if (y.id !== x.id && y.place === r.place) y.place = null;
    Object.assign(x, r);
    emit("changed", { ...props.exhibition.counts, entries: counts.value.all, pending: counts.value.pending, accepted: counts.value.accepted });
    window.dispatchEvent(new Event("srabon:counts"));
  } catch (e) {
    error.value = e.data?.place?.[0] ? { message: e.data.place[0] } : e;
  } finally {
    busy.value = 0;
  }
}
const resultsOut = computed(() => !!props.exhibition.results_published_at);
</script>

<template>
  <Loading v-if="!list" :error="error" />
  <template v-else>
    <div class="row bar">
      <div class="tabs">
        <button v-for="t in ['pending', 'accepted', 'rejected', 'withdrawn', 'all']" :key="t" class="tab" :class="{ on: show === t }" @click="show = t">
          {{ t === "pending" ? "To review" : t === "rejected" ? "Not selected" : t === "all" ? "All" : stateLabel(t) }}
          <span :class="t === 'pending' && counts.pending ? 'n' : 'n muted'">{{ counts[t] }}</span>
        </button>
      </div>
      <span class="spacer" />
      <p class="muted small">Accepted works hang in the show once the results are out. Artists hear only then.</p>
    </div>
    <p v-if="error" class="error">{{ error.message || error }}</p>
    <p v-if="!shown.length" class="panel panel-pad muted">
      {{ !list.length ? "No entries yet. They arrive while the open call runs." : "Nothing here." }}
    </p>
    <div v-else class="cards">
      <article v-for="x in shown" :key="x.id" class="card panel" :class="{ busy: busy === x.id }">
        <button class="well" type="button" :aria-label="`Look at ${x.title} larger`" @click="open = x"><img :src="x.thumb || x.image" :alt="x.title" loading="lazy" /></button>
        <div class="body stack">
          <div class="row top">
            <div>
              <div class="t">{{ x.title }}</div>
              <div class="muted">{{ x.artist_name }} · <span class="mono">{{ x.artist_email }}</span></div>
              <div class="muted mono meta">{{ [x.medium, x.size, x.year].filter(Boolean).join(" · ") || "No details" }} · {{ ago(x.created_at) }} · {{ x.width }}×{{ x.height }}</div>
            </div>
            <span class="spacer" />
            <StatusPill :status="x.status" :label="x.status === 'rejected' ? 'Not selected' : stateLabel(x.status)" />
          </div>
          <p v-if="x.concept_note" class="note-text prose">{{ x.concept_note }}</p>
          <audio v-if="x.audio_note" :src="x.audio_note" controls preload="none" class="audio" />
          <div v-if="x.status !== 'withdrawn'" class="row">
            <button v-if="x.status !== 'accepted'" class="btn small primary" :disabled="busy === x.id || resultsOut" @click="patch(x, { status: 'accepted' })">Accept</button>
            <button v-if="x.status !== 'rejected'" class="btn small" :disabled="busy === x.id || resultsOut" @click="patch(x, { status: 'rejected', place: null })">Not selected</button>
            <button v-if="x.status !== 'pending'" class="btn small" :disabled="busy === x.id || resultsOut" @click="patch(x, { status: 'pending', place: null })">Back to review</button>
            <span class="spacer" />
            <label v-if="x.status === 'accepted'" class="row place">
              <span class="label">Place</span>
              <select class="select" :value="x.place ?? ''" :disabled="busy === x.id" @change="(e) => patch(x, { place: e.target.value ? Number(e.target.value) : null })">
                <option value="">—</option><option value="1">1st</option><option value="2">2nd</option><option value="3">3rd</option>
              </select>
            </label>
          </div>
          <label class="field"><span class="label">Private note (only staff see it)</span>
            <input class="input" :value="x.staff_note" @change="(e) => patch(x, { staff_note: e.target.value })" />
          </label>
        </div>
      </article>
    </div>

    <div v-if="open" class="lightbox" role="dialog" aria-modal="true" @click="open = null" @keydown.esc="open = null">
      <img :src="open.image" :alt="open.title" />
      <p class="mono">{{ open.title }} · {{ open.artist_name }} · click to close</p>
    </div>
  </template>
</template>

<style scoped>
.bar { margin-bottom: 14px; }
.small { font-size: 12.5px; margin: 0; }
.cards { display: grid; gap: 14px; }
.card { display: grid; grid-template-columns: 300px minmax(0, 1fr); overflow: hidden; transition: opacity .2s var(--ease); }
.card.busy { opacity: .6; }
.well { all: unset; cursor: zoom-in; display: grid; place-items: center; background: var(--night); padding: 14px; min-height: 220px; }
.well img { max-width: 100%; max-height: 300px; object-fit: contain; }
.body { padding: 18px 20px; --gap: 12px; }
.top { align-items: flex-start; }
.t { font-weight: 600; font-size: 16px; }
.meta { font-size: 11.5px; margin-top: 4px; }
.note-text { margin: 0; color: var(--cream-2); font-size: 13.5px; }
.audio { width: 100%; height: 36px; }
.place { gap: 8px; }
.place .select { width: 90px; height: 30px; padding: 4px 8px; }
.lightbox { position: fixed; inset: 0; z-index: 50; background: rgba(8, 12, 22, .94); display: grid; place-items: center; align-content: center; gap: 12px; cursor: zoom-out; padding: 30px; }
.lightbox img { max-width: 92vw; max-height: 84vh; object-fit: contain; }
.lightbox p { color: var(--muted); margin: 0; }
@media (max-width: 760px) { .card { grid-template-columns: 1fr; } }
</style>
