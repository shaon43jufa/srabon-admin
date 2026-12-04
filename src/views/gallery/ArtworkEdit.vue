<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { api } from "../../api.js";
import PageHead from "../../components/PageHead.vue";
import ConfirmButton from "../../components/ConfirmButton.vue";
import Loading from "../../components/Loading.vue";

const props = defineProps({ id: String });
const router = useRouter();
const isNew = props.id === "new";
const art = ref(isNew ? { title: "", artist: "Nasir Uddin Shaon", year: "", medium: "", size: "", description: "", is_curated: true, order: 0 } : null);
const file = ref(null);
const preview = ref("");
const error = ref(null);
const errs = ref({});
const saving = ref(false);
const saved = ref("");

onMounted(async () => {
  if (isNew) return;
  try {
    art.value = await api(`/v1/admin/gallery/artworks/${props.id}/`);
  } catch (e) {
    error.value = e.status === 404 ? "That artwork doesn't exist." : e;
  }
});

function pick(e) {
  file.value = e.target.files[0] || null;
  preview.value = file.value ? URL.createObjectURL(file.value) : "";
}

async function save() {
  saving.value = true;
  saved.value = "";
  errs.value = {};
  error.value = null;
  const fd = new FormData();
  for (const k of ["title", "artist", "year", "medium", "size", "description", "order"]) fd.append(k, art.value[k] ?? "");
  fd.append("is_curated", art.value.is_curated ? "true" : "false");
  if (file.value) fd.append("image", file.value);
  try {
    const r = await api(isNew ? "/v1/admin/gallery/artworks/" : `/v1/admin/gallery/artworks/${props.id}/`, { method: isNew ? "POST" : "PATCH", body: fd });
    if (isNew) return router.replace(`/gallery/artworks/${r.id}`);
    art.value = r;
    file.value = null;
    preview.value = "";
    saved.value = "Saved. The gallery shows it after its next build.";
  } catch (e) {
    errs.value = e.data || {};
    if (!Object.keys(errs.value).length || errs.value.detail) error.value = e;
  } finally {
    saving.value = false;
  }
}

async function remove() {
  try {
    await api(`/v1/admin/gallery/artworks/${props.id}/`, { method: "DELETE" });
    router.replace("/gallery/artworks");
  } catch (e) {
    error.value = e;
  }
}
const err = (k) => (errs.value[k] ? [].concat(errs.value[k]).join(" ") : "");
</script>

<template>
  <Loading v-if="!art" :error="error" />
  <form v-else @submit.prevent="save">
    <PageHead eyebrow="Gallery · Artworks" :title="isNew ? 'New artwork' : art.title || 'Untitled'">
      <RouterLink to="/gallery/artworks" class="btn small">← Artworks</RouterLink>
    </PageHead>
    <div class="grid">
      <section class="panel panel-pad stack">
        <label class="field"><span class="label">Title</span><input v-model="art.title" class="input" required /></label>
        <p v-if="err('title')" class="error">{{ err("title") }}</p>
        <label class="field"><span class="label">Artist (shown under the work)</span><input v-model="art.artist" class="input" required /></label>
        <div class="three">
          <label class="field"><span class="label">Medium</span><input v-model="art.medium" class="input" /></label>
          <label class="field"><span class="label">Size</span><input v-model="art.size" class="input" placeholder="60 × 90 cm" /></label>
          <label class="field"><span class="label">Year</span><input v-model="art.year" class="input" /></label>
        </div>
        <label class="field"><span class="label">About the work (Markdown)</span><textarea v-model="art.description" class="textarea" rows="7" /></label>
      </section>
      <aside class="stack">
        <section class="panel panel-pad stack">
          <div class="well"><img v-if="preview || art.image" :src="preview || art.image" alt="" /><span v-else class="muted">No image yet</span></div>
          <label class="field"><span class="label">{{ art.image ? "Replace the image" : "Image" }}</span><input type="file" accept="image/jpeg,image/png,image/webp" @change="pick" /></label>
          <p class="muted small">Shown whole, never cropped. Resized to 2400 px; location data is removed.</p>
          <p v-if="err('image')" class="error">{{ err("image") }}</p>
          <p v-if="art.width" class="mono muted small">{{ art.width }} × {{ art.height }} px</p>
        </section>
        <section class="panel panel-pad stack">
          <label class="check"><input v-model="art.is_curated" type="checkbox" /> In the collection (/artworks)</label>
          <label class="field"><span class="label">Order (low first)</span><input v-model.number="art.order" type="number" min="0" class="input" /></label>
          <div class="row">
            <span v-if="saved" class="note">{{ saved }}</span>
            <span class="spacer" />
            <button class="btn primary" :disabled="saving">{{ saving ? "Saving…" : isNew ? "Create" : "Save" }}</button>
          </div>
          <p v-if="error" class="error">{{ error.message || error }}</p>
        </section>
        <ConfirmButton v-if="!isNew" label="Delete artwork" confirm-label="Delete for good?" kind="danger" @confirm="remove" />
      </aside>
    </div>
  </form>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; align-items: start; }
.three { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.well { aspect-ratio: 4 / 3; display: grid; place-items: center; background: var(--night); border-radius: 8px; padding: 10px; }
.well img { width: 100%; height: 100%; object-fit: contain; display: block; }
.small { font-size: 12.5px; margin: 0; }
@media (max-width: 980px) { .grid, .three { grid-template-columns: minmax(0, 1fr); } }
</style>
