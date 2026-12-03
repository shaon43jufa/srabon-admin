<script setup>
import { computed, onMounted, ref } from "vue";
import { api } from "../api.js";
import PageHead from "../components/PageHead.vue";
import ConfirmButton from "../components/ConfirmButton.vue";
import Loading from "../components/Loading.vue";

const groups = [
  ["general", "General"], ["music_videos", "Music videos"], ["store", "Store"],
  ["gallery", "Gallery"], ["privacy", "Privacy"], ["terms", "Terms"],
];
const groupLabel = Object.fromEntries(groups);
const entries = ref(null);
const error = ref(null);
const editing = ref(null); // a copy being edited
const busy = ref(false);
const formError = ref("");

const byGroup = computed(() => groups
  .map(([value, label]) => ({ value, label, items: (entries.value || []).filter((e) => e.group === value) }))
  .filter((g) => g.items.length));

async function load() {
  try {
    entries.value = await api("/v1/admin/content/faq/");
  } catch (e) {
    error.value = e;
  }
}
onMounted(load);

function startNew() {
  editing.value = { id: null, group: "general", question: "", answer: "", order: (entries.value?.length || 0) * 10, is_published: true };
}

async function save() {
  busy.value = true;
  formError.value = "";
  const e = editing.value;
  try {
    await api(e.id ? `/v1/admin/content/faq/${e.id}/` : "/v1/admin/content/faq/", { method: e.id ? "PATCH" : "POST", body: e });
    editing.value = null;
    await load();
  } catch (err) {
    formError.value = Object.values(err.data || {}).flat().join(" ") || err.message;
  } finally {
    busy.value = false;
  }
}

async function remove() {
  await api(`/v1/admin/content/faq/${editing.value.id}/`, { method: "DELETE" });
  editing.value = null;
  await load();
}
</script>

<template>
  <PageHead eyebrow="Content · studiosrabon.com/faq" title="FAQ">
    <button class="btn primary" @click="startNew">New question</button>
  </PageHead>

  <form v-if="editing" class="panel panel-pad stack editor" @submit.prevent="save">
    <div class="row">
      <span class="label">{{ editing.id ? "Edit question" : "New question" }}</span>
      <span class="spacer" />
      <label class="check"><input v-model="editing.is_published" type="checkbox" /> Shown on the site</label>
    </div>
    <div class="two">
      <label class="field"><span class="label">Group</span>
        <select v-model="editing.group" class="select"><option v-for="[v, l] in groups" :key="v" :value="v">{{ l }}</option></select>
      </label>
      <label class="field"><span class="label">Order (smaller first)</span><input v-model.number="editing.order" type="number" min="0" class="input" /></label>
    </div>
    <label class="field"><span class="label">Question</span><input v-model="editing.question" class="input" required /></label>
    <label class="field"><span class="label">Answer (Markdown)</span><textarea v-model="editing.answer" class="textarea" rows="5" required /></label>
    <p v-if="formError" class="error">{{ formError }}</p>
    <div class="row">
      <ConfirmButton v-if="editing.id" label="Delete" confirm-label="Delete for good?" kind="danger small" @confirm="remove" />
      <span class="spacer" />
      <button type="button" class="btn small" @click="editing = null">Cancel</button>
      <button class="btn primary small" :disabled="busy">{{ busy ? "Saving…" : "Save" }}</button>
    </div>
  </form>

  <Loading v-if="!entries" :error="error" />
  <p v-else-if="!entries.length" class="muted">No questions yet.</p>
  <section v-for="g in byGroup" :key="g.value" class="group">
    <div class="label">{{ g.label }}</div>
    <div class="panel">
      <button v-for="e in g.items" :key="e.id" class="entry" @click="editing = { ...e }">
        <span class="q">{{ e.question }} <span v-if="!e.is_published" class="mono muted">· hidden</span></span>
        <span class="a muted">{{ e.answer }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.editor { margin-bottom: 26px; border-color: var(--line-2); }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.group { margin-bottom: 22px; }
.group > .label { margin-bottom: 8px; }
.entry {
  display: block; width: 100%; text-align: left; background: none; border: 0; border-top: 1px solid var(--line);
  color: inherit; font: inherit; padding: 14px 20px; cursor: pointer; transition: background 0.2s var(--ease);
}
.entry:first-child { border-top: 0; }
.entry:hover { background: rgba(127, 166, 201, 0.06); }
.q { display: block; font-weight: 600; }
.a { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
</style>
