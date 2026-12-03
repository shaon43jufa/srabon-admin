<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../api.js";
import { ago } from "../format.js";
import PageHead from "../components/PageHead.vue";
import StatusPill from "../components/StatusPill.vue";
import Pager from "../components/Pager.vue";
import Loading from "../components/Loading.vue";

const route = useRoute();
const router = useRouter();
const tabs = [
  { value: "new", label: "New" },
  { value: "asked", label: "Asked" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
  { value: "archived", label: "Archived" },
  { value: "", label: "All" },
];
const status = route.query.status ?? "new";
const page = Number(route.query.page || 1);
const q = ref(route.query.q || "");
const data = ref(null);
const error = ref(null);
const search = ref(null);

function go(changes) {
  router.push({ query: { status, q: q.value || undefined, page: undefined, ...changes } });
}

function onKey(e) {
  if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
    e.preventDefault();
    search.value?.focus();
  }
}

onMounted(async () => {
  window.addEventListener("keydown", onKey);
  try {
    data.value = await api("/v1/admin/studio/briefs/", { query: { status, q: q.value, page } });
  } catch (e) {
    error.value = e;
  }
});
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <PageHead eyebrow="Studio" title="Briefs" />

  <div class="row tools">
    <div class="tabs">
      <button v-for="t in tabs" :key="t.value" class="tab" :class="{ on: status === t.value }" @click="go({ status: t.value })">
        {{ t.label }}
      </button>
    </div>
    <span class="spacer" />
    <form class="search" @submit.prevent="go({})">
      <input ref="search" v-model="q" class="input" placeholder="Search name, email, song…   /" />
    </form>
  </div>

  <Loading v-if="!data" :error="error" />
  <div v-else class="panel">
    <p v-if="!data.results.length" class="empty muted">
      {{ q ? "No brief matches that search." : status === "new" ? "No new briefs. Every brief has an answer." : "Nothing here yet." }}
    </p>
    <table v-else class="table">
      <thead>
        <tr class="label"><th>#</th><th>From</th><th>Service</th><th>Budget</th><th>Received</th><th>Status</th></tr>
      </thead>
      <tbody>
        <tr v-for="b in data.results" :key="b.id" class="link" @click="router.push(`/briefs/${b.id}`)">
          <td class="mono muted">{{ b.id }}</td>
          <td>
            <div class="who">{{ b.name }}</div>
            <div class="muted small">{{ b.artist && b.artist !== b.name ? b.artist + " · " : "" }}{{ b.email }}</div>
          </td>
          <td>{{ b.service_label }}</td>
          <td class="mono">{{ b.budget_label }}</td>
          <td class="mono muted">{{ ago(b.created_at) }}</td>
          <td><StatusPill :status="b.status" :label="b.status_label" /></td>
        </tr>
      </tbody>
    </table>
  </div>
  <Pager v-if="data" :page="page" :count="data.count" @go="(p) => router.push({ query: { ...route.query, page: p } })" />
</template>

<style scoped>
.tools { margin-bottom: 16px; }
.search { width: min(320px, 100%); }
.empty { padding: 26px 22px; margin: 0; }
.table thead tr th { padding-top: 16px; }
.who { font-weight: 600; }
.small { font-size: 12.5px; }
@media (max-width: 820px) {
  .tools .spacer { display: none; }
  .search { width: 100%; }
  .table thead { display: none; }
  .table tr { display: grid; grid-template-columns: 1fr auto; gap: 2px 12px; padding: 14px 16px; border-top: 1px solid var(--line); }
  .table td { border: 0; padding: 0; }
  .table td:nth-child(1), .table td:nth-child(4) { display: none; }
  .table td:nth-child(2) { grid-column: 1; }
  .table td:nth-child(6) { grid-column: 2; grid-row: 1; }
  .table td:nth-child(3), .table td:nth-child(5) { font-size: 12.5px; color: var(--muted); }
}
</style>
