<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../../api.js";
import { ago, money } from "../../format.js";
import PageHead from "../../components/PageHead.vue";
import StatusPill from "../../components/StatusPill.vue";
import Pager from "../../components/Pager.vue";
import Loading from "../../components/Loading.vue";

const route = useRoute();
const router = useRouter();
const tab = computed(() => route.query.tab || "open");
const page = computed(() => Number(route.query.page || 1));
const data = ref(null);
const error = ref(null);
const counts = ref(null);
const search = ref(route.query.search || "");

const TABS = [
  ["to_confirm", "Says paid", "to_confirm"],
  ["to_ship", "To ship", "to_ship"],
  ["open", "Open", null],
  ["pending", "Waiting for payment", "pending"],
  ["shipped", "Shipped", null],
  ["closed", "Closed", null],
  ["all", "All", null],
];

async function load() {
  data.value = null;
  error.value = null;
  try {
    data.value = await api("/v1/admin/store/orders/", { query: { page: page.value, status: tab.value === "all" ? "" : tab.value, search: route.query.search } });
  } catch (e) {
    error.value = e;
  }
}
watch(() => route.fullPath, load, { immediate: true });
onMounted(async () => { counts.value = await api("/v1/admin/store/counts/").catch(() => null); });
const go = (q) => router.push({ query: { ...route.query, ...q } });

function what(o) {
  const first = o.items[0];
  if (!first) return "";
  const more = o.items.length - 1;
  return `${first.quantity > 1 ? `${first.quantity} × ` : ""}${first.title}${more ? ` + ${more} more` : ""}`;
}
function next(o) {
  if (o.status === "pending") return o.reported_paid_at ? `Says paid · ${o.payment_reference}` : `Pay by ${new Date(o.pay_by).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
  if (o.status === "paid" && o.needs_shipping) return "Ship it";
  if (o.status === "shipped") return o.tracking ? `Tracking ${o.tracking}` : "On its way";
  return "";
}
const pillStatus = (o) => (o.status === "pending" ? (o.reported_paid_at ? "says_paid" : "awaiting") : o.status === "paid" && o.needs_shipping ? "to_ship" : o.status);
const pillLabel = (o) => (o.status === "pending" && o.reported_paid_at ? "Says paid" : o.status === "paid" && o.needs_shipping ? "To ship" : o.status_label);
</script>

<template>
  <PageHead eyebrow="Store · orders" title="Orders" />
  <div class="row bar">
    <div class="tabs">
      <button v-for="t in TABS" :key="t[0]" class="tab" :class="{ on: tab === t[0] }" @click="go({ tab: t[0] === 'open' ? undefined : t[0], page: undefined })">
        {{ t[1] }}<span v-if="t[2] && counts && counts[t[2]]" :class="t[2] === 'pending' ? 'n muted' : 'n'">{{ counts[t[2]] }}</span>
      </button>
    </div>
    <span class="spacer" />
    <form class="row" @submit.prevent="go({ search: search || undefined, page: undefined })">
      <input v-model="search" class="input small-in" placeholder="Number, name or email" />
    </form>
  </div>
  <Loading v-if="!data" :error="error" />
  <div v-else class="panel">
    <p v-if="!data.results.length" class="empty muted">{{ tab === "to_confirm" ? "Nobody is waiting for a payment check." : tab === "to_ship" ? "Nothing to ship." : "No orders here." }}</p>
    <table v-else class="table stack-sm">
      <thead><tr class="label"><th>Order</th><th>Buyer</th><th>What</th><th class="r">Total</th><th>Next</th><th>Status</th></tr></thead>
      <tbody>
        <tr v-for="o in data.results" :key="o.id" class="link" @click="router.push(`/store/orders/${o.id}`)">
          <td><div class="mono t">{{ o.number }}</div><div class="mono muted">{{ ago(o.created_at) }}</div></td>
          <td><div>{{ o.name }}</div><div class="muted">{{ o.country }}</div></td>
          <td class="what">{{ what(o) }}</td>
          <td class="mono r">{{ money(o.total, o.currency) }}</td>
          <td class="muted next">{{ next(o) }}</td>
          <td><StatusPill :status="pillStatus(o)" :label="pillLabel(o)" /></td>
        </tr>
      </tbody>
    </table>
  </div>
  <Pager v-if="data" :page="page" :count="data.count" @go="(p) => go({ page: p })" />
</template>

<style scoped>
.bar { margin-bottom: 16px; }
.small-in { width: 240px; height: 34px; padding: 6px 12px; }
.empty { padding: 26px 22px; margin: 0; }
.table thead tr th { padding-top: 16px; }
.t { font-weight: 600; }
.r { text-align: right; white-space: nowrap; }
.what { max-width: 26ch; }
.next { max-width: 22ch; font-size: 13px; }
@media (max-width: 760px) { .small-in { width: 100%; } .bar form { flex: 1 1 100%; } .bar .spacer { display: none; } .what, .next { max-width: none; } }
</style>
