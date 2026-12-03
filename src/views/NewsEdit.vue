<script setup>
import { onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { api } from "../api.js";
import { slugify, toLocalInput } from "../format.js";
import PageHead from "../components/PageHead.vue";
import ConfirmButton from "../components/ConfirmButton.vue";
import Loading from "../components/Loading.vue";

const props = defineProps({ id: String });
const router = useRouter();
const isNew = props.id === "new";
const post = ref(isNew ? { title: "", slug: "", summary: "", body: "", is_published: false, published_at: new Date().toISOString() } : null);
const when = ref(isNew ? toLocalInput(post.value.published_at) : "");
const error = ref(null);
const fieldErrors = ref({});
const saving = ref(false);
const saved = ref("");
let slugTouched = !isNew;

onMounted(async () => {
  if (isNew) return;
  try {
    post.value = await api(`/v1/admin/content/news/${props.id}/`);
    when.value = toLocalInput(post.value.published_at);
  } catch (e) {
    error.value = e.status === 404 ? "That post doesn't exist." : e;
  }
});

watch(() => post.value?.title, (t) => {
  if (!slugTouched && t !== undefined) post.value.slug = slugify(t);
});

async function save() {
  saving.value = true;
  saved.value = "";
  fieldErrors.value = {};
  const body = { ...post.value, published_at: new Date(when.value).toISOString() };
  try {
    const result = await api(isNew ? "/v1/admin/content/news/" : `/v1/admin/content/news/${props.id}/`,
      { method: isNew ? "POST" : "PATCH", body });
    if (isNew) return router.replace(`/content/news/${result.id}`);
    post.value = result;
    saved.value = "Saved.";
  } catch (e) {
    fieldErrors.value = e.data || {};
    saved.value = "";
    if (!Object.keys(fieldErrors.value).length) error.value = e;
  } finally {
    saving.value = false;
  }
}

async function remove() {
  await api(`/v1/admin/content/news/${props.id}/`, { method: "DELETE" });
  router.replace("/content/news");
}
</script>

<template>
  <Loading v-if="!post" :error="error" />
  <form v-else @submit.prevent="save">
    <PageHead eyebrow="Content · News" :title="isNew ? 'New post' : post.title || 'Untitled'">
      <RouterLink to="/content/news" class="btn small">← News</RouterLink>
    </PageHead>
    <div class="grid">
      <section class="panel panel-pad stack">
        <label class="field"><span class="label">Title</span><input v-model="post.title" class="input" required /></label>
        <p v-if="fieldErrors.title" class="error">{{ fieldErrors.title.join(" ") }}</p>
        <label class="field"><span class="label">Address: /news/{{ post.slug || "…" }}</span>
          <input v-model="post.slug" class="input mono" @input="slugTouched = true" required />
        </label>
        <p v-if="fieldErrors.slug" class="error">{{ fieldErrors.slug.join(" ") }}</p>
        <label class="field"><span class="label">Summary (one line, shown in lists)</span><input v-model="post.summary" class="input" maxlength="300" /></label>
        <label class="field"><span class="label">Post (Markdown)</span><textarea v-model="post.body" class="textarea mono" rows="16" required /></label>
      </section>
      <aside class="stack">
        <section class="panel panel-pad stack">
          <label class="check"><input v-model="post.is_published" type="checkbox" /> Published</label>
          <label class="field"><span class="label">Date</span><input v-model="when" type="datetime-local" class="input" required /></label>
          <p class="muted small">A post with a future date stays hidden until then.</p>
          <div class="row">
            <span v-if="saved" class="note">{{ saved }}</span>
            <span class="spacer" />
            <button class="btn primary" :disabled="saving">{{ saving ? "Saving…" : isNew ? "Create" : "Save" }}</button>
          </div>
          <p v-if="error" class="error">{{ error.message || error }}</p>
        </section>
        <ConfirmButton v-if="!isNew" label="Delete post" confirm-label="Delete for good?" kind="danger" @confirm="remove" />
      </aside>
    </div>
  </form>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 16px; align-items: start; }
.small { font-size: 12.5px; margin: 0; }
@media (max-width: 980px) { .grid { grid-template-columns: 1fr; } }
</style>
