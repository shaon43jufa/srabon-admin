<script setup>
import { onMounted, ref } from "vue";
import { api } from "../api.js";
import { dateTime } from "../format.js";
import PageHead from "../components/PageHead.vue";
import Loading from "../components/Loading.vue";

const s = ref(null);
const error = ref(null);
const fieldErrors = ref({});
const busy = ref(false);
const saved = ref("");

onMounted(async () => {
  try {
    s.value = await api("/v1/admin/content/settings/");
  } catch (e) {
    error.value = e;
  }
});

async function save() {
  busy.value = true;
  saved.value = "";
  fieldErrors.value = {};
  try {
    s.value = await api("/v1/admin/content/settings/", { method: "PATCH", body: s.value });
    saved.value = "Saved. The sites pick this up on their next load.";
  } catch (e) {
    fieldErrors.value = e.data || {};
    if (!Object.keys(fieldErrors.value).length) error.value = e;
  } finally {
    busy.value = false;
  }
}

const err = (name) => (fieldErrors.value[name] || []).join(" ");
</script>

<template>
  <PageHead eyebrow="Content · every site reads these" title="Site settings" />
  <Loading v-if="!s" :error="error" />
  <form v-else class="stack" @submit.prevent="save">
    <section class="panel panel-pad stack">
      <div class="label">Booking</div>
      <label class="check"><input v-model="s.booking_open" type="checkbox" /> Booking is open (the Book button works)</label>
      <label class="field"><span class="label">Note next to the Book button</span>
        <input v-model="s.booking_note" class="input" placeholder="Booking for January" maxlength="200" /></label>
    </section>
    <section class="panel panel-pad stack">
      <div class="label">Announcement banner (leave empty for none)</div>
      <div class="two">
        <label class="field"><span class="label">Text</span><input v-model="s.announcement" class="input" maxlength="200" /></label>
        <label class="field"><span class="label">Link</span><input v-model="s.announcement_link" class="input" type="url" /></label>
      </div>
      <p v-if="err('announcement_link')" class="error">{{ err("announcement_link") }}</p>
    </section>
    <section class="panel panel-pad stack">
      <div class="label">Contact</div>
      <div class="two">
        <label class="field"><span class="label">Email</span><input v-model="s.contact_email" class="input" type="email" /></label>
        <label class="field"><span class="label">WhatsApp</span><input v-model="s.whatsapp" class="input" placeholder="+880…" /></label>
        <label class="field"><span class="label">Instagram</span><input v-model="s.instagram" class="input" type="url" /></label>
        <label class="field"><span class="label">YouTube</span><input v-model="s.youtube" class="input" type="url" /></label>
        <label class="field"><span class="label">Behance</span><input v-model="s.behance" class="input" type="url" /></label>
      </div>
      <p v-for="name in ['contact_email', 'instagram', 'youtube', 'behance']" v-show="err(name)" :key="name" class="error">{{ name }}: {{ err(name) }}</p>
    </section>
    <div class="row">
      <span class="muted mono small">Last changed {{ dateTime(s.updated_at) }}</span>
      <span class="spacer" />
      <span v-if="saved" class="note">{{ saved }}</span>
      <button class="btn primary" :disabled="busy">{{ busy ? "Saving…" : "Save" }}</button>
    </div>
    <p v-if="error" class="error">{{ error.message }}</p>
  </form>
</template>

<style scoped>
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.small { font-size: 11.5px; }
@media (max-width: 700px) { .two { grid-template-columns: 1fr; } }
</style>
