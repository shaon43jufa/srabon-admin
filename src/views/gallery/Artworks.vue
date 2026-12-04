<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../../api.js";
import PageHead from "../../components/PageHead.vue";
import Pager from "../../components/Pager.vue";
import Loading from "../../components/Loading.vue";

const route = useRoute();
const router = useRouter();
const page = computed(() => Number(route.query.page || 1));
const curated = computed(() => route.query.curated === "1");
const data = ref(null);
const error = ref(null);
const search = ref(route.query.search || "");

async function load() {
  data.value = null;
  try {
    data.value = await api("/v1/admin/gallery/artworks/", { query: { page: page.value, curated: curated.value ? 1 : "", search: route.query.search } });
  } catch (e) {
    error.value = e;
  }
}
watch(() => route.fullPath, load, { immediate: true });
const go = (q) => router.push({ query: { ...route.query, ...q } });
const filtered = computed(() => data.value?.results || []);
</script>

<template>
  <PageHead eyebrow="Gallery · gallery.studiosrabon.com/artworks" title="Artworks">
    <RouterLink to="/gallery/artworks/new" class="btn primary">New artwork</RouterLink>
  </PageHead>
  <div class="row bar">
    <div class="tabs">
      <button class="tab" :class="{ on: !curated }" @click="go({ curated: undefined, page: undefined })">All</button>
      <button class="tab" :class="{ on: curated }" @click="go({ curated: '1', page: undefined })">In the collection</button>
    </div>
    <span class="spacer" />
    <form class="row" @submit.prevent="go({ search: search || undefined, page: undefined })">
      <input v-model="search" class="input small-in" placeholder="Title or artist" />
    </form>
  </div>
  <Loading v-if="!data" :error="error" />
  <template v-else>
    <p v-if="!filtered.length" class="panel panel-pad muted">No artworks yet. Add one, or they arrive with artists' auction proposals.</p>
    <div v-else class="grid">
      <RouterLink v-for="a in filtered" :key="a.id" :to="`/gallery/artworks/${a.id}`" class="tile panel">
        <div class="well"><img v-if="a.thumb" :src="a.thumb" :alt="a.title" loading="lazy" /></div>
        <div class="meta">
          <div class="t">{{ a.title }}</div>
          <div class="muted">{{ a.artist }}<span v-if="a.year"> · {{ a.year }}</span></div>
          <div class="flags mono">
            <span v-if="a.is_curated" class="on">Collection</span>
            <span v-for="au in a.auctions" :key="au.id">Auction: {{ au.state }}</span>
            <span v-if="a.owner_email" class="muted">From {{ a.owner_email }}</span>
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
.well { aspect-ratio: 4 / 3; display: grid; place-items: center; background: var(--night); padding: 12px; overflow: hidden; }
.well img { width: 100%; height: 100%; object-fit: contain; display: block; }
.meta { padding: 12px 14px 14px; display: grid; gap: 4px; }
.t { font-weight: 600; }
.flags { display: flex; flex-wrap: wrap; gap: 6px 10px; font-size: 11px; color: var(--cream-2); }
.flags .on { color: var(--rain); }
</style>
