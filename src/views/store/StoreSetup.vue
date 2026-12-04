<script setup>
import { onMounted, ref } from "vue";
import { api } from "../../api.js";
import PageHead from "../../components/PageHead.vue";
import ConfirmButton from "../../components/ConfirmButton.vue";
import Loading from "../../components/Loading.vue";

const s = ref(null);
const methods = ref([]);
const cats = ref([]);
const error = ref(null);
const msg = ref({});   // per block: { key: "Saved." | error text }

onMounted(async () => {
  try {
    const [a, b, c] = await Promise.all([api("/v1/admin/store/settings/"), api("/v1/admin/store/payment-methods/"), api("/v1/admin/store/categories/")]);
    s.value = { ...a, ship_bd_usd: n(a.ship_bd_usd), ship_bd_bdt: n(a.ship_bd_bdt), ship_world_usd: n(a.ship_world_usd) };
    methods.value = b;
    cats.value = c;
  } catch (e) {
    error.value = e;
  }
});
const n = (v) => (v === null || v === undefined ? "" : String(Number(v)));
const say = (key, text) => (msg.value = { ...msg.value, [key]: text });
const fail = (key, e) => say(key, Object.values(e.data || {}).flat().join(" ") || e.message);

async function saveSettings() {
  try {
    await api("/v1/admin/store/settings/", { method: "PATCH", body: s.value });
    say("settings", "Saved.");
  } catch (e) { fail("settings", e); }
}

// rows of a list (payment methods, categories): create or update one row
async function saveRow(list, path, row, key) {
  try {
    const r = await api(row.id ? `${path}${row.id}/` : path, { method: row.id ? "PATCH" : "POST", body: row });
    list.value = list.value.map((x) => (x === row ? r : x));
    say(key, "Saved.");
  } catch (e) { fail(key, e); }
}
async function dropRow(list, path, row, key) {
  try {
    if (row.id) await api(`${path}${row.id}/`, { method: "DELETE" });
    list.value = list.value.filter((x) => x !== row);
    say(key, "");
  } catch (e) { fail(key, e); }
}
const PM = "/v1/admin/store/payment-methods/";
const CAT = "/v1/admin/store/categories/";
const addMethod = () => methods.value.push({ name: "", currency: "USD", summary: "", instructions: "Amount: **{total}**\nReference: **{number}**", bangladesh_only: false, is_active: true, order: methods.value.length });
const addCat = () => cats.value.push({ name: "", kind: "digital", description: "", order: cats.value.length });
</script>

<template>
  <PageHead eyebrow="Store · setup" title="Store settings" />
  <Loading v-if="!s" :error="error" />
  <div v-else class="stack">
    <section class="panel panel-pad stack">
      <div class="label">Taking orders</div>
      <label class="check"><input v-model="s.is_open" type="checkbox" /> The store takes orders</label>
      <label v-if="!s.is_open" class="field"><span class="label">What buyers see instead</span><input v-model="s.closed_note" class="input" placeholder="Back on 10 January, after the holidays." /></label>
      <div class="four">
        <label class="field"><span class="label">Shipping in Bangladesh ৳</span><input v-model="s.ship_bd_bdt" class="input mono" inputmode="decimal" /></label>
        <label class="field"><span class="label">… paid in dollars $</span><input v-model="s.ship_bd_usd" class="input mono" inputmode="decimal" /></label>
        <label class="field"><span class="label">Shipping abroad $</span><input v-model="s.ship_world_usd" class="input mono" inputmode="decimal" /></label>
        <span />
        <label class="field"><span class="label">Days to pay</span><input v-model.number="s.pay_within_days" class="input mono" type="number" min="1" /></label>
        <label class="field"><span class="label">Download link days</span><input v-model.number="s.download_days" class="input mono" type="number" min="1" /></label>
        <label class="field"><span class="label">Downloads per link</span><input v-model.number="s.download_limit" class="input mono" type="number" min="1" /></label>
      </div>
      <p class="muted small">Shipping is charged once per order. The store's FAQ quotes these numbers after its next build.</p>
      <div class="row"><span v-if="msg.settings" :class="msg.settings === 'Saved.' ? 'note' : 'error'">{{ msg.settings }}</span><span class="spacer" /><button class="btn primary" @click="saveSettings">Save</button></div>
    </section>

    <section class="panel panel-pad stack">
      <div class="row"><span class="label">Ways to pay</span><span class="spacer" /><button class="btn small" @click="addMethod">Add one</button></div>
      <p class="muted small">Buyers see the instructions after ordering. <span class="mono">{total}</span> and <span class="mono">{number}</span> become the order's total and number. Markdown works.</p>
      <p v-if="!methods.length" class="muted">None yet. Nobody can check out until there's at least one.</p>
      <div v-for="m in methods" :key="m.id || m" class="block stack">
        <div class="three">
          <label class="field"><span class="label">Name</span><input v-model="m.name" class="input" placeholder="bKash" /></label>
          <label class="field"><span class="label">Currency</span><select v-model="m.currency" class="select"><option value="USD">Dollars</option><option value="BDT">Taka</option></select></label>
          <label class="field"><span class="label">Order</span><input v-model.number="m.order" class="input" type="number" min="0" /></label>
        </div>
        <label class="field"><span class="label">One line at checkout</span><input v-model="m.summary" class="input" placeholder="Send money from your bKash app." /></label>
        <label class="field"><span class="label">Instructions after ordering</span><textarea v-model="m.instructions" class="textarea mono" rows="4" /></label>
        <div class="row">
          <label class="check"><input v-model="m.bangladesh_only" type="checkbox" /> Bangladesh only</label>
          <label class="check"><input v-model="m.is_active" type="checkbox" /> On</label>
          <span class="spacer" />
          <ConfirmButton label="Delete" confirm-label="Delete it?" kind="danger" class="small" @confirm="dropRow(methods, PM, m, 'pm')" />
          <button class="btn small primary" @click="saveRow(methods, PM, m, 'pm')">Save</button>
        </div>
      </div>
      <p v-if="msg.pm" :class="msg.pm === 'Saved.' ? 'note' : 'error'">{{ msg.pm }}</p>
    </section>

    <section class="panel panel-pad stack">
      <div class="row"><span class="label">Categories</span><span class="spacer" /><button class="btn small" @click="addCat">Add one</button></div>
      <p class="muted small">The filter chips on the Digital and Prints pages.</p>
      <div v-for="c in cats" :key="c.id || c" class="cat">
        <input v-model="c.name" class="input" placeholder="Name" />
        <select v-model="c.kind" class="select"><option value="digital">Digital</option><option value="physical">Prints & originals</option></select>
        <input v-model.number="c.order" class="input" type="number" min="0" aria-label="Order" />
        <span class="mono muted small">{{ c.products ?? 0 }} products</span>
        <ConfirmButton label="Delete" confirm-label="Sure?" kind="danger" class="small" @confirm="dropRow(cats, CAT, c, 'cat')" />
        <button class="btn small primary" @click="saveRow(cats, CAT, c, 'cat')">Save</button>
      </div>
      <p v-if="msg.cat" :class="msg.cat === 'Saved.' ? 'note' : 'error'">{{ msg.cat }}</p>
    </section>
  </div>
</template>

<style scoped>
.small { font-size: 12.5px; margin: 0; }
.four { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.three { display: grid; grid-template-columns: 2fr 1fr 90px; gap: 12px; }
.block { padding: 16px 0 4px; border-top: 1px solid var(--line); }
.cat { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) 70px auto auto auto; gap: 8px; align-items: center; padding-top: 10px; border-top: 1px solid var(--line); }
@media (max-width: 760px) {
  .four { grid-template-columns: 1fr 1fr; }
  .four > span { display: none; }
  .three { grid-template-columns: 1fr 1fr; }
  .three > :first-child { grid-column: span 2; }
  /* name / kind, order / count, delete, save */
  .cat { grid-template-columns: minmax(0, 1fr) auto auto; padding-bottom: 10px; }
  .cat > :first-child { grid-column: 1 / -1; }
  .cat > select { grid-column: 1 / 3; }
  .cat > input[type="number"] { width: 72px; }
}
</style>
