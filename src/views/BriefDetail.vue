<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { api } from "../api.js";
import { dateShort, dateTime } from "../format.js";
import PageHead from "../components/PageHead.vue";
import StatusPill from "../components/StatusPill.vue";
import ConfirmButton from "../components/ConfirmButton.vue";
import Loading from "../components/Loading.vue";

const props = defineProps({ id: String });
const brief = ref(null);
const error = ref(null);

// status + notes
const status = ref("");
const notes = ref("");
const saving = ref(false);
const saved = ref("");

// reply
const reply = ref(null); // { action, to, subject, body }
const replyError = ref("");
const sending = ref(false);
const sent = ref("");

const statuses = [
  ["new", "New"], ["asked", "Asked a question"], ["accepted", "Accepted"], ["declined", "Declined"], ["archived", "Archived"],
];
const actions = [
  { value: "accept", label: "Accept" },
  { value: "ask", label: "Ask a question" },
  { value: "decline", label: "Decline" },
];
const dirty = computed(() => brief.value && (status.value !== brief.value.status || notes.value !== brief.value.staff_notes));

function take(b) {
  if (brief.value) window.dispatchEvent(new Event("srabon:counts"));
  brief.value = b;
  status.value = b.status;
  notes.value = b.staff_notes;
}

onMounted(async () => {
  window.addEventListener("keydown", onKey);
  try {
    take(await api(`/v1/admin/studio/briefs/${props.id}/`));
  } catch (e) {
    error.value = e.status === 404 ? "There's no brief with that number." : e;
  }
});
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));

async function save() {
  saving.value = true;
  saved.value = "";
  try {
    take(await api(`/v1/admin/studio/briefs/${props.id}/`, { method: "PATCH", body: { status: status.value, staff_notes: notes.value } }));
    saved.value = "Saved.";
  } catch (e) {
    saved.value = "";
    error.value = e;
  } finally {
    saving.value = false;
  }
}

async function draft(action) {
  replyError.value = "";
  sent.value = "";
  try {
    reply.value = await api(`/v1/admin/studio/briefs/${props.id}/reply-draft/`, { query: { action } });
  } catch (e) {
    replyError.value = e.message;
  }
}

async function send() {
  sending.value = true;
  replyError.value = "";
  try {
    const { action, subject, body } = reply.value;
    take(await api(`/v1/admin/studio/briefs/${props.id}/reply/`, { method: "POST", body: { action, subject, body } }));
    sent.value = `Sent to ${reply.value.to}.`;
    reply.value = null;
  } catch (e) {
    replyError.value = e.message;
  } finally {
    sending.value = false;
  }
}

function onKey(e) {
  if (reply.value && (e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    document.getElementById("send-reply")?.click();
  }
}

function links(text) {
  return (text || "").split(/(https?:\/\/\S+)/g);
}
</script>

<template>
  <Loading v-if="!brief" :error="error" />
  <template v-else>
    <PageHead :eyebrow="`Brief #${brief.id} · ${dateTime(brief.created_at)}`">
      <template #title>{{ brief.name }}<em v-if="brief.artist && brief.artist !== brief.name"> · {{ brief.artist }}</em></template>
      <RouterLink to="/briefs" class="btn small">← Briefs</RouterLink>
    </PageHead>

    <div class="grid">
      <div class="stack">
        <section class="panel panel-pad facts">
          <div><span class="label">Service</span>{{ brief.service_label }}</div>
          <div><span class="label">Budget</span>{{ brief.budget_label }}</div>
          <div><span class="label">Release</span>{{ brief.release_date ? dateShort(brief.release_date) : "—" }}</div>
          <div><span class="label">Email</span><a :href="`mailto:${brief.email}`">{{ brief.email }}</a></div>
          <div class="wide"><span class="label">Song</span>
            <a v-if="brief.song_link" :href="brief.song_link" target="_blank" rel="noopener noreferrer">{{ brief.song_link }}</a>
            <span v-else class="muted">No link</span>
          </div>
        </section>

        <section class="panel panel-pad stack">
          <div><div class="label">What it's about</div><p class="prose">{{ brief.about }}</p></div>
          <div v-if="brief.feeling"><div class="label">Feeling at the end</div><p class="prose">{{ brief.feeling }}</p></div>
          <div v-if="brief.references"><div class="label">References</div>
            <p class="prose"><template v-for="(part, i) in links(brief.references)" :key="i"><a v-if="i % 2" :href="part" target="_blank" rel="noopener noreferrer">{{ part }}</a><template v-else>{{ part }}</template></template></p>
          </div>
          <div v-if="brief.must_not"><div class="label">Must NOT be</div><p class="prose">{{ brief.must_not }}</p></div>
          <div v-if="brief.source_page" class="muted mono">Sent from {{ brief.source_page }}</div>
        </section>

        <section class="panel panel-pad stack reply">
          <div class="row">
            <span class="label">Reply</span>
            <span class="spacer" />
            <button v-for="a in actions" :key="a.value" class="btn small" :class="{ primary: reply?.action === a.value }" @click="draft(a.value)">
              {{ a.label }}
            </button>
          </div>
          <p v-if="sent" class="note">{{ sent }}</p>
          <p v-if="!reply && !sent" class="muted">
            Pick a reply. The email template fills in, you edit it, then send. Sending also sets the status.
          </p>
          <template v-if="reply">
            <div class="mono muted">To: {{ reply.to }}</div>
            <label class="field"><span class="label">Subject</span><input v-model="reply.subject" class="input" /></label>
            <label class="field"><span class="label">Message</span><textarea v-model="reply.body" class="textarea mono" rows="14" /></label>
            <p v-if="/\[[^\]]+\]/.test(reply.body)" class="error">There's still a [bracket] to fill in.</p>
            <div class="row">
              <button class="btn small" @click="reply = null">Cancel</button>
              <span class="spacer" />
              <span class="muted mono hint">Ctrl + Enter</span>
              <ConfirmButton id="send-reply" label="Send email" :confirm-label="`Send to ${reply.to}?`" kind="primary"
                :busy="sending" :disabled="!reply.subject || !reply.body" @confirm="send" />
            </div>
          </template>
          <p v-if="replyError" class="error">{{ replyError }}</p>
        </section>
      </div>

      <aside class="stack">
        <section class="panel panel-pad stack">
          <div class="row"><span class="label">Status</span><span class="spacer" /><StatusPill :status="brief.status" :label="brief.status_label" /></div>
          <RouterLink v-if="brief.project_id" :to="`/projects/${brief.project_id}`" class="btn small primary">Open its project →</RouterLink>
          <select v-model="status" class="select">
            <option v-for="[v, l] in statuses" :key="v" :value="v">{{ l }}</option>
          </select>
          <label class="field"><span class="label">Your notes (private)</span><textarea v-model="notes" class="textarea" rows="6" /></label>
          <div class="row">
            <span v-if="saved && !dirty" class="note">{{ saved }}</span>
            <span class="spacer" />
            <button class="btn primary small" :disabled="!dirty || saving" @click="save">{{ saving ? "Saving…" : "Save" }}</button>
          </div>
        </section>
        <section class="panel panel-pad stack log mono muted">
          <div><span class="label">Received</span>{{ dateTime(brief.created_at) }}</div>
          <div><span class="label">You were emailed</span>{{ brief.owner_notified_at ? dateTime(brief.owner_notified_at) : "not sent" }}</div>
          <div><span class="label">Auto-reply sent</span>{{ brief.client_notified_at ? dateTime(brief.client_notified_at) : "not sent" }}</div>
          <div><span class="label">You replied</span>{{ brief.replied_at ? dateTime(brief.replied_at) : "not yet" }}</div>
        </section>
      </aside>
    </div>
  </template>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 16px; align-items: start; }
.facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px 20px; }
.facts .label, .log .label { display: block; margin-bottom: 4px; }
.facts .wide { grid-column: 1 / -1; overflow-wrap: anywhere; }
.prose { margin: 6px 0 0; max-width: 70ch; }
.reply { --gap: 12px; }
.hint { font-size: 11px; }
@media (hover: none) { .hint { display: none; } }
.log { --gap: 12px; font-size: 12px; }
@media (max-width: 980px) {
  .grid { grid-template-columns: 1fr; }
  .facts { grid-template-columns: 1fr 1fr; }
}
</style>
