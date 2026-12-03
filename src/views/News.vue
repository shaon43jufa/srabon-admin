<script setup>
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../api.js";
import { dateShort } from "../format.js";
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
    data.value = await api("/v1/admin/content/news/", { query: { page } });
  } catch (e) {
    error.value = e;
  }
});
</script>

<template>
  <PageHead eyebrow="Content · studiosrabon.com/news" title="News">
    <RouterLink to="/content/news/new" class="btn primary">New post</RouterLink>
  </PageHead>
  <Loading v-if="!data" :error="error" />
  <div v-else class="panel">
    <p v-if="!data.results.length" class="empty muted">No posts yet.</p>
    <table v-else class="table">
      <thead><tr class="label"><th>Title</th><th>Date</th><th>State</th></tr></thead>
      <tbody>
        <tr v-for="p in data.results" :key="p.id" class="link" @click="router.push(`/content/news/${p.id}`)">
          <td><div class="t">{{ p.title }}</div><div class="muted">{{ p.summary }}</div></td>
          <td class="mono muted">{{ dateShort(p.published_at) }}</td>
          <td class="mono" :class="p.is_published ? '' : 'muted'">{{ p.is_published ? "Published" : "Draft" }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  <Pager v-if="data" :page="page" :count="data.count" @go="(p) => router.push({ query: { page: p } })" />
</template>

<style scoped>
.empty { padding: 26px 22px; margin: 0; }
.table thead tr th { padding-top: 16px; }
.t { font-weight: 600; }
</style>
