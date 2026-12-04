<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../../api.js";
import { dateTime, money, stateLabel } from "../../format.js";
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
  try {
    data.value = await api("/v1/admin/gallery/auctions/", { query: { page: page.value, deleted: tab.value === "deleted" ? 1 : "" } });
  } catch (e) {
    error.value = e;
  }
}
watch(() => route.fullPath, load, { immediate: true });
const go = (q) => router.push({ query: { ...route.query, ...q } });

const groups = { proposed: ["proposed"], live: ["live", "upcoming"], ended: ["ended"], other: ["draft", "rejected", "cancelled"] };
const rows = computed(() => {
  const all = data.value?.results || [];
  return groups[tab.value] ? all.filter((a) => groups[tab.value].includes(a.state)) : all;
});
const count = (t) => (data.value?.results || []).filter((a) => groups[t].includes(a.state)).length;

function price(a) {
  if (a.state === "ended") return a.final_price ? `Sold ${money(a.final_price, a.currency)}` : a.current && !a.reserve_met ? "Reserve not met" : "Not sold";
  return a.current ? money(a.current, a.currency) : `from ${money(a.starting_price, a.currency)}`;
}
function when(a) {
  if (!a.starts_at) return "No dates yet";
  if (a.state === "upcoming") return `Opens ${dateTime(a.starts_at)}`;
  return `${a.state === "ended" ? "Ended" : "Ends"} ${dateTime(a.ends_at)}`;
}
</script>

<template>
  <PageHead eyebrow="Gallery · gallery.studiosrabon.com/auctions" title="Auctions">
    <RouterLink to="/gallery/auctions/new" class="btn primary">New auction</RouterLink>
  </PageHead>
  <div class="tabs bar">
    <button class="tab" :class="{ on: tab === 'all' }" @click="go({ tab: undefined, page: undefined })">All</button>
    <button v-for="t in [['proposed', 'Proposed'], ['live', 'Live & upcoming'], ['ended', 'Ended'], ['other', 'Drafts & closed']]" :key="t[0]"
            class="tab" :class="{ on: tab === t[0] }" @click="go({ tab: t[0], page: undefined })">
      {{ t[1] }}<span v-if="data && count(t[0])" :class="t[0] === 'proposed' ? 'n' : 'n muted'">{{ count(t[0]) }}</span>
    </button>
    <button class="tab" :class="{ on: tab === 'deleted' }" @click="go({ tab: 'deleted', page: undefined })">Deleted</button>
  </div>
  <Loading v-if="!data" :error="error" />
  <div v-else class="panel">
    <p v-if="!rows.length" class="empty muted">{{ data.results.length ? "Nothing in this group." : "No auctions yet." }}</p>
    <table v-else class="table stack-sm">
      <thead><tr class="label"><th /><th>Lot</th><th>When</th><th class="r">Price</th><th class="r">Bids</th><th>State</th></tr></thead>
      <tbody>
        <tr v-for="a in rows" :key="a.id" class="link" @click="router.push(`/gallery/auctions/${a.id}`)">
          <td class="th"><img v-if="a.artwork_data?.thumb" :src="a.artwork_data.thumb" alt="" /></td>
          <td><div class="t">{{ a.title }}</div><div class="muted">{{ a.artwork_data?.artist }}<span v-if="a.seller_email"> · from {{ a.seller_email }}</span></div></td>
          <td class="mono muted">{{ when(a) }}</td>
          <td class="mono r">{{ price(a) }}</td>
          <td class="mono r" data-k="Bids">{{ a.bid_count }}</td>
          <td><StatusPill :status="a.state" :label="stateLabel(a.state)" /></td>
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
.th { width: 76px; }
.th img { width: 56px; height: 56px; object-fit: contain; background: var(--night); border-radius: 6px; display: block; }
.t { font-weight: 600; }
.r { text-align: right; white-space: nowrap; }
@media (max-width: 760px) { .th { display: none; } }
</style>
