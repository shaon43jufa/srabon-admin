<script setup>
// One project: the details, money, the client's upload link, and every file that crossed.
import { computed, onMounted, ref } from "vue";
import { api } from "../api.js";
import { dateShort, dateTime } from "../format.js";
import PageHead from "../components/PageHead.vue";
import ConfirmButton from "../components/ConfirmButton.vue";
import Loading from "../components/Loading.vue";

const props = defineProps({ id: String });
const STAGES = [
  ["brief", "Brief"], ["style_frame", "Style frame"], ["animatic", "Animatic"],
  ["final", "Final"], ["delivered", "Delivered"], ["paid", "Paid"],
];
const SERVICES = [
  ["", "—"], ["line_art", "Line-art lyric video"], ["animated_mv", "Animated music video"], ["canvas", "Spotify Canvas"],
  ["story", "Story / campaign film"], ["other", "Something else"],
];
const FIELDS = ["title", "client_name", "client_email", "service", "stage", "deadline", "price", "paid", "notes",
  "upload_note", "uploads_open", "archived"];

const project = ref(null);
const form = ref({});
const files = ref([]);
const error = ref(null);
const saving = ref(false);
const saved = ref("");
const copied = ref("");

const dirty = computed(() => project.value && FIELDS.some((f) => String(form.value[f] ?? "") !== String(project.value[f] ?? "")));
const owed = computed(() => {
  const price = Number(form.value.price || 0), paid = Number(form.value.paid || 0);
  return price ? price - paid : null;
});

function take(p) {
  project.value = p;
  form.value = Object.fromEntries(FIELDS.map((f) => [f, p[f] ?? ""]));
}

async function loadFiles() {
  files.value = await api(`/v1/admin/studio/projects/${props.id}/files/`);
}

onMounted(async () => {
  try {
    take(await api(`/v1/admin/studio/projects/${props.id}/`));
    await loadFiles();
  } catch (e) {
    error.value = e.status === 404 ? "There's no project with that number." : e;
  }
});

async function save() {
  saving.value = true;
  saved.value = "";
  try {
    const body = { ...form.value, deadline: form.value.deadline || null, price: form.value.price === "" ? null : form.value.price };
    take(await api(`/v1/admin/studio/projects/${props.id}/`, { method: "PATCH", body }));
    saved.value = "Saved.";
  } catch (e) {
    saved.value = e.message;
  } finally {
    saving.value = false;
  }
}

async function newLink() {
  take(await api(`/v1/admin/studio/projects/${props.id}/new-link/`, { method: "POST" }));
  copied.value = "New link made. The old one no longer works.";
}

async function copy(text, what) {
  try {
    await navigator.clipboard.writeText(text);
    copied.value = `${what} copied.`;
  } catch {
    copied.value = "Couldn't copy. Select the link and copy it.";
  }
}

function size(n) {
  if (n < 1000) return `${n} bytes`;
  const u = ["KB", "MB", "GB", "TB"];
  let i = -1;
  do { n /= 1000; i++; } while (n >= 1000 && i < 3);
  return `${n.toFixed(n >= 100 ? 0 : 1)} ${u[i]}`;
}
</script>

<template>
  <Loading v-if="!project" :error="error" />
  <template v-else>
    <PageHead :eyebrow="`Project #${project.id} · ${project.stage_label}`">
      <template #title>{{ project.title }}</template>
      <RouterLink v-if="project.brief" :to="`/briefs/${project.brief}`" class="btn small">Brief #{{ project.brief }}</RouterLink>
      <RouterLink to="/projects" class="btn small">← Projects</RouterLink>
    </PageHead>

    <div class="grid">
      <div class="stack">
        <section class="panel panel-pad stack">
          <div class="row"><span class="label">Uploads</span><span class="spacer" />
            <span class="mono muted">{{ project.uploads_open ? "link is on" : "link is off" }}</span></div>
          <div class="link mono">{{ project.upload_link }}</div>
          <div class="row wrap">
            <button class="btn small primary" @click="copy(project.upload_link, 'Client link')">Copy client link</button>
            <a class="btn small" :href="project.upload_link" target="_blank" rel="noopener">Open (send as the studio) ↗</a>
            <a v-if="project.drive_folder_link" class="btn small" :href="project.drive_folder_link" target="_blank" rel="noopener">Drive folder ↗</a>
            <span class="spacer" />
            <ConfirmButton label="New link" confirm-label="Old link stops working. Sure?" @confirm="newLink" />
          </div>
          <p v-if="copied" class="note">{{ copied }}</p>
          <label class="field"><span class="label">Note on the upload page (what you need from them)</span>
            <input v-model="form.upload_note" class="input" maxlength="500" placeholder="The final mix (WAV) and the lyric sheet." /></label>
          <label class="check"><input v-model="form.uploads_open" type="checkbox" /> Client can send files</label>
        </section>

        <section class="panel panel-pad stack">
          <div class="row"><span class="label">Files that crossed</span><span class="spacer" /><span class="mono muted">{{ files.filter(f => f.status === "done").length }}</span></div>
          <p v-if="!files.length" class="muted">Nothing yet. Files show up here the moment they reach Drive.</p>
          <table v-else class="table">
            <tbody>
              <tr v-for="f in files" :key="f.id" :class="f.status">
                <td class="nm">
                  <a v-if="f.drive_link" :href="f.drive_link" target="_blank" rel="noopener">{{ f.name }}</a><template v-else>{{ f.name }}</template>
                  <div v-if="f.note" class="muted small-text">“{{ f.note }}”</div>
                </td>
                <td class="mono">{{ size(f.size) }}</td>
                <td class="mono">{{ f.by === "studio" ? "you" : "client" }}</td>
                <td class="mono" :title="f.error">{{ f.status === "done" ? dateTime(f.finished_at) : f.status_label }}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      <aside class="stack">
        <section class="panel panel-pad stack">
          <label class="field"><span class="label">Title</span><input v-model="form.title" class="input" /></label>
          <label class="field"><span class="label">Stage</span>
            <select v-model="form.stage" class="select"><option v-for="[v, l] in STAGES" :key="v" :value="v">{{ l }}</option></select></label>
          <label class="field"><span class="label">Service</span>
            <select v-model="form.service" class="select"><option v-for="[v, l] in SERVICES" :key="v" :value="v">{{ l }}</option></select></label>
          <label class="field"><span class="label">Deadline</span><input v-model="form.deadline" type="date" class="input" /></label>
          <div class="two">
            <label class="field"><span class="label">Price $</span><input v-model="form.price" type="number" min="0" step="1" class="input" /></label>
            <label class="field"><span class="label">Paid $</span><input v-model="form.paid" type="number" min="0" step="1" class="input" /></label>
          </div>
          <div v-if="owed !== null" class="mono muted">{{ owed > 0 ? `$${owed} still to come` : "Paid in full" }}</div>
          <label class="field"><span class="label">Client</span><input v-model="form.client_name" class="input" /></label>
          <label class="field"><span class="label">Client email</span><input v-model="form.client_email" type="email" class="input" /></label>
          <label class="field"><span class="label">Notes (private)</span><textarea v-model="form.notes" class="textarea" rows="5" /></label>
          <label class="check"><input v-model="form.archived" type="checkbox" /> Archived</label>
          <div class="row">
            <span v-if="saved && !dirty" class="note">{{ saved }}</span>
            <span class="spacer" />
            <button class="btn primary small" :disabled="!dirty || saving" @click="save">{{ saving ? "Saving…" : "Save" }}</button>
          </div>
        </section>
        <div class="mono muted small-text">Opened {{ dateShort(project.created_at) }}</div>
      </aside>
    </div>
  </template>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; align-items: start; }
.link { padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; overflow-wrap: anywhere; font-size: 13px; color: var(--cream-2); }
.wrap { flex-wrap: wrap; gap: 8px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.table { width: 100%; border-collapse: collapse; }
.table td { padding: 10px 8px; border-top: 1px solid var(--line); font-size: 14px; vertical-align: top; }
.table td.mono { font-size: 12px; color: var(--cream-2); white-space: nowrap; }
.table .nm { overflow-wrap: anywhere; }
.table tr.failed td { color: var(--muted); }
.small-text { font-size: 12px; }
@media (max-width: 980px) { .grid { grid-template-columns: 1fr; } }
</style>
