<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../../api.js";
import { dateShort, stateLabel } from "../../format.js";
import PageHead from "../../components/PageHead.vue";
import StatusPill from "../../components/StatusPill.vue";
import Pager from "../../components/Pager.vue";
import Loading from "../../components/Loading.vue";

const route = useRoute();
const router = useRouter();
const tab = computed(() => route.query.tab || "all");
const page = computed(() => Number(route.query.page || 1));
const data = ref(null);
const error = ref(null);

async function load() {
  data.value = null;
  error.value = null;
  const query = { page: page.value };
  if (tab.value === "proposed") query.status = "pending";
  if (tab.value === "deleted") query.deleted = 1;
  try {
    data.value = await api("/v1/admin/gallery/exhibitions/", { query });
  } catch (e) {
    error.value = e;
  }
}
watch(() => route.fullPath, load, { immediate: true });
const go = (q) => router.push({ query: { ...route.query, ...q } });

function when(x) {
  if (x.phase === "open_call" || x.phase === "upcoming" && x.call_opens_at) return `Call ${dateShort(x.call_opens_at)} – ${dateShort(x.call_closes_at)}`;
  if (x.show_opens_at) return `Show ${dateShort(x.show_opens_at)} – ${dateShort(x.show_closes_at)}`;
  return "No dates yet";
}
</script>

<template>
  <PageHead eyebrow="Gallery · gallery.studiosrabon.com/exhibitions" title="Exhibitions">
    <RouterLink to="/gallery/exhibitions/new" class="btn primary">New exhibition</RouterLink>
  </PageHead>
  <div class="tabs bar">
    <button v-for="t in [['all', 'All'], ['proposed', 'Proposed'], ['deleted', 'Deleted']]" :key="t[0]" class="tab"
            :class="{ on: tab === t[0] }" @click="go({ tab: t[0] === 'all' ? undefined : t[0], page: undefined })">{{ t[1] }}</button>
  </div>
  <Loading v-if="!data" :error="error" />
  <div v-else class="panel">
    <p v-if="!data.results.length" class="empty muted">
      {{ tab === "proposed" ? "No proposals waiting." : tab === "deleted" ? "Nothing deleted." : "No exhibitions yet. Make the first open call." }}
    </p>
    <table v-else class="table stack-sm">
      <thead><tr class="label"><th /><th>Exhibition</th><th>When</th><th>Entries</th><th>State</th></tr></thead>
      <tbody>
        <tr v-for="x in data.results" :key="x.id" class="link" @click="router.push(`/gallery/exhibitions/${x.id}`)">
          <td class="th"><img v-if="x.cover" :src="x.cover" alt="" /></td>
          <td><div class="t">{{ x.title }}</div><div class="muted">{{ x.host_name || "Studio Srabon" }}<span v-if="x.host_email"> · {{ x.host_email }}</span></div></td>
          <td class="mono muted">{{ when(x) }}</td>
          <td class="mono" data-k="Entries">
            {{ x.counts.entries }}
            <span v-if="x.counts.pending" class="hot"> · {{ x.counts.pending }} to review</span>
          </td>
          <td><StatusPill :status="x.phase" :label="stateLabel(x.phase)" /></td>
        </tr>
      </tbody>
    </table>
  </div>
  <Pager v-if="data" :page="page" :count="data.count" @go="(p) => go({ page: p })" />
</template>

<style scoped>
.bar { margin-bottom: 16px; }
.empty { padding: 26px 22px; margin: 0; }
.table thead tr th { padding-top: 16px; }
.th { width: 92px; }
.th img { width: 72px; height: 48px; object-fit: cover; border-radius: 6px; display: block; }
.t { font-weight: 600; }
.hot { color: var(--marigold); }
@media (max-width: 760px) { .th { display: none; } }
</style>
