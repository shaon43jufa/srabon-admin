<script setup>
import { computed, onMounted, ref } from "vue";
import { api } from "../api.js";
import PageHead from "../components/PageHead.vue";
import Loading from "../components/Loading.vue";

const props = defineProps({ id: String });
const t = ref(null);
const error = ref(null);
const busy = ref(false);
const saved = ref("");

// what the placeholders turn into (brief templates), for the preview
const sample = {
  client_name: "Mira", client_full_name: "Mira Hart", client_email: "mira@example.com", artist: "Mira Hart",
  service: "Line-art lyric video", song_link: "https://example.com/song", about: "Leaving home at nineteen.",
  feeling: "Brave", references: "-", must_not: "-", release_date: "2027-01-20", budget: "$250–500",
  brief_id: 12, admin_link: "https://admin.studiosrabon.com/briefs/12",
};
const fill = (text) => (text || "").replace(/\{(\w+)\}/g, (m, k) => (k in sample ? sample[k] : m));
const preview = computed(() => t.value && { subject: fill(t.value.subject), body: fill(t.value.body) });
const unknown = computed(() => {
  if (!t.value) return [];
  const found = [...`${t.value.subject} ${t.value.body}`.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  return [...new Set(found.filter((k) => !(k in sample)))];
});

const unknownText = computed(() => unknown.value.map((k) => "{" + k + "}").join(", "));
const chip = (k) => "{" + k + "}";

onMounted(async () => {
  try {
    t.value = await api(`/v1/admin/mail/templates/${props.id}/`);
  } catch (e) {
    error.value = e;
  }
});

async function save() {
  busy.value = true;
  saved.value = "";
  try {
    const { subject, body, is_active, name, description } = t.value;
    t.value = await api(`/v1/admin/mail/templates/${props.id}/`, { method: "PATCH", body: { subject, body, is_active, name, description } });
    saved.value = "Saved.";
  } catch (e) {
    error.value = e;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Loading v-if="!t" :error="error" />
  <form v-else @submit.prevent="save">
    <PageHead :eyebrow="`Email template · ${t.key}`" :title="t.name">
      <RouterLink to="/email/templates" class="btn small">← Templates</RouterLink>
    </PageHead>
    <div class="grid">
      <section class="panel panel-pad stack">
        <p class="muted desc">{{ t.description }}</p>
        <label class="field"><span class="label">Subject</span><input v-model="t.subject" class="input" required /></label>
        <label class="field"><span class="label">Message</span><textarea v-model="t.body" class="textarea mono" rows="18" required /></label>
        <p v-if="unknown.length" class="error">Unknown placeholder: {{ unknownText }}. It will be sent as written.</p>
        <div class="row">
          <label class="check"><input v-model="t.is_active" type="checkbox" /> On (when off, this email isn't sent)</label>
          <span class="spacer" />
          <span v-if="saved" class="note">{{ saved }}</span>
          <button class="btn primary" :disabled="busy">{{ busy ? "Saving…" : "Save" }}</button>
        </div>
        <p v-if="error" class="error">{{ error.message }}</p>
      </section>
      <aside class="stack">
        <section class="panel panel-pad stack">
          <div class="label">Placeholders</div>
          <div class="chips">
            <code v-for="k in Object.keys(sample)" :key="k" class="mono">{{ chip(k) }}</code>
          </div>
        </section>
        <section class="panel panel-pad stack">
          <div class="label">Preview (made-up client)</div>
          <div class="prev-subject">{{ preview.subject }}</div>
          <div class="prose prev-body">{{ preview.body }}</div>
        </section>
      </aside>
    </div>
  </form>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 16px; align-items: start; }
.desc { margin: 0; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chips code { padding: 3px 7px; border-radius: 6px; background: var(--storm); font-size: 11.5px; color: var(--cream-2); }
.prev-subject { font-weight: 600; }
.prev-body { font-size: 13px; color: var(--cream-2); }
@media (max-width: 1050px) { .grid { grid-template-columns: 1fr; } }
</style>
