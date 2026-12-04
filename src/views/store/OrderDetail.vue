<script setup>
import { computed, onMounted, ref } from "vue";
import { api } from "../../api.js";
import { dateTime, money } from "../../format.js";
import PageHead from "../../components/PageHead.vue";
import StatusPill from "../../components/StatusPill.vue";
import ConfirmButton from "../../components/ConfirmButton.vue";
import Loading from "../../components/Loading.vue";

const props = defineProps({ id: String });
const o = ref(null);
const error = ref(null);
const actErr = ref("");
const busy = ref(false);
const tracking = ref("");
const reason = ref("");
const edit = ref(null);
const saved = ref("");

onMounted(async () => {
  try {
    set(await api(`/v1/admin/store/orders/${props.id}/`));
  } catch (e) {
    error.value = e.status === 404 ? "That order doesn't exist." : e;
  }
});
function set(x) {
  o.value = x;
  tracking.value = x.tracking;
  edit.value = { staff_note: x.staff_note, tracking: x.tracking, phone: x.phone, address: x.address, city: x.city, postcode: x.postcode };
}

async function act(name, body) {
  busy.value = true;
  actErr.value = "";
  try {
    set(await api(`/v1/admin/store/orders/${props.id}/${name}/`, { method: "POST", body: body || {} }));
    window.dispatchEvent(new Event("srabon:counts"));
  } catch (e) {
    actErr.value = e.message;
  } finally {
    busy.value = false;
  }
}
async function save() {
  saved.value = "";
  try {
    set(await api(`/v1/admin/store/orders/${props.id}/`, { method: "PATCH", body: edit.value }));
    saved.value = "Saved.";
  } catch (e) {
    actErr.value = e.message;
  }
}

const cur = computed(() => o.value?.currency);
const steps = computed(() => {
  const x = o.value;
  if (!x) return [];
  const s = [["Ordered", x.created_at], ["Says paid", x.reported_paid_at], ["Paid", x.paid_at]];
  if (x.needs_shipping) s.push(["Shipped", x.shipped_at], ["Delivered", x.status === "delivered" ? x.closed_at : null]);
  if (["cancelled", "refunded"].includes(x.status)) s.push([x.status_label, x.closed_at]);
  return s;
});
const pill = computed(() => {
  const x = o.value;
  if (x.status === "pending") return x.reported_paid_at ? ["says_paid", "Says paid"] : ["awaiting", "Waiting for payment"];
  if (x.status === "paid" && x.needs_shipping) return ["to_ship", "To ship"];
  return [x.status, x.status_label];
});
const canCancel = computed(() => ["pending", "paid"].includes(o.value?.status));
const canRefund = computed(() => ["paid", "shipped", "delivered"].includes(o.value?.status));
</script>

<template>
  <Loading v-if="!o" :error="error" />
  <template v-else>
    <PageHead :eyebrow="`Store · Orders · ${dateTime(o.created_at)}`">
      <template #title>{{ o.number }} <StatusPill :status="pill[0]" :label="pill[1]" class="head-pill" /></template>
      <RouterLink to="/store/orders" class="btn small">← Orders</RouterLink>
    </PageHead>

    <ol class="steps panel">
      <li v-for="s in steps" :key="s[0]" :class="{ done: s[1] }"><span class="dot" /><span class="label">{{ s[0] }}</span><span class="mono muted">{{ s[1] ? dateTime(s[1]) : "—" }}</span></li>
    </ol>

    <div class="grid">
      <div class="stack">
        <!-- what to do next -->
        <section v-if="o.status === 'pending'" class="panel panel-pad stack next">
          <div class="label">Payment · {{ o.payment_name }}</div>
          <p v-if="o.reported_paid_at" class="big">The buyer says they paid <strong class="mono">{{ money(o.total, cur) }}</strong>, reference <strong class="mono">{{ o.payment_reference }}</strong> ({{ dateTime(o.reported_paid_at) }}).</p>
          <p v-else class="big">Waiting for <strong class="mono">{{ money(o.total, cur) }}</strong>. Cancelled by itself after {{ dateTime(o.pay_by) }} if unpaid.</p>
          <p class="muted small">Check your {{ o.payment_name }} account for the amount and the reference before marking it paid. The buyer gets an email{{ o.items.some((i) => i.kind === "download") ? " and their download links" : "" }}.</p>
          <div class="row"><ConfirmButton label="Mark paid" confirm-label="Money is in. Mark paid?" kind="primary" :busy="busy" @confirm="act('paid')" /></div>
        </section>
        <section v-else-if="o.status === 'paid' && o.needs_shipping" class="panel panel-pad stack next">
          <div class="label">Ship it to {{ o.country }}</div>
          <label class="field"><span class="label">Tracking (number or link)</span><input v-model="tracking" class="input mono" maxlength="200" /></label>
          <div class="row"><ConfirmButton label="Mark shipped" confirm-label="Sent. Email the buyer?" kind="primary" :busy="busy" @confirm="act('shipped', { tracking })" /></div>
        </section>
        <section v-else-if="o.status === 'shipped'" class="panel panel-pad stack next">
          <div class="label">On its way</div>
          <p class="big">Tracking: <span class="mono">{{ o.tracking || "none given" }}</span></p>
          <div class="row"><ConfirmButton label="Mark delivered" confirm-label="Arrived?" :busy="busy" @confirm="act('delivered')" /></div>
        </section>
        <p v-if="actErr" class="error">{{ actErr }}</p>

        <section class="panel">
          <div class="label panel-pad hd">Items</div>
          <ul class="items">
            <li v-for="i in o.items" :key="i.id">
              <div>
                <div class="t">{{ i.quantity > 1 ? `${i.quantity} × ` : "" }}<RouterLink v-if="i.product_id" :to="`/store/products/${i.product_id}`">{{ i.title }}</RouterLink><span v-else>{{ i.title }}</span></div>
                <div v-if="i.addons.length" class="muted small">+ {{ i.addons.map((a) => a.name).join(", ") }}</div>
                <div v-for="(d, n) in i.downloads" :key="n" class="mono muted small">Link {{ n + 1 }}: {{ d.uses }}/{{ d.max_uses }} downloads · {{ d.valid ? "works until" : "ended" }} {{ dateTime(d.expires_at) }}</div>
              </div>
              <span class="mono">{{ money(i.line_total, cur) }}</span>
            </li>
          </ul>
          <dl class="totals panel-pad">
            <div v-if="o.needs_shipping"><dt>Items</dt><dd class="mono">{{ money(o.subtotal, cur) }}</dd></div>
            <div v-if="o.needs_shipping"><dt>Shipping</dt><dd class="mono">{{ money(o.shipping, cur) }}</dd></div>
            <div class="total"><dt>Total</dt><dd class="mono">{{ money(o.total, cur) }}</dd></div>
          </dl>
        </section>

        <section v-if="o.customer_note" class="panel panel-pad stack">
          <div class="label">Note from the buyer</div>
          <p class="quote">{{ o.customer_note }}</p>
        </section>
      </div>

      <aside class="stack">
        <section class="panel panel-pad stack">
          <div class="label">Buyer</div>
          <div><div class="t">{{ o.name }}</div><a class="muted" :href="`mailto:${o.email}?subject=${encodeURIComponent(`Your order ${o.number}`)}`">{{ o.email }}</a></div>
          <template v-if="o.needs_shipping">
            <label class="field"><span class="label">Phone</span><input v-model="edit.phone" class="input" /></label>
            <label class="field"><span class="label">Address</span><textarea v-model="edit.address" class="textarea" rows="2" /></label>
            <div class="two">
              <label class="field"><span class="label">City</span><input v-model="edit.city" class="input" /></label>
              <label class="field"><span class="label">Postcode</span><input v-model="edit.postcode" class="input" /></label>
            </div>
          </template>
          <p class="muted small">Country: {{ o.country }}</p>
          <label class="field"><span class="label">Note for yourself</span><textarea v-model="edit.staff_note" class="textarea" rows="3" /></label>
          <div class="row"><span v-if="saved" class="note">{{ saved }}</span><span class="spacer" /><button class="btn small" @click="save">Save</button></div>
        </section>

        <section v-if="canCancel || canRefund" class="panel panel-pad stack">
          <div class="label">Stop it</div>
          <template v-if="canCancel">
            <label class="field"><span class="label">Reason (goes in the email)</span><input v-model="reason" class="input" placeholder="Sold out elsewhere" /></label>
            <ConfirmButton label="Cancel order" confirm-label="Cancel and email the buyer?" kind="danger" :busy="busy" :disabled="!reason.trim()" @confirm="act('cancel', { reason })" />
            <p class="muted small">Stock goes back on sale{{ o.status === "paid" ? "; return the money the way they paid" : "" }}.</p>
          </template>
          <template v-if="canRefund && o.status !== 'paid'">
            <ConfirmButton label="Mark refunded" confirm-label="Money returned?" kind="danger" :busy="busy" @confirm="act('refund')" />
            <p class="muted small">Ends the download links. Send the money back first; no email goes out.</p>
          </template>
        </section>
      </aside>
    </div>
  </template>
</template>

<style scoped>
.head-pill { vertical-align: middle; margin-left: 10px; }
.steps { list-style: none; margin: 0 0 16px; padding: 16px 20px; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 12px; }
.steps li { display: grid; gap: 4px; position: relative; padding-left: 16px; }
.steps .dot { position: absolute; left: 0; top: 3px; width: 8px; height: 8px; border-radius: 50%; border: 1px solid var(--muted); }
.steps li.done .dot { background: var(--marigold); border-color: var(--marigold); }
.steps li:not(.done) .label { color: var(--muted); }
.steps .mono { font-size: 11.5px; }
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 16px; align-items: start; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.next { border-color: rgba(255, 122, 31, 0.45); }
.big { margin: 0; font-size: 15.5px; line-height: 1.55; }
.small { font-size: 12.5px; margin: 0; }
.hd { border-bottom: 1px solid var(--line); padding-top: 14px; padding-bottom: 14px; }
.items { list-style: none; margin: 0; padding: 0; }
.items li { display: flex; justify-content: space-between; gap: 16px; padding: 14px 22px; border-bottom: 1px solid var(--line); }
.items a { color: inherit; }
.t { font-weight: 600; }
.totals { margin: 0; display: grid; gap: 6px; }
.totals div { display: flex; justify-content: space-between; color: var(--cream-2); }
.totals dd { margin: 0; }
.totals .total { color: var(--cream); font-size: 17px; }
.quote { margin: 0; white-space: pre-wrap; }
@media (max-width: 980px) { .grid { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) {
  .steps { grid-auto-flow: row; grid-auto-columns: auto; }
  .steps li { grid-template-columns: 1fr auto; }
}
</style>
