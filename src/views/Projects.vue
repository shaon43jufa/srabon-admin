<script setup>
// The board: one column per stage, brief → paid. A card opens the project.
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { api } from "../api.js";
import { ago, dateShort } from "../format.js";
import PageHead from "../components/PageHead.vue";
import Loading from "../components/Loading.vue";

const STAGES = [
  ["brief", "Brief"], ["style_frame", "Style frame"], ["animatic", "Animatic"],
  ["final", "Final"], ["delivered", "Delivered"], ["paid", "Paid"],
];
const router = useRouter();
const projects = ref(null);
const error = ref(null);
const archived = ref(false);
const q = ref("");
const adding = ref(false);
const title = ref("");

const columns = computed(() => STAGES.map(([key, label]) => ({
  key, label, items: (projects.value || []).filter((p) => p.stage === key),
})));

async function load() {
  projects.value = null;
  try {
    projects.value = await api("/v1/admin/studio/projects/", { query: { archived: archived.value ? 1 : "", q: q.value } });
  } catch (e) {
    error.value = e;
  }
}
onMounted(load);

function due(p) {
  if (!p.deadline) return "";
  const days = Math.round((new Date(p.deadline) - new Date(new Date().toDateString())) / 86400000);
  return days < 0 ? `${-days} d late` : days === 0 ? "due today" : days <= 7 ? `due in ${days} d` : dateShort(p.deadline);
}
const late = (p) => p.deadline && !["delivered", "paid"].includes(p.stage) && new Date(p.deadline) < new Date(new Date().toDateString());

async function create() {
  if (!title.value.trim()) return;
  const p = await api("/v1/admin/studio/projects/", { method: "POST", body: { title: title.value.trim() } });
  router.push(`/projects/${p.id}`);
}
</script>

<template>
  <PageHead eyebrow="Studio">
    <template #title>Projects</template>
    <input v-model="q" class="input search" placeholder="Search title or client" @keyup.enter="load" />
    <label class="check"><input v-model="archived" type="checkbox" @change="load" /> Archived</label>
    <button class="btn small primary" @click="adding = !adding">New project</button>
  </PageHead>

  <form v-if="adding" class="panel panel-pad row new" @submit.prevent="create">
    <input v-model="title" class="input" placeholder="Title, e.g. Harbour Lights · Animated music video" autofocus />
    <button class="btn primary small" :disabled="!title.trim()">Create</button>
  </form>

  <Loading v-if="!projects" :error="error" />
  <p v-else-if="!projects.length" class="muted empty">
    {{ archived ? "Nothing archived." : "No projects yet. Accepting a brief opens one, or make one with New project." }}
  </p>
  <div v-else class="board">
    <section v-for="c in columns" :key="c.key" class="col">
      <div class="row head"><span class="label">{{ c.label }}</span><span class="spacer" /><span class="mono muted">{{ c.items.length }}</span></div>
      <RouterLink v-for="p in c.items" :key="p.id" :to="`/projects/${p.id}`" class="card panel">
        <div class="t">{{ p.title }}</div>
        <div class="muted small-text">{{ p.client_name || "No client yet" }}</div>
        <div class="row meta mono">
          <span :class="{ late: late(p) }">{{ due(p) }}</span>
          <span class="spacer" />
          <span v-if="p.files_arrived" :title="`Last file ${ago(p.last_arrival)}`">{{ p.files_arrived }} {{ p.files_arrived === 1 ? "file" : "files" }}</span>
          <span v-if="!p.uploads_open" class="muted">link off</span>
        </div>
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.search { width: 220px; height: 32px; }
.new { margin-bottom: 16px; gap: 10px; }
.new .input { flex: 1; }
.board { display: grid; grid-template-columns: repeat(6, minmax(170px, 1fr)); gap: 12px; overflow-x: auto; padding-bottom: 8px; }
.col { display: grid; gap: 8px; align-content: start; min-height: 120px; }
.head { padding: 0 4px 4px; }
.card { display: grid; gap: 6px; padding: 12px 14px; text-decoration: none; color: var(--cream); transition: border-color 0.2s var(--ease); }
.card:hover { border-color: var(--line-2); }
.t { font: 400 17px/1.2 var(--serif); }
.small-text { font-size: 13px; }
.meta { font-size: 11px; color: var(--cream-2); gap: 8px; }
.late { color: var(--marigold); }
.empty { margin-top: 30px; }
@media (max-width: 820px) { .board { grid-template-columns: repeat(6, 78vw); scroll-snap-type: x mandatory; } .col { scroll-snap-align: start; } }
</style>
