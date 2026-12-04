<script setup>
// Judges, their marks, picking the winners and publishing the results.
import { computed, onMounted, ref } from "vue";
import { api } from "../../api.js";
import { dateTime } from "../../format.js";
import ConfirmButton from "../../components/ConfirmButton.vue";
import Loading from "../../components/Loading.vue";

const props = defineProps({ exhibition: Object });
const emit = defineEmits(["updated"]);
const base = `/v1/admin/gallery/exhibitions/${props.exhibition.id}`;
const judges = ref(null);
const sheet = ref(null);
const error = ref(null);
const invite = ref({ email: "", name: "" });
const inviteErr = ref("");
const note = ref("");
const busy = ref("");

onMounted(async () => {
  try {
    [judges.value, sheet.value] = await Promise.all([api(`${base}/judges/`), api(`${base}/marks/`)]);
  } catch (e) {
    error.value = e;
  }
});

async function run(label, fn) {
  busy.value = label;
  error.value = null;
  note.value = "";
  try {
    await fn();
  } catch (e) {
    error.value = e;
  } finally {
    busy.value = "";
  }
}

const sendInvite = () => run("invite", async () => {
  inviteErr.value = "";
  try {
    judges.value = await api(`${base}/judges/`, { method: "POST", body: invite.value });
    note.value = `Invited ${invite.value.email}. They get an email with a link to the judging page.`;
    invite.value = { email: "", name: "" };
    sheet.value = await api(`${base}/marks/`);
  } catch (e) {
    if (e.data?.email) inviteErr.value = e.data.email.join(" ");
    else throw e;
  }
});
const removeJudge = (j) => run(`rm${j.id}`, async () => {
  await api(`${base}/judges/${j.id}/`, { method: "DELETE" });
  judges.value = judges.value.filter((x) => x.id !== j.id);
  sheet.value = await api(`${base}/marks/`);
});
const autopick = () => run("autopick", async () => {
  sheet.value = await api(`${base}/autopick/`, { method: "POST" });
  note.value = "The top three by average are now 1st, 2nd and 3rd. Change any place in Entries.";
});
const publish = () => run("publish", async () => {
  emit("updated", await api(`${base}/publish-results/`, { method: "POST" }));
  note.value = "Results are out. Artists were emailed.";
});
const unpublish = () => run("unpublish", async () => {
  emit("updated", await api(`${base}/unpublish-results/`, { method: "POST" }));
});

const ex = computed(() => props.exhibition);
const phaseNote = computed(() => {
  if (ex.value.results_published_at) return `Results published ${dateTime(ex.value.results_published_at)}. Judges can no longer change marks.`;
  if (ex.value.phase === "judging") return "The call is closed: judges can mark the accepted works now.";
  if (ex.value.phase === "open_call" || ex.value.phase === "upcoming") return "Judges can mark once the call closes. Invite them any time.";
  return "Judges mark accepted works after the call closes.";
});
const places = computed(() => (sheet.value?.rows || []).filter((r) => r.place).length);
const fmt = (n) => (n === null || n === undefined ? "–" : Number(n).toFixed(1));
</script>

<template>
  <Loading v-if="!judges || !sheet" :error="error" />
  <div v-else class="grid">
    <section class="panel">
      <div class="head row">
        <div>
          <div class="label">Marks</div>
          <p class="muted small">{{ phaseNote }} Concept, craft and impact are each out of 10; the total is out of 30.</p>
        </div>
      </div>
      <p v-if="!sheet.rows.length" class="muted pad">No accepted works yet. Accept entries first; they appear here for marking.</p>
      <div v-else class="scroll">
        <table class="table">
          <thead>
            <tr class="label">
              <th>#</th><th>Work</th>
              <th v-for="j in sheet.judges" :key="j.id" class="num">{{ j.name }}</th>
              <th class="num">Average</th><th>Place</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in sheet.rows" :key="r.id">
              <td class="mono muted">{{ i + 1 }}</td>
              <td>
                <div class="work"><img v-if="r.thumb" :src="r.thumb" alt="" /><div><div class="t">{{ r.title }}</div><div class="muted">{{ r.artist }}</div></div></div>
              </td>
              <td v-for="(c, k) in r.cells" :key="k" class="num mono" :title="c ? `Concept ${c.concept} · craft ${c.craft} · impact ${c.impact}${c.note ? '\n' + c.note : ''}` : 'Not marked yet'">
                <span v-if="c">{{ c.total }}</span><span v-else class="muted">·</span>
              </td>
              <td class="num mono avg">{{ fmt(r.avg) }}<span class="muted"> /{{ r.n }}</span></td>
              <td class="mono"><span v-if="r.place" class="place">{{ ["", "1st", "2nd", "3rd"][r.place] }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="foot row">
        <button class="btn" :disabled="!!busy || !sheet.rows.length || !!ex.results_published_at" @click="autopick">{{ busy === "autopick" ? "Picking…" : "Pick top three" }}</button>
        <span class="spacer" />
        <template v-if="!ex.results_published_at">
          <span class="muted small">{{ places }}/3 places set</span>
          <ConfirmButton label="Publish results" confirm-label="Email everyone and publish?" kind="primary" :busy="busy === 'publish'" :disabled="!sheet.rows.length" @confirm="publish" />
        </template>
        <ConfirmButton v-else label="Take results down" confirm-label="Hide the results again?" :busy="busy === 'unpublish'" @confirm="unpublish" />
      </div>
      <p v-if="note" class="note pad-x">{{ note }}</p>
      <p v-if="error" class="error pad-x">{{ error.message || error }}</p>
    </section>

    <aside class="stack">
      <section class="panel panel-pad stack">
        <div class="label">Judges</div>
        <p v-if="!judges.length" class="muted small">No judges yet.</p>
        <ul v-else class="judges">
          <li v-for="j in judges" :key="j.id" class="row">
            <div><div>{{ j.name }}</div><div class="mono muted">{{ j.email }} · {{ j.scored }} marked</div></div>
            <span class="spacer" />
            <ConfirmButton label="Remove" confirm-label="Remove?" kind="danger" :busy="busy === `rm${j.id}`" @confirm="removeJudge(j)" />
          </li>
        </ul>
      </section>
      <form class="panel panel-pad stack" @submit.prevent="sendInvite">
        <div class="label">Invite a judge</div>
        <label class="field"><span class="label sub">Email</span><input v-model="invite.email" type="email" class="input" required /></label>
        <label class="field"><span class="label sub">Name (for someone new)</span><input v-model="invite.name" class="input" /></label>
        <p v-if="inviteErr" class="error">{{ inviteErr }}</p>
        <p class="muted small">Someone new gets an account and a link to set a password, then lands on the judging page. Judges never see artists' emails.</p>
        <div class="row"><span class="spacer" /><button class="btn primary" :disabled="!!busy">{{ busy === "invite" ? "Sending…" : "Send invite" }}</button></div>
      </form>
    </aside>
  </div>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; align-items: start; }
.head { padding: 18px 20px 6px; }
.head .label { margin-bottom: 6px; }
.small { font-size: 12.5px; margin: 0; }
.pad { padding: 10px 20px 20px; margin: 0; }
.pad-x { padding: 0 20px 16px; margin: 0; }
.scroll { overflow-x: auto; }
.table td { vertical-align: middle; }
.num { text-align: right; white-space: nowrap; }
.work { display: flex; gap: 12px; align-items: center; }
.work img { width: 54px; height: 54px; object-fit: contain; background: var(--night); border-radius: 6px; }
.t { font-weight: 600; }
.avg { color: var(--cream); font-weight: 600; }
.place { color: var(--marigold); }
.foot { padding: 14px 20px 16px; border-top: 1px solid var(--line); }
.sub { color: var(--muted); }
.judges { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.judges .mono { font-size: 11.5px; }
@media (max-width: 1100px) { .grid { grid-template-columns: minmax(0, 1fr); } }
</style>
