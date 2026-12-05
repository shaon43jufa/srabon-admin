<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { api } from "../api.js";
import { ago } from "../format.js";
import { useSession } from "../session.js";
import PageHead from "../components/PageHead.vue";
import Loading from "../components/Loading.vue";

const data = ref(null);
const error = ref(null);
const router = useRouter();
const session = useSession();

const hour = new Date().getHours();
const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

onMounted(async () => {
  try {
    data.value = await api("/v1/admin/today/");
  } catch (e) {
    error.value = e;
  }
});
</script>

<template>
  <PageHead :eyebrow="today">
    <template #title>{{ greeting }}, <em>{{ session.user?.display_name || session.user?.username }}</em></template>
  </PageHead>

  <Loading v-if="!data" :error="error" />
  <template v-else>
    <section class="stats">
      <RouterLink to="/briefs?status=new" class="stat panel" :class="{ hot: data.briefs.new }">
        <span class="label">New briefs</span>
        <span class="num">{{ data.briefs.new }}</span>
        <span class="muted">{{ data.briefs.new ? "waiting for your reply" : "all answered" }}</span>
      </RouterLink>
      <RouterLink to="/briefs?status=asked" class="stat panel">
        <span class="label">Waiting on client</span>
        <span class="num">{{ data.briefs.waiting_on_client }}</span>
        <span class="muted">you asked a question</span>
      </RouterLink>
      <div class="stat panel">
        <span class="label">This week</span>
        <span class="num">{{ data.briefs.this_week }}</span>
        <span class="muted">briefs in the last 7 days</span>
      </div>
    </section>

    <section v-if="data.projects" class="stats">
      <RouterLink to="/projects" class="stat panel">
        <span class="label">Projects</span>
        <span class="num">{{ data.projects.active }}</span>
        <span class="muted">in progress</span>
      </RouterLink>
      <RouterLink :to="data.projects.due_this_week[0] ? `/projects/${data.projects.due_this_week[0].id}` : '/projects'" class="stat panel"
        :class="{ hot: data.projects.due_this_week.length }">
        <span class="label">Due this week</span>
        <span class="num">{{ data.projects.due_this_week.length }}</span>
        <span class="muted">{{ data.projects.due_this_week.map((p) => p.title.split(" · ")[0]).join(", ") || "nothing due" }}</span>
      </RouterLink>
      <RouterLink :to="data.projects.new_files[0] ? `/projects/${data.projects.new_files[0].project_id}` : '/projects'" class="stat panel"
        :class="{ hot: data.projects.new_files.length }">
        <span class="label">Files arrived</span>
        <span class="num">{{ data.projects.new_files_count }}</span>
        <span class="muted">{{ data.projects.new_files[0] ? `${data.projects.new_files[0].name} → ${data.projects.new_files[0].project.split(" · ")[0]}` : "in the last 2 days" }}</span>
      </RouterLink>
    </section>

    <section v-if="data.gallery" class="stats gallery">
      <RouterLink to="/gallery/exhibitions" class="stat panel" :class="{ hot: data.gallery.entries_to_review }">
        <span class="label">Entries to review</span>
        <span class="num">{{ data.gallery.entries_to_review }}</span>
        <span class="muted">open-call works waiting</span>
      </RouterLink>
      <RouterLink :to="data.gallery.proposed_shows ? '/gallery/exhibitions?tab=proposed' : data.gallery.proposed_lots ? '/gallery/auctions?tab=proposed' : '/gallery/exhibitions'" class="stat panel" :class="{ hot: data.gallery.proposals }">
        <span class="label">Gallery proposals</span>
        <span class="num">{{ data.gallery.proposals }}</span>
        <span class="muted">shows and lots from artists</span>
      </RouterLink>
      <RouterLink to="/gallery/auctions?tab=live" class="stat panel">
        <span class="label">Live auctions</span>
        <span class="num">{{ data.gallery.live_auctions }}</span>
        <span class="muted">taking bids now</span>
      </RouterLink>
    </section>

    <section v-if="data.store" class="stats">
      <RouterLink to="/store/orders?tab=to_confirm" class="stat panel" :class="{ hot: data.store.to_confirm }">
        <span class="label">Payments to check</span>
        <span class="num">{{ data.store.to_confirm }}</span>
        <span class="muted">buyers say they paid</span>
      </RouterLink>
      <RouterLink to="/store/orders?tab=to_ship" class="stat panel" :class="{ hot: data.store.to_ship }">
        <span class="label">To ship</span>
        <span class="num">{{ data.store.to_ship }}</span>
        <span class="muted">paid prints and originals</span>
      </RouterLink>
      <RouterLink to="/store/orders?tab=pending" class="stat panel">
        <span class="label">Awaiting payment</span>
        <span class="num">{{ data.store.pending }}</span>
        <span class="muted">{{ data.store.low_stock ? `${data.store.low_stock} ${data.store.low_stock === 1 ? "product is" : "products are"} low or sold out` : "orders not paid yet" }}</span>
      </RouterLink>
    </section>

    <section class="panel">
      <div class="row panel-pad bar">
        <span class="label">Needs you now</span>
        <span class="spacer" />
        <RouterLink to="/briefs" class="btn small">All briefs</RouterLink>
      </div>
      <p v-if="!data.briefs.latest_new.length" class="empty muted">Nothing new. Every brief has an answer.</p>
      <ul v-else class="list">
        <li v-for="b in data.briefs.latest_new" :key="b.id" @click="router.push(`/briefs/${b.id}`)">
          <div>
            <div class="who">{{ b.name }} <span class="muted" v-if="b.artist && b.artist !== b.name">· {{ b.artist }}</span></div>
            <div class="about muted">{{ b.about }}</div>
          </div>
          <div class="meta">
            <span class="mono">{{ b.service_label }}</span>
            <span class="mono muted">{{ ago(b.created_at) }}</span>
          </div>
        </li>
      </ul>
    </section>
  </template>
</template>

<style scoped>
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px; }
.stat { display: flex; flex-direction: column; gap: 6px; padding: 20px 22px; text-decoration: none; transition: border-color 0.25s var(--ease); }
a.stat:hover { border-color: var(--line-2); }
.num { font: 400 52px/1 var(--serif); }
.stat.hot { border-color: rgba(255, 122, 31, 0.45); }
.stat.hot .num, .stat.hot .label { color: var(--marigold); }
.bar { border-bottom: 1px solid var(--line); padding-top: 14px; padding-bottom: 14px; }
.empty { padding: 26px 22px; margin: 0; }
.list { list-style: none; margin: 0; padding: 0; }
.list li {
  display: flex; justify-content: space-between; gap: 20px; padding: 16px 22px; cursor: pointer;
  border-top: 1px solid var(--line); transition: background 0.2s var(--ease);
}
.list li:first-child { border-top: 0; }
.list li:hover { background: rgba(127, 166, 201, 0.06); }
.who { font-weight: 600; }
.about { display: -webkit-box; -webkit-line-clamp: 1; line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; max-width: 60ch; }
.meta { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; white-space: nowrap; }
@media (max-width: 820px) {
  .stats { grid-template-columns: 1fr 1fr; }
  .stats .stat:last-child { grid-column: span 2; }
  .num { font-size: 40px; }
  .list li { flex-direction: column; gap: 8px; }
  .meta { flex-direction: row; align-items: center; justify-content: space-between; }
}
</style>
