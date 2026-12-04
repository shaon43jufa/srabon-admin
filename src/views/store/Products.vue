<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../../api.js";
import { money } from "../../format.js";
import PageHead from "../../components/PageHead.vue";
import Pager from "../../components/Pager.vue";
import Loading from "../../components/Loading.vue";

const route = useRoute();
const router = useRouter();
const page = computed(() => Number(route.query.page || 1));
const kind = computed(() => route.query.kind || "");
const data = ref(null);
const error = ref(null);
const search = ref(route.query.search || "");

async function load() {
  data.value = null;
  try {
    data.value = await api("/v1/admin/store/products/", { query: { page: page.value, kind: kind.value, search: route.query.search } });
  } catch (e) {
    error.value = e;
  }
}
watch(() => route.fullPath, load, { immediate: true });
const go = (q) => router.push({ query: { ...route.query, ...q } });
const KIND = { download: "Download", print: "Print", original: "Original" };
function stock(p) {
  if (p.kind === "download" || p.stock === null) return "";
  return p.stock === 0 ? "Sold out" : `${p.stock} left`;
}
</script>

<template>
  <PageHead eyebrow="Store · store.studiosrabon.com" title="Products">
    <RouterLink to="/store/products/new" class="btn primary">New product</RouterLink>
  </PageHead>
  <div class="row bar">
    <div class="tabs">
      <button class="tab" :class="{ on: !kind }" @click="go({ kind: undefined, page: undefined })">All</button>
      <button class="tab" :class="{ on: kind === 'digital' }" @click="go({ kind: 'digital', page: undefined })">Digital</button>
      <button class="tab" :class="{ on: kind === 'physical' }" @click="go({ kind: 'physical', page: undefined })">Prints & originals</button>
    </div>
    <span class="spacer" />
    <form class="row" @submit.prevent="go({ search: search || undefined, page: undefined })">
      <input v-model="search" class="input small-in" placeholder="Title or artist" />
    </form>
  </div>
  <Loading v-if="!data" :error="error" />
  <template v-else>
    <p v-if="!data.results.length" class="panel panel-pad muted">No products yet. Add one; it stays a draft until you publish it.</p>
    <div v-else class="grid">
      <RouterLink v-for="p in data.results" :key="p.id" :to="`/store/products/${p.id}`" class="tile panel" :class="{ draft: !p.is_published }">
        <div class="well"><img v-if="p.images[0]" :src="p.images[0].thumb" :alt="p.title" loading="lazy" /><span v-else class="muted">No image</span></div>
        <div class="meta">
          <div class="top"><span class="t">{{ p.title }}</span><span class="mono">{{ money(p.price_usd) }}</span></div>
          <div class="flags mono">
            <span>{{ KIND[p.kind] }}</span>
            <span v-if="!p.is_published" class="warn">Draft</span>
            <span v-if="p.is_featured" class="on">Featured</span>
            <span v-if="stock(p)" :class="{ warn: p.stock !== null && p.stock <= 2 }">{{ stock(p) }}</span>
            <span v-if="p.kind === 'download' && !p.has_file" class="warn">No file</span>
            <span v-if="p.sold" class="muted">{{ p.sold }} sold</span>
          </div>
        </div>
      </RouterLink>
    </div>
  </template>
  <Pager v-if="data" :page="page" :count="data.count" @go="(p) => go({ page: p })" />
</template>

<style scoped>
.bar { margin-bottom: 16px; }
.small-in { width: 240px; height: 34px; padding: 6px 12px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
@media (max-width: 760px) { .grid { grid-template-columns: 1fr 1fr; gap: 10px; } .small-in { width: 100%; } .bar form { flex: 1 1 100%; } .bar .spacer { display: none; } }
.tile { text-decoration: none; overflow: hidden; transition: border-color .2s var(--ease); }
.tile:hover { border-color: var(--line-2); }
.tile.draft .well img { opacity: .55; }
.well { aspect-ratio: 4 / 3; display: grid; place-items: center; background: var(--night); padding: 12px; overflow: hidden; }
.well img { width: 100%; height: 100%; object-fit: contain; display: block; }
.meta { padding: 12px 14px 14px; display: grid; gap: 6px; }
.top { display: flex; justify-content: space-between; gap: 10px; align-items: baseline; }
.t { font-weight: 600; }
.flags { display: flex; flex-wrap: wrap; gap: 6px 10px; font-size: 11px; color: var(--cream-2); }
.flags .on { color: var(--rain); }
.flags .warn { color: var(--marigold); }
</style>
