<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { api } from "../../api.js";
import PageHead from "../../components/PageHead.vue";
import ConfirmButton from "../../components/ConfirmButton.vue";
import Loading from "../../components/Loading.vue";

const props = defineProps({ id: String });
const router = useRouter();
const isNew = props.id === "new";
const STORE = (import.meta.env.VITE_STORE_URL || "http://localhost:4323").replace(/\/$/, "");
const p = ref(isNew ? {
  title: "", kind: "download", category: null, tagline: "", description: "", price_usd: "", price_bdt: "", compare_at_usd: "", stock: "",
  artist: "Nasir Uddin Shaon", medium: "", size: "", year: "", edition: "", file_name: "", format: "", version: "", licence: "",
  is_published: false, is_featured: false, order: 0, addons: [], images: [], has_file: false,
} : null);
const cats = ref([]);
const error = ref(null);
const errs = ref({});
const saving = ref(false);
const saved = ref("");
const busy = ref("");
const fileErr = ref("");
const imgErr = ref("");

const isFile = computed(() => p.value?.kind === "download");
const catOptions = computed(() => cats.value.filter((c) => (c.kind === "digital") === isFile.value));

onMounted(async () => {
  try {
    const [c, prod] = await Promise.all([
      api("/v1/admin/store/categories/"),
      isNew ? null : api(`/v1/admin/store/products/${props.id}/`),
    ]);
    cats.value = c;
    if (prod) p.value = fill(prod);
  } catch (e) {
    error.value = e.status === 404 ? "That product doesn't exist." : e;
  }
});

// numbers come back as "49.00"; show them plainly, and empty for "not set"
const plain = (v) => (v === null || v === undefined ? "" : String(Number(v)));
function fill(x) {
  return { ...x, price_usd: plain(x.price_usd), price_bdt: plain(x.price_bdt), compare_at_usd: plain(x.compare_at_usd), stock: x.stock ?? "",
    addons: x.addons.map((a) => ({ ...a, price_usd: plain(a.price_usd), price_bdt: plain(a.price_bdt) })) };
}
const orNull = (v) => (v === "" || v === null || v === undefined ? null : v);

async function save() {
  saving.value = true;
  saved.value = "";
  errs.value = {};
  error.value = null;
  const x = p.value;
  const body = {
    title: x.title, kind: x.kind, category: x.category || null, tagline: x.tagline, description: x.description,
    price_usd: orNull(x.price_usd), price_bdt: orNull(x.price_bdt), compare_at_usd: orNull(x.compare_at_usd),
    stock: isFile.value ? null : orNull(x.stock),
    artist: x.artist, medium: x.medium, size: x.size, year: x.year, edition: x.edition,
    file_name: x.file_name, format: x.format, version: x.version, licence: x.licence,
    is_published: x.is_published, is_featured: x.is_featured, order: x.order || 0,
    addons: x.addons.map((a, i) => ({ ...(a.id ? { id: a.id } : {}), name: a.name, note: a.note || "", price_usd: orNull(a.price_usd), price_bdt: orNull(a.price_bdt), order: i })),
  };
  try {
    const r = await api(isNew ? "/v1/admin/store/products/" : `/v1/admin/store/products/${props.id}/`, { method: isNew ? "POST" : "PATCH", body });
    if (isNew) return router.replace(`/store/products/${r.id}`);
    p.value = fill(r);
    saved.value = "Saved. The store shows it after its next build.";
    window.dispatchEvent(new Event("srabon:counts"));
  } catch (e) {
    errs.value = e.data || {};
    if (!Object.keys(errs.value).length || errs.value.detail || errs.value.addons) error.value = e;
  } finally {
    saving.value = false;
  }
}

function addAddon() {
  p.value.addons.push({ name: "", note: "", price_usd: "", price_bdt: "" });
}

async function upload(e, kind) {
  const f = e.target.files[0];
  if (!f) return;
  busy.value = kind;
  fileErr.value = imgErr.value = "";
  const fd = new FormData();
  fd.append(kind, f);
  if (kind === "image") fd.append("alt", p.value.title);
  try {
    const r = await api(`/v1/admin/store/products/${props.id}/${kind === "image" ? "images" : "file"}/`, { method: "POST", body: fd });
    p.value = { ...fill(r), ...pick(p.value) };
  } catch (x) {
    (kind === "image" ? imgErr : fileErr).value = x.field(kind) || x.message;
  } finally {
    busy.value = "";
    e.target.value = "";
  }
}
// keep unsaved typing when an upload returns the whole product
const pick = (x) => ({ title: x.title, tagline: x.tagline, description: x.description, price_usd: x.price_usd, price_bdt: x.price_bdt,
  compare_at_usd: x.compare_at_usd, stock: x.stock, artist: x.artist, medium: x.medium, size: x.size, year: x.year, edition: x.edition,
  format: x.format, version: x.version, licence: x.licence, addons: x.addons });

async function image(im, body) {
  imgErr.value = "";
  try {
    const r = await api(`/v1/admin/store/products/${props.id}/images/${im.id}/`, { method: body ? "PATCH" : "DELETE", body });
    p.value = { ...p.value, images: r.images };
  } catch (x) {
    imgErr.value = x.message;
  }
}

async function removeFile() {
  fileErr.value = "";
  try {
    const r = await api(`/v1/admin/store/products/${props.id}/file/`, { method: "DELETE" });
    p.value = { ...p.value, has_file: r.has_file, file_size: r.file_size };
  } catch (x) {
    fileErr.value = x.message;
  }
}

async function remove() {
  try {
    await api(`/v1/admin/store/products/${props.id}/`, { method: "DELETE" });
    router.replace("/store/products");
  } catch (e) {
    error.value = e;
  }
}
const err = (k) => (errs.value[k] ? [].concat(errs.value[k]).join(" ") : "");
const mb = (n) => (!n ? "" : n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(n > 10485760 ? 0 : 1)} MB`);
</script>

<template>
  <Loading v-if="!p" :error="error" />
  <form v-else @submit.prevent="save">
    <PageHead eyebrow="Store · Products" :title="isNew ? 'New product' : p.title || 'Untitled'">
      <a v-if="!isNew && p.is_published" :href="`${STORE}/product/${p.slug}`" target="_blank" rel="noopener" class="btn small">View in the store ↗</a>
      <RouterLink to="/store/products" class="btn small">← Products</RouterLink>
    </PageHead>
    <div class="grid">
      <div class="stack">
        <section class="panel panel-pad stack">
          <div class="two">
            <label class="field"><span class="label">Kind</span>
              <select v-model="p.kind" class="select">
                <option value="download">Download (template, preset, LUT…)</option>
                <option value="print">Print</option>
                <option value="original">Original work</option>
              </select>
            </label>
            <label class="field"><span class="label">Category</span>
              <select v-model="p.category" class="select">
                <option :value="null">None</option>
                <option v-for="c in catOptions" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </label>
          </div>
          <label class="field"><span class="label">Title</span><input v-model="p.title" class="input" required maxlength="160" /></label>
          <p v-if="err('title')" class="error">{{ err("title") }}</p>
          <label class="field"><span class="label">One line under the title</span><input v-model="p.tagline" class="input" maxlength="200" /></label>
          <label class="field"><span class="label">About it (Markdown)</span><textarea v-model="p.description" class="textarea" rows="6" /></label>
        </section>

        <section class="panel panel-pad stack">
          <div class="label">Price</div>
          <div class="three">
            <label class="field"><span class="label">Dollars</span><input v-model="p.price_usd" class="input mono" inputmode="decimal" required /></label>
            <label class="field"><span class="label">Taka (empty = not in taka)</span><input v-model="p.price_bdt" class="input mono" inputmode="decimal" /></label>
            <label class="field"><span class="label">Old price, struck through</span><input v-model="p.compare_at_usd" class="input mono" inputmode="decimal" /></label>
          </div>
          <p v-for="k in ['price_usd', 'price_bdt', 'compare_at_usd']" v-show="err(k)" :key="k" class="error">{{ err(k) }}</p>
          <label v-if="!isFile" class="field narrow"><span class="label">In stock (empty = unlimited)</span><input v-model="p.stock" class="input mono" type="number" min="0" /></label>
        </section>

        <section v-if="!isFile" class="panel panel-pad stack">
          <div class="label">The work</div>
          <div class="two">
            <label class="field"><span class="label">Artist</span><input v-model="p.artist" class="input" /></label>
            <label class="field"><span class="label">Medium</span><input v-model="p.medium" class="input" placeholder="Giclée print on 310 gsm cotton rag" /></label>
            <label class="field"><span class="label">Size</span><input v-model="p.size" class="input" placeholder="40 × 30 cm" /></label>
            <label class="field"><span class="label">Year</span><input v-model="p.year" class="input" /></label>
          </div>
          <label class="field"><span class="label">Edition</span><input v-model="p.edition" class="input" placeholder="Edition of 25, signed and numbered" /></label>
        </section>

        <section v-else class="panel panel-pad stack">
          <div class="label">The file</div>
          <p v-if="isNew" class="muted small">Create the product first; then upload the file here.</p>
          <template v-else>
            <div class="row">
              <span v-if="p.has_file" class="mono">{{ p.file_name }} <span class="muted">· {{ mb(p.file_size) }}</span></span>
              <span v-else class="muted">No file yet. Buyers can't get anything until there is one.</span>
            </div>
            <div class="row">
              <label class="btn small file-btn">{{ busy === "file" ? "Uploading…" : p.has_file ? "Replace the file" : "Upload the file" }}
                <input type="file" hidden :disabled="!!busy" @change="(e) => upload(e, 'file')" /></label>
              <ConfirmButton v-if="p.has_file" label="Remove" confirm-label="Remove the file?" kind="danger" class="small" @confirm="removeFile" />
            </div>
            <p class="muted small">Up to 200 MB: zip, pdf, cube, aep, ffx, mogrt, psd, png, jpg, mp4… Kept out of public reach; buyers get it through their account.</p>
            <p v-if="fileErr" class="error">{{ fileErr }}</p>
            <label class="field"><span class="label">Name the buyer downloads</span><input v-model="p.file_name" class="input mono" /></label>
          </template>
          <div class="two">
            <label class="field"><span class="label">Format</span><input v-model="p.format" class="input" placeholder="ZIP · After Effects 2024+" /></label>
            <label class="field"><span class="label">Version</span><input v-model="p.version" class="input" placeholder="1.0" /></label>
          </div>
          <label class="field"><span class="label">What the buyer may do with it (Markdown)</span><textarea v-model="p.licence" class="textarea" rows="3" /></label>
        </section>

        <section class="panel panel-pad stack">
          <div class="row"><span class="label">Add-ons</span><span class="spacer" /><button type="button" class="btn small" @click="addAddon">Add one</button></div>
          <p v-if="!p.addons.length" class="muted small">Extras the buyer can tick, like a frame or a commercial licence.</p>
          <div v-for="(a, i) in p.addons" :key="a.id || `n${i}`" class="addon">
            <input v-model="a.name" class="input" placeholder="Black wood frame" required />
            <input v-model="a.note" class="input" placeholder="Ships flat, ready to hang" />
            <input v-model="a.price_usd" class="input mono" placeholder="$" inputmode="decimal" required />
            <input v-model="a.price_bdt" class="input mono" placeholder="৳" inputmode="decimal" />
            <button type="button" class="btn small" aria-label="Remove this add-on" @click="p.addons.splice(i, 1)">✕</button>
          </div>
          <p v-if="p.addons.length" class="muted small">An add-on without a taka price can only be bought in dollars.</p>
        </section>
      </div>

      <aside class="stack">
        <section class="panel panel-pad stack">
          <div class="label">Pictures</div>
          <p v-if="isNew" class="muted small">Create the product first; then add pictures.</p>
          <template v-else>
            <div v-for="(im, i) in p.images" :key="im.id" class="pic">
              <div class="well"><img :src="im.thumb" :alt="im.alt" /></div>
              <div class="stack tight">
                <input v-model="im.alt" class="input small-in" placeholder="Describe it" @change="image(im, { alt: im.alt })" />
                <div class="row">
                  <span v-if="i === 0" class="mono muted small">Cover</span>
                  <button v-else type="button" class="btn small" @click="image(im, { first: true })">Make cover</button>
                  <ConfirmButton label="Remove" confirm-label="Sure?" kind="danger" class="small" @confirm="image(im)" />
                </div>
              </div>
            </div>
            <label class="btn small file-btn">{{ busy === "image" ? "Uploading…" : "Add a picture" }}
              <input type="file" hidden accept="image/jpeg,image/png,image/webp" :disabled="!!busy" @change="(e) => upload(e, 'image')" /></label>
            <p class="muted small">Shown whole, never cropped. The first one is the cover.</p>
            <p v-if="imgErr" class="error">{{ imgErr }}</p>
          </template>
        </section>
        <section class="panel panel-pad stack">
          <label class="check"><input v-model="p.is_published" type="checkbox" /> Published</label>
          <p v-if="err('is_published')" class="error">{{ err("is_published") }}</p>
          <label class="check"><input v-model="p.is_featured" type="checkbox" /> Featured on the store's home</label>
          <label class="field"><span class="label">Order (low first)</span><input v-model.number="p.order" type="number" min="0" class="input" /></label>
          <div class="row">
            <span v-if="saved" class="note">{{ saved }}</span>
            <span class="spacer" />
            <button class="btn primary" :disabled="saving">{{ saving ? "Saving…" : isNew ? "Create" : "Save" }}</button>
          </div>
          <p v-if="error" class="error">{{ error.message || error }}</p>
          <p v-if="!isNew && p.sold" class="mono muted small">{{ p.sold }} sold</p>
        </section>
        <ConfirmButton v-if="!isNew" label="Delete product" confirm-label="Delete for good?" kind="danger" @confirm="remove" />
      </aside>
    </div>
  </form>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; align-items: start; }
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.narrow { max-width: 260px; }
.small { font-size: 12.5px; margin: 0; }
.tight { gap: 8px; }
.addon { display: grid; grid-template-columns: 1.2fr 1.4fr 80px 80px auto; gap: 8px; align-items: center; }
.pic { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 12px; align-items: start; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
.well { aspect-ratio: 4 / 3; display: grid; place-items: center; background: var(--night); border-radius: 6px; padding: 6px; }
.well img { width: 100%; height: 100%; object-fit: contain; display: block; }
.small-in { height: 32px; padding: 5px 9px; font-size: 13px; }
.file-btn { cursor: pointer; align-self: start; justify-self: start; }
@media (max-width: 980px) { .grid, .three { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) {
  .two { grid-template-columns: minmax(0, 1fr); }
  /* name / dollars, taka, remove / note */
  .addon { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
  .addon > :first-child { grid-column: 1 / -1; }
  .addon > :nth-child(2) { grid-column: 1 / -1; order: 3; }
}
</style>
