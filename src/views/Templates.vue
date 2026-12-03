<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { api } from "../api.js";
import { ago } from "../format.js";
import PageHead from "../components/PageHead.vue";
import Loading from "../components/Loading.vue";

const router = useRouter();
const list = ref(null);
const error = ref(null);
onMounted(async () => {
  try {
    list.value = await api("/v1/admin/mail/templates/");
  } catch (e) {
    error.value = e;
  }
});
</script>

<template>
  <PageHead eyebrow="Email" title="Templates" />
  <Loading v-if="!list" :error="error" />
  <div v-else class="panel">
    <table class="table">
      <thead><tr class="label"><th>Template</th><th>Subject</th><th>Changed</th><th></th></tr></thead>
      <tbody>
        <tr v-for="t in list" :key="t.id" class="link" @click="router.push(`/email/templates/${t.id}`)">
          <td><div class="t">{{ t.name }}</div><div class="muted small">{{ t.description }}</div></td>
          <td class="mono">{{ t.subject }}</td>
          <td class="mono muted">{{ ago(t.updated_at) }}</td>
          <td class="mono" :class="t.is_active ? '' : 'off'">{{ t.is_active ? "On" : "Off" }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table thead tr th { padding-top: 16px; }
.t { font-weight: 600; }
.small { font-size: 12.5px; }
.off { color: var(--danger); }
</style>
