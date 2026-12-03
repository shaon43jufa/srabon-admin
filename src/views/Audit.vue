<script setup>
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../api.js";
import { dateTime } from "../format.js";
import PageHead from "../components/PageHead.vue";
import Pager from "../components/Pager.vue";
import Loading from "../components/Loading.vue";

const route = useRoute();
const router = useRouter();
const page = Number(route.query.page || 1);
const data = ref(null);
const error = ref(null);

onMounted(async () => {
  try {
    data.value = await api("/v1/admin/audit/", { query: { page } });
  } catch (e) {
    error.value = e;
  }
});

function summary(changes) {
  const keys = Object.keys(changes || {});
  if (!keys.length) return "";
  if (keys.every((k) => Array.isArray(changes[k]) && changes[k].length === 2)) {
    return keys.map((k) => `${k}: ${short(changes[k][0])} → ${short(changes[k][1])}`).join(" · ");
  }
  return keys.map((k) => `${k}: ${short(changes[k])}`).join(" · ");
}
const short = (v) => {
  const s = Array.isArray(v) ? v.join(" → ") : String(v ?? "—");
  return s.length > 40 ? s.slice(0, 40) + "…" : s;
};
</script>

<template>
  <PageHead eyebrow="System" title="Audit log" />
  <Loading v-if="!data" :error="error" />
  <div v-else class="panel">
    <p v-if="!data.results.length" class="empty muted">Nothing logged yet.</p>
    <table v-else class="table">
      <thead><tr class="label"><th>When</th><th>Who</th><th>Did</th><th>What</th></tr></thead>
      <tbody>
        <tr v-for="e in data.results" :key="e.id">
          <td class="mono muted nowrap">{{ dateTime(e.created_at) }}</td>
          <td class="mono">{{ e.actor || "—" }}</td>
          <td class="mono">{{ e.action }}</td>
          <td><div>{{ e.target_repr }}</div><div class="muted mono small">{{ summary(e.changes) }}</div></td>
        </tr>
      </tbody>
    </table>
  </div>
  <Pager v-if="data" :page="page" :count="data.count" @go="(p) => router.push({ query: { page: p } })" />
</template>

<style scoped>
.empty { padding: 26px 22px; margin: 0; }
.table thead tr th { padding-top: 16px; }
.nowrap { white-space: nowrap; }
.small { font-size: 11.5px; overflow-wrap: anywhere; }
</style>
