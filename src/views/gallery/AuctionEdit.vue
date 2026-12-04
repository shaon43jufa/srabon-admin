<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../../api.js";
import { dateTime, fromLocalInput, money, stateLabel, toLocalInput } from "../../format.js";
import PageHead from "../../components/PageHead.vue";
import StatusPill from "../../components/StatusPill.vue";
import ConfirmButton from "../../components/ConfirmButton.vue";
import Loading from "../../components/Loading.vue";

const props = defineProps({ id: String });
const route = useRoute();
const router = useRouter();
const isNew = props.id === "new";
const PRICES = ["starting_price", "min_increment", "reserve_price", "buy_now_price"];

const lot = ref(null);
const dates = ref({ starts_at: "", ends_at: "" });
const artworks = ref([]);
const bids = ref([]);
const error = ref(null);
const errs = ref({});
const saving = ref(false);
const saved = ref("");
const busy = ref("");
const minutes = ref(60);

function take(a) {
  lot.value = a;
  dates.value = { starts_at: toLocalInput(a.starts_at), ends_at: toLocalInput(a.ends_at) };
}
onMounted(async () => {
  try {
    const arts = api("/v1/admin/gallery/artworks/");
    if (isNew) {
      take({ title: "", artwork: Number(route.query.artwork) || null, description: "", currency: "USD", starting_price: "", min_increment: "10",
             reserve_price: "", buy_now_price: "", starts_at: null, ends_at: null, extend_minutes: 5, state: "draft", bid_count: 0 });
    } else {
      take(await api(`/v1/admin/gallery/auctions/${props.id}/`));
      bids.value = await api(`/v1/admin/gallery/auctions/${props.id}/bids/`);
    }
    artworks.value = (await arts).results;
  } catch (e) {
    error.value = e.status === 404 ? "That auction doesn't exist." : e;
  }
});

const art = computed(() => artworks.value.find((a) => a.id === lot.value?.artwork) || lot.value?.artwork_data);
const locked = computed(() => (lot.value?.bid_count || 0) > 0);
const closed = computed(() => !!lot.value?.settled_at || ["rejected", "cancelled", "deleted"].includes(lot.value?.state));

async function save() {
  saving.value = true;
  saved.value = "";
  errs.value = {};
  error.value = null;
  const body = { title: lot.value.title, artwork: lot.value.artwork, description: lot.value.description, extend_minutes: lot.value.extend_minutes,
                 starts_at: fromLocalInput(dates.value.starts_at), ends_at: fromLocalInput(dates.value.ends_at) };
  if (!locked.value) {
    body.currency = lot.value.currency;
    for (const k of PRICES) body[k] = lot.value[k] === "" || lot.value[k] === null ? null : String(lot.value[k]);
  }
  try {
    const r = await api(isNew ? "/v1/admin/gallery/auctions/" : `/v1/admin/gallery/auctions/${props.id}/`, { method: isNew ? "POST" : "PATCH", body });
    if (isNew) return router.replace(`/gallery/auctions/${r.id}`);
    take(r);
    saved.value = "Saved.";
  } catch (e) {
    errs.value = e.data || {};
    if (!Object.keys(errs.value).length || errs.value.detail || errs.value.non_field_errors) error.value = e;
  } finally {
    saving.value = false;
  }
}

async function act(name, body) {
  busy.value = name;
  error.value = null;
  try {
    if (name === "delete") {
      await api(`/v1/admin/gallery/auctions/${props.id}/`, { method: "DELETE" });
      take(await api(`/v1/admin/gallery/auctions/${props.id}/`));
    } else {
      take(await api(`/v1/admin/gallery/auctions/${props.id}/${name}/`, { method: "POST", body }));
    }
    bids.value = await api(`/v1/admin/gallery/auctions/${props.id}/bids/`);
    window.dispatchEvent(new Event("srabon:counts"));
  } catch (e) {
    error.value = e.data?.minutes ? { message: e.data.minutes[0] } : e;
  } finally {
    busy.value = "";
  }
}
const err = (k) => (errs.value[k] ? [].concat(errs.value[k]).join(" ") : "");
const cur = computed(() => (lot.value?.currency === "BDT" ? "৳" : "$"));
const publicUrl = computed(() => `${import.meta.env.VITE_GALLERY_URL || "http://localhost:4322"}/auctions/${lot.value?.slug}`);
const outcome = computed(() => {
  const a = lot.value;
  if (!a?.settled_at) return "";
  if (a.final_price) return `Sold for ${money(a.final_price, a.currency)} to ${a.winner_name} (${a.winner_email}). They were emailed with the next steps.`;
  if (a.bid_count && !a.reserve_met) return "Closed below the reserve: not sold. The top bidder was told.";
  return "Closed with no bids.";
});
</script>

<template>
  <Loading v-if="!lot" :error="error" />
  <template v-else>
    <PageHead eyebrow="Gallery · Auctions" :title="isNew ? 'New auction' : lot.title || 'Untitled'">
      <StatusPill v-if="!isNew" :status="lot.state" :label="stateLabel(lot.state)" />
      <a v-if="['live', 'upcoming', 'ended'].includes(lot.state)" :href="publicUrl" target="_blank" rel="noopener" class="btn small">View ↗</a>
      <RouterLink to="/gallery/auctions" class="btn small">← Auctions</RouterLink>
    </PageHead>

    <form class="grid" @submit.prevent="save">
      <div class="stack">
        <section class="panel panel-pad stack">
          <label class="field"><span class="label">Title</span><input v-model="lot.title" class="input" required /></label>
          <p v-if="err('title')" class="error">{{ err("title") }}</p>
          <label class="field"><span class="label">The work</span>
            <select v-model="lot.artwork" class="select" required>
              <option :value="null" disabled>Choose an artwork…</option>
              <option v-for="a in artworks" :key="a.id" :value="a.id">{{ a.title }} · {{ a.artist }}</option>
            </select>
          </label>
          <p v-if="err('artwork')" class="error">{{ err("artwork") }}</p>
          <p class="muted small">Not in the list? <RouterLink to="/gallery/artworks/new">Add the artwork</RouterLink> first.</p>
          <label class="field"><span class="label">Provenance, condition, shipping (Markdown)</span><textarea v-model="lot.description" class="textarea" rows="6" /></label>
          <div v-if="lot.seller_note" class="seller">
            <div class="label">Seller's note (only staff see this)</div>
            <p class="prose">{{ lot.seller_note }}</p>
            <p class="muted mono">{{ lot.seller_email }}</p>
          </div>
        </section>

        <section class="panel panel-pad stack">
          <div class="row"><div class="label">Prices</div><span class="spacer" /><span v-if="locked" class="muted small">Locked: people have bid.</span></div>
          <div class="four">
            <label class="field"><span class="label sub">Currency</span>
              <select v-model="lot.currency" class="select" :disabled="locked"><option value="USD">USD $</option><option value="BDT">BDT ৳</option></select>
            </label>
            <label class="field"><span class="label sub">Starting bid {{ cur }}</span><input v-model="lot.starting_price" class="input" inputmode="decimal" :disabled="locked" required /></label>
            <label class="field"><span class="label sub">Steps of {{ cur }}</span><input v-model="lot.min_increment" class="input" inputmode="decimal" :disabled="locked" required /></label>
            <label class="field"><span class="label sub">Buy now {{ cur }} (optional)</span><input v-model="lot.buy_now_price" class="input" inputmode="decimal" :disabled="locked" /></label>
          </div>
          <label class="field half"><span class="label sub">Reserve {{ cur }} (secret, optional)</span><input v-model="lot.reserve_price" class="input" inputmode="decimal" :disabled="locked" /></label>
          <p v-for="k in ['currency', 'starting_price', 'min_increment', 'buy_now_price', 'reserve_price']" v-show="err(k)" :key="k" class="error">{{ err(k) }}</p>
          <p class="muted small">Below the reserve nobody wins; bidders only see "reserve met" or "not met yet".</p>
        </section>

        <section v-if="!isNew" class="panel">
          <div class="row head"><div class="label">Bids</div><span class="spacer" /><span class="muted mono">{{ bids.length }}</span></div>
          <p v-if="!bids.length" class="muted pad">No bids yet.</p>
          <div v-else class="scroll"><table class="table">
            <thead><tr class="label"><th>Bidder</th><th class="r">Amount</th><th>When</th><th>IP</th></tr></thead>
            <tbody>
              <tr v-for="(b, i) in bids" :key="b.id">
                <td><div :class="{ top: i === 0 }">{{ b.bidder }}<span v-if="b.buy_now" class="mono"> · buy now</span></div><div class="mono muted">{{ b.email }}</div></td>
                <td class="mono r">{{ money(b.amount, lot.currency) }}</td>
                <td class="mono muted">{{ dateTime(b.at) }}</td>
                <td class="mono muted">{{ b.ip || "—" }}</td>
              </tr>
            </tbody>
          </table></div>
        </section>
      </div>

      <aside class="stack">
        <section class="panel panel-pad stack">
          <div class="well"><img v-if="art?.thumb || art?.image" :src="art.thumb || art.image" alt="" /><span v-else class="muted">Choose the work</span></div>
          <p v-if="art" class="muted small">{{ art.artist }}<span v-if="art.medium"> · {{ art.medium }}</span></p>
        </section>

        <section class="panel panel-pad stack">
          <div class="label">Times (your time)</div>
          <label class="field"><span class="label sub">Starts</span><input v-model="dates.starts_at" type="datetime-local" class="input" :disabled="closed" /></label>
          <label class="field"><span class="label sub">Ends</span><input v-model="dates.ends_at" type="datetime-local" class="input" :disabled="closed" /></label>
          <p v-if="err('ends_at')" class="error">{{ err("ends_at") }}</p>
          <label class="field"><span class="label sub">Late bids add (minutes)</span><input v-model.number="lot.extend_minutes" type="number" min="0" max="60" class="input" /></label>
          <div class="row">
            <span v-if="saved" class="note">{{ saved }}</span>
            <span class="spacer" />
            <button class="btn primary" :disabled="saving">{{ saving ? "Saving…" : isNew ? "Create" : "Save" }}</button>
          </div>
          <p v-if="isNew" class="muted small">With both times set it goes public on the next build. Leave them empty to keep it as a draft.</p>
          <p v-if="error" class="error">{{ error.message || error }}</p>
        </section>

        <section v-if="!isNew" class="panel panel-pad stack">
          <div class="label">Run it</div>
          <p v-if="outcome" class="small">{{ outcome }}</p>
          <template v-if="lot.deleted_at">
            <p class="muted small">Deleted {{ dateTime(lot.deleted_at) }}.</p>
            <div class="row"><button type="button" class="btn" :disabled="!!busy" @click="act('restore')">Restore</button></div>
          </template>
          <template v-else>
            <div v-if="lot.state === 'proposed'" class="row">
              <button type="button" class="btn primary" :disabled="!!busy || !lot.starts_at || !lot.ends_at" @click="act('approve')">Approve</button>
              <button type="button" class="btn" :disabled="!!busy" @click="act('reject')">Reject</button>
            </div>
            <p v-if="lot.state === 'proposed' && !(lot.starts_at && lot.ends_at)" class="muted small">Set and save the times before approving.</p>
            <div v-if="['live', 'upcoming'].includes(lot.state)" class="row">
              <input v-model.number="minutes" type="number" min="1" class="input mins" aria-label="Minutes to add" />
              <button type="button" class="btn" :disabled="!!busy" @click="act('extend', { minutes })">Add minutes</button>
            </div>
            <div class="row">
              <ConfirmButton v-if="lot.state === 'live'" label="End now" confirm-label="End and settle now?" :busy="busy === 'end-now'" @confirm="act('end-now')" />
              <ConfirmButton v-if="['live', 'upcoming', 'draft'].includes(lot.state)" label="Cancel auction" confirm-label="Cancel it?" :busy="busy === 'cancel'" @confirm="act('cancel')" />
              <span class="spacer" />
              <ConfirmButton label="Delete" confirm-label="Delete it?" kind="danger" :busy="busy === 'delete'" @confirm="act('delete')" />
            </div>
          </template>
        </section>
      </aside>
    </form>
  </template>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; align-items: start; }
.four { display: grid; grid-template-columns: 110px repeat(3, 1fr); gap: 10px; }
.half { max-width: 50%; }
.sub { color: var(--muted); }
.small { font-size: 12.5px; margin: 0; }
.seller { padding: 14px; border: 1px dashed var(--line-2); border-radius: 8px; }
.seller p { margin: 8px 0 0; }
.head { padding: 16px 20px 10px; }
.pad { padding: 0 20px 18px; margin: 0; }
.scroll { overflow-x: auto; }
.r { text-align: right; white-space: nowrap; }
.top { color: var(--marigold); font-weight: 600; }
.well { aspect-ratio: 4 / 3; display: grid; place-items: center; background: var(--night); border-radius: 8px; padding: 10px; }
.well img { width: 100%; height: 100%; object-fit: contain; display: block; }
.mins { width: 90px; }
@media (max-width: 1100px) { .grid { grid-template-columns: minmax(0, 1fr); } .four { grid-template-columns: 1fr 1fr; } .half { max-width: none; } }
</style>
