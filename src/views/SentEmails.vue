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
const open = ref(null);

onMounted(async () => {
  try {
    data.value = await api("/v1/admin/mail/sent/", { query: { page } });
  } catch (e) {
    error.value = e;
  }
});
</script>

<template>
  <PageHead eyebrow="Email" title="Sent" />
  <Loading v-if="!data" :error="error" />
  <div v-else class="panel">
    <p v-if="!data.results.length" class="empty muted">No emails sent yet.</p>
    <div v-for="m in data.results" :key="m.id" class="mail" :class="{ open: open === m.id }">
      <button class="head" @click="open = open === m.id ? null : m.id">
        <span class="mono state" :class="m.ok ? 'ok' : 'bad'">{{ m.ok ? "Sent" : "Failed" }}</span>
        <span class="subject">{{ m.subject }}</span>
        <span class="muted to">{{ m.to }}</span>
        <span class="mono muted when">{{ dateTime(m.created_at) }}</span>
      </button>
      <div v-if="open === m.id" class="body stack">
        <p v-if="!m.ok" class="error mono">{{ m.error }}</p>
        <div class="mono muted small">{{ m.template_key || "written by hand" }}<template v-if="m.related_type"> · {{ m.related_type }} #{{ m.related_id }}</template></div>
        <div class="prose">{{ m.body }}</div>
      </div>
    </div>
  </div>
  <Pager v-if="data" :page="page" :count="data.count" @go="(p) => router.push({ query: { page: p } })" />
</template>

<style scoped>
.empty { padding: 26px 22px; margin: 0; }
.mail { border-top: 1px solid var(--line); }
.mail:first-child { border-top: 0; }
.head {
  display: grid; grid-template-columns: 64px minmax(0, 1fr) minmax(0, 220px) 170px; gap: 14px; align-items: center;
  width: 100%; background: none; border: 0; color: inherit; font: inherit; text-align: left; padding: 13px 20px; cursor: pointer;
}
.head:hover { background: rgba(127, 166, 201, 0.06); }
.subject, .to { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.state { font-size: 11px; }
.ok { color: var(--ok); }
.bad { color: var(--danger); }
.body { padding: 4px 20px 20px 98px; --gap: 10px; }
.small { font-size: 11.5px; }
@media (max-width: 820px) {
  .head { grid-template-columns: 56px 1fr; }
  .to, .when { grid-column: 2; }
  .body { padding-left: 20px; }
}
</style>
