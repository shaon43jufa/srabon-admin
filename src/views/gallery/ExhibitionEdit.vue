<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../../api.js";
import { dateTime, fromLocalInput, stateLabel, toLocalInput } from "../../format.js";
import PageHead from "../../components/PageHead.vue";
import StatusPill from "../../components/StatusPill.vue";
import ConfirmButton from "../../components/ConfirmButton.vue";
import Loading from "../../components/Loading.vue";
import ExhibitionEntries from "./ExhibitionEntries.vue";
import ExhibitionJudging from "./ExhibitionJudging.vue";

const props = defineProps({ id: String });
const route = useRoute();
const router = useRouter();
const isNew = props.id === "new";
const TEXT = ["title", "host_name", "tagline", "statement", "entry_rules", "prizes", "music_credit"];
const DATES = ["call_opens_at", "call_closes_at", "show_opens_at", "show_closes_at"];

const ex = ref(isNew ? { title: "", host_name: "Studio Srabon", tagline: "", statement: "", entry_rules: "", prizes: "", music_credit: "", max_entries: 3, status: "draft", phase: "draft", counts: { entries: 0, pending: 0, accepted: 0, judges: 0 } } : null);
const dates = ref({});
const cover = ref(null);
const coverPreview = ref("");
const music = ref(null);
const removeMusic = ref(false);
const error = ref(null);
const errs = ref({});
const saving = ref(false);
const busy = ref("");
const saved = ref("");
const tab = computed(() => (isNew ? "details" : route.query.tab || "details"));

function take(x) {
  ex.value = x;
  dates.value = Object.fromEntries(DATES.map((k) => [k, toLocalInput(x[k])]));
  removeMusic.value = false;
}
onMounted(async () => {
  if (isNew) return take(ex.value);
  try {
    take(await api(`/v1/admin/gallery/exhibitions/${props.id}/`));
  } catch (e) {
    error.value = e.status === 404 ? "That exhibition doesn't exist." : e;
  }
});

async function save() {
  saving.value = true;
  saved.value = "";
  errs.value = {};
  error.value = null;
  const fd = new FormData();
  for (const k of TEXT) fd.append(k, ex.value[k] ?? "");
  for (const k of DATES) fd.append(k, fromLocalInput(dates.value[k]) ?? "");
  fd.append("max_entries", ex.value.max_entries ?? 3);
  if (isNew) fd.append("status", "draft");
  if (cover.value) fd.append("cover", cover.value);
  if (music.value) fd.append("music", music.value);
  if (removeMusic.value) fd.append("remove_music", "1");
  try {
    const r = await api(isNew ? "/v1/admin/gallery/exhibitions/" : `/v1/admin/gallery/exhibitions/${props.id}/`, { method: isNew ? "POST" : "PATCH", body: fd });
    if (isNew) return router.replace(`/gallery/exhibitions/${r.id}`);
    take(r);
    cover.value = null;
    coverPreview.value = "";
    music.value = null;
    saved.value = "Saved.";
  } catch (e) {
    errs.value = e.data || {};
    if (!Object.keys(errs.value).length || errs.value.detail) error.value = e;
  } finally {
    saving.value = false;
  }
}

async function act(name, label) {
  busy.value = label;
  error.value = null;
  try {
    if (name === "delete") {
      await api(`/v1/admin/gallery/exhibitions/${props.id}/`, { method: "DELETE" });
      take(await api(`/v1/admin/gallery/exhibitions/${props.id}/`));
    } else {
      take(await api(`/v1/admin/gallery/exhibitions/${props.id}/${name}/`, { method: "POST" }));
    }
    window.dispatchEvent(new Event("srabon:counts"));
  } catch (e) {
    error.value = e;
  } finally {
    busy.value = "";
  }
}

function pickCover(e) {
  cover.value = e.target.files[0] || null;
  coverPreview.value = cover.value ? URL.createObjectURL(cover.value) : "";
}
const err = (k) => (errs.value[k] ? [].concat(errs.value[k]).join(" ") : "");
const setTab = (t) => router.replace({ query: { tab: t === "details" ? undefined : t } });
const publicUrl = computed(() => `${import.meta.env.VITE_GALLERY_URL || "http://localhost:4322"}/exhibitions/${ex.value?.slug}`);
</script>

<template>
  <Loading v-if="!ex" :error="error" />
  <template v-else>
    <PageHead eyebrow="Gallery · Exhibitions" :title="isNew ? 'New exhibition' : ex.title || 'Untitled'">
      <StatusPill v-if="!isNew" :status="ex.phase" :label="stateLabel(ex.phase)" />
      <a v-if="!isNew && ex.status === 'approved' && !ex.deleted_at" :href="publicUrl" target="_blank" rel="noopener" class="btn small">View ↗</a>
      <RouterLink to="/gallery/exhibitions" class="btn small">← Exhibitions</RouterLink>
    </PageHead>

    <div v-if="!isNew" class="tabs bar">
      <button class="tab" :class="{ on: tab === 'details' }" @click="setTab('details')">Details</button>
      <button class="tab" :class="{ on: tab === 'entries' }" @click="setTab('entries')">
        Entries <span class="muted">{{ ex.counts.entries }}</span><span v-if="ex.counts.pending" class="n">{{ ex.counts.pending }}</span>
      </button>
      <button class="tab" :class="{ on: tab === 'judging' }" @click="setTab('judging')">Judging &amp; results</button>
    </div>

    <form v-if="tab === 'details'" @submit.prevent="save">
      <div class="grid">
        <section class="panel panel-pad stack">
          <label class="field"><span class="label">Title</span><input v-model="ex.title" class="input" required /></label>
          <p v-if="err('title')" class="error">{{ err("title") }}</p>
          <div class="two">
            <label class="field"><span class="label">Hosted by</span><input v-model="ex.host_name" class="input" placeholder="Studio Srabon" /></label>
            <label class="field"><span class="label">Works per artist</span><input v-model.number="ex.max_entries" type="number" min="1" max="20" class="input" /></label>
          </div>
          <p v-if="ex.host_email" class="muted small">Proposed by {{ ex.host_email }}</p>
          <label class="field"><span class="label">Tagline (one line)</span><input v-model="ex.tagline" class="input" maxlength="200" /></label>
          <label class="field"><span class="label">The idea (Markdown)</span><textarea v-model="ex.statement" class="textarea" rows="7" /></label>
          <label class="field"><span class="label">Brief and rules for the open call (Markdown)</span><textarea v-model="ex.entry_rules" class="textarea" rows="6" /></label>
          <label class="field"><span class="label">Prizes (Markdown)</span><textarea v-model="ex.prizes" class="textarea" rows="3" /></label>
        </section>

        <aside class="stack">
          <section class="panel panel-pad stack">
            <div class="label">Dates (your time)</div>
            <div class="pair">
              <label class="field"><span class="label sub">Call opens</span><input v-model="dates.call_opens_at" type="datetime-local" class="input" /></label>
              <label class="field"><span class="label sub">Call closes</span><input v-model="dates.call_closes_at" type="datetime-local" class="input" /></label>
            </div>
            <p v-if="err('call_closes_at')" class="error">{{ err("call_closes_at") }}</p>
            <div class="pair">
              <label class="field"><span class="label sub">Show opens</span><input v-model="dates.show_opens_at" type="datetime-local" class="input" /></label>
              <label class="field"><span class="label sub">Show closes</span><input v-model="dates.show_closes_at" type="datetime-local" class="input" /></label>
            </div>
            <p v-if="err('show_closes_at')" class="error">{{ err("show_closes_at") }}</p>
            <p class="muted small">Leave the call empty for a show without an open call.</p>
          </section>

          <section class="panel panel-pad stack">
            <div class="well"><img v-if="coverPreview || ex.cover" :src="coverPreview || ex.cover" alt="" /><span v-else class="muted">No cover yet</span></div>
            <label class="field"><span class="label">Cover image</span><input type="file" accept="image/jpeg,image/png,image/webp" @change="pickCover" /></label>
            <p v-if="err('cover')" class="error">{{ err("cover") }}</p>
            <div class="label">Music while walking through</div>
            <audio v-if="ex.music && !removeMusic" :src="ex.music" controls preload="none" class="audio" />
            <input type="file" accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav" @change="(e) => (music = e.target.files[0] || null)" />
            <label v-if="ex.music" class="check small"><input v-model="removeMusic" type="checkbox" /> Remove the music</label>
            <p v-if="err('music')" class="error">{{ err("music") }}</p>
            <label class="field"><span class="label">Music credit</span><input v-model="ex.music_credit" class="input" placeholder="Licensed from …" /></label>
          </section>

          <section class="panel panel-pad stack">
            <div class="row">
              <span v-if="saved" class="note">{{ saved }}</span>
              <span class="spacer" />
              <button class="btn primary" :disabled="saving">{{ saving ? "Saving…" : isNew ? "Create draft" : "Save" }}</button>
            </div>
            <p v-if="error" class="error">{{ error.message || error }}</p>
          </section>

          <section v-if="!isNew" class="panel panel-pad stack">
            <div class="label">Publishing</div>
            <p class="muted small" v-if="ex.deleted_at">Deleted {{ dateTime(ex.deleted_at) }}. Hidden everywhere.</p>
            <p class="muted small" v-else-if="ex.status === 'approved'">Public. The gallery shows it after its next build.</p>
            <p class="muted small" v-else-if="ex.status === 'pending'">Proposed by an artist. Approving makes it public.</p>
            <p class="muted small" v-else>Not public.</p>
            <div class="row">
              <template v-if="ex.deleted_at">
                <button type="button" class="btn" :disabled="!!busy" @click="act('restore', 'restore')">Restore</button>
              </template>
              <template v-else>
                <button v-if="ex.status !== 'approved'" type="button" class="btn primary" :disabled="!!busy" @click="act('approve', 'approve')">{{ ex.status === "pending" ? "Approve" : "Publish" }}</button>
                <button v-if="ex.status === 'pending'" type="button" class="btn" :disabled="!!busy" @click="act('reject', 'reject')">Reject</button>
                <button v-if="ex.status === 'approved'" type="button" class="btn" :disabled="!!busy" @click="act('unpublish', 'unpublish')">Unpublish</button>
                <span class="spacer" />
                <ConfirmButton label="Delete" confirm-label="Delete it?" kind="danger" :busy="busy === 'delete'" @confirm="act('delete', 'delete')" />
              </template>
            </div>
          </section>
        </aside>
      </div>
    </form>

    <ExhibitionEntries v-else-if="tab === 'entries'" :exhibition="ex" @changed="(x) => (ex.counts = x)" />
    <ExhibitionJudging v-else :exhibition="ex" @updated="take" />
  </template>
</template>

<style scoped>
.bar { margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 16px; align-items: start; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.sub { color: var(--muted); }
.pair { display: grid; gap: 8px; }
.pair .field { display: grid; grid-template-columns: 92px minmax(0, 1fr); align-items: center; }
.pair .field > .label { margin: 0; }
.pair .input { min-width: 0; }
.well { aspect-ratio: 16 / 9; display: grid; place-items: center; background: var(--night); border-radius: 8px; overflow: hidden; }
.well img { width: 100%; height: 100%; object-fit: cover; }
.audio { width: 100%; height: 36px; }
.small { font-size: 12.5px; margin: 0; }
@media (max-width: 1100px) { .grid { grid-template-columns: minmax(0, 1fr); } }
</style>
