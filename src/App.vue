<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "./api.js";
import { useSession } from "./session.js";
import Boat from "./components/Boat.vue";

const session = useSession();
const route = useRoute();
const router = useRouter();
const menuOpen = ref(false);
const newBriefs = ref(0);
const gallery = ref({ proposals: 0, proposed_shows: 0, proposed_lots: 0, entries_to_review: 0 });
const store = ref({ to_confirm: 0, to_ship: 0, low_stock: 0 });
const djangoAdmin = `${import.meta.env.VITE_API_URL.replace(/\/$/, "")}/django-admin/`;

const showShell = computed(() => session.isStaff && !route.meta.public);

async function refreshCounts() {
  if (!showShell.value) return;
  try {
    const t = await api("/v1/admin/today/");
    newBriefs.value = t.briefs.new;
    gallery.value = t.gallery;
    store.value = t.store;
  } catch {
    /* the page itself shows errors */
  }
}
watch(() => route.fullPath, () => { menuOpen.value = false; });
watch(() => [route.fullPath, showShell.value], refreshCounts, { immediate: true });
window.addEventListener("srabon:counts", refreshCounts);

async function logout() {
  await session.logout();
  router.push({ name: "login" });
}

const nav = [
  { group: null, items: [{ to: "/", label: "Today", exact: true }] },
  { group: "Studio", items: [
    { to: "/briefs", label: "Briefs", badge: () => newBriefs.value },
    { to: "/projects", label: "Projects" },
  ] },
  { group: "Gallery", items: [
    { to: "/gallery/exhibitions", label: "Exhibitions", badge: () => gallery.value.entries_to_review + gallery.value.proposed_shows },
    { to: "/gallery/auctions", label: "Auctions", badge: () => gallery.value.proposed_lots },
    { to: "/gallery/artworks", label: "Artworks" },
  ] },
  { group: "Store", items: [
    { to: "/store/orders", label: "Orders", badge: () => store.value.to_confirm + store.value.to_ship },
    { to: "/store/products", label: "Products", badge: () => store.value.low_stock },
    { to: "/store/settings", label: "Store settings" },
  ] },
  { group: "Content", items: [
    { to: "/content/news", label: "News" },
    { to: "/content/faq", label: "FAQ" },
    { to: "/content/settings", label: "Site settings" },
  ] },
  { group: "Email", items: [
    { to: "/email/templates", label: "Templates" },
    { to: "/email/sent", label: "Sent" },
  ] },
  { group: "System", items: [{ to: "/system/audit", label: "Audit log" }] },
];

function active(item) {
  return item.exact ? route.path === item.to : route.path.startsWith(item.to);
}
</script>

<template>
  <div v-if="showShell" class="shell" :class="{ open: menuOpen }">
    <aside class="side">
      <div class="brand">
        <RouterLink to="/" class="home" aria-label="Today"><Boat class="mark" hover /><span class="word">Srabon</span></RouterLink>
        <span class="label">Admin</span>
        <button class="menu btn small" @click="menuOpen = !menuOpen">
          {{ menuOpen ? "Close" : "Menu" }}<span v-if="(newBriefs || gallery.entries_to_review || gallery.proposals || store.to_confirm || store.to_ship) && !menuOpen" class="dot" />
        </button>
      </div>
      <nav class="nav">
        <div v-for="block in nav" :key="block.group || 'top'" class="block">
          <div v-if="block.group" class="label group">{{ block.group }}</div>
          <RouterLink v-for="item in block.items" :key="item.to" :to="item.to" class="item" :class="{ on: active(item) }">
            {{ item.label }}
            <span v-if="item.badge && item.badge()" class="badge">{{ item.badge() }}</span>
          </RouterLink>
        </div>
        <div class="block">
          <a class="item ext" :href="djangoAdmin" target="_blank" rel="noopener">Django admin ↗</a>
        </div>
      </nav>
      <div class="me">
        <div class="mono muted">{{ session.user?.display_name || session.user?.username }}</div>
        <button class="btn small" @click="logout">Log out</button>
      </div>
    </aside>
    <main class="main">
      <RouterView :key="route.fullPath" />
    </main>
  </div>
  <RouterView v-else />
</template>

<style scoped>
.shell { display: grid; grid-template-columns: 232px 1fr; min-height: 100vh; }
.side {
  position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column;
  border-right: 1px solid var(--line); padding: 22px 16px; background: var(--night);
}
.brand { display: flex; align-items: baseline; gap: 10px; padding: 0 10px 22px; }
.home { display: flex; align-items: baseline; gap: 8px; text-decoration: none; color: var(--cream); }
.mark { width: 34px; height: 34px; align-self: flex-end; margin-bottom: -2px; }
.word { font: 400 26px/1 var(--serif); font-style: italic; }
.menu { display: none; margin-left: auto; }
.nav { flex: 1; overflow-y: auto; }
.block { margin-bottom: 18px; }
.group { padding: 0 10px 6px; color: var(--muted); }
.item {
  display: flex; align-items: center; justify-content: space-between; padding: 7px 10px; border-radius: 8px;
  text-decoration: none; color: var(--cream-2); transition: background 0.2s var(--ease), color 0.2s var(--ease);
}
.item:hover { color: var(--cream); background: rgba(127, 166, 201, 0.07); }
.item.on { color: var(--cream); background: var(--storm); }
.item.ext { color: var(--muted); font-size: 13px; }
.badge {
  min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: var(--marigold); color: #1a0f05;
  font: 600 11px/20px var(--mono); text-align: center;
}
.dot { width: 7px; height: 7px; border-radius: 50%; background: var(--marigold); }
.me { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 14px 10px 0; border-top: 1px solid var(--line); }
.main { padding: 40px clamp(20px, 4vw, 56px) 80px; max-width: 1180px; width: 100%; }

@media (max-width: 820px) {
  .shell { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
  .side { position: sticky; z-index: 5; height: auto; padding: 14px 16px; border-right: 0; border-bottom: 1px solid var(--line); }
  .brand { padding: 0; align-items: center; }
  .menu { display: inline-flex; }
  .nav, .me { display: none; }
  .open .nav { display: block; margin-top: 16px; max-height: 70vh; }
  .open .me { display: flex; }
  .main { padding: 26px 18px 70px; }
}
</style>
