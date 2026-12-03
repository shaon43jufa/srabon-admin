import { createRouter, createWebHistory } from "vue-router";
import { useSession } from "./session.js";

const routes = [
  { path: "/login", name: "login", component: () => import("./views/Login.vue"), meta: { public: true, title: "Log in" } },
  { path: "/", name: "today", component: () => import("./views/Today.vue"), meta: { title: "Today" } },
  { path: "/briefs", name: "briefs", component: () => import("./views/Briefs.vue"), meta: { title: "Briefs" } },
  { path: "/briefs/:id", name: "brief", component: () => import("./views/BriefDetail.vue"), props: true, meta: { title: "Brief" } },
  { path: "/content/news", name: "news", component: () => import("./views/News.vue"), meta: { title: "News" } },
  { path: "/content/news/:id", name: "news-edit", component: () => import("./views/NewsEdit.vue"), props: true, meta: { title: "News post" } },
  { path: "/content/faq", name: "faq", component: () => import("./views/Faq.vue"), meta: { title: "FAQ" } },
  { path: "/content/settings", name: "site-settings", component: () => import("./views/SiteSettings.vue"), meta: { title: "Site settings" } },
  { path: "/email/templates", name: "templates", component: () => import("./views/Templates.vue"), meta: { title: "Email templates" } },
  { path: "/email/templates/:id", name: "template-edit", component: () => import("./views/TemplateEdit.vue"), props: true, meta: { title: "Email template" } },
  { path: "/email/sent", name: "sent", component: () => import("./views/SentEmails.vue"), meta: { title: "Sent emails" } },
  { path: "/system/audit", name: "audit", component: () => import("./views/Audit.vue"), meta: { title: "Audit log" } },
  { path: "/:rest(.*)*", name: "missing", component: () => import("./views/NotFound.vue"), meta: { title: "Not found" } },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach(async (to) => {
  const session = useSession();
  if (!session.loaded) await session.load();
  if (to.meta.public) return session.isStaff && to.name === "login" ? { name: "today" } : true;
  if (!session.isStaff) return { name: "login", query: to.fullPath !== "/" ? { next: to.fullPath } : {} };
  return true;
});

router.afterEach((to) => {
  document.title = `${to.meta.title || "Admin"} · Srabon`;
});
