import { createRouter, createWebHistory } from "vue-router";
import { useSession } from "./session.js";

const routes = [
  { path: "/login", name: "login", component: () => import("./views/Login.vue"), meta: { public: true, title: "Log in" } },
  { path: "/", name: "today", component: () => import("./views/Today.vue"), meta: { title: "Today" } },
  { path: "/briefs", name: "briefs", component: () => import("./views/Briefs.vue"), meta: { title: "Briefs" } },
  { path: "/briefs/:id", name: "brief", component: () => import("./views/BriefDetail.vue"), props: true, meta: { title: "Brief" } },
  { path: "/projects", name: "projects", component: () => import("./views/Projects.vue"), meta: { title: "Projects" } },
  { path: "/projects/:id", name: "project", component: () => import("./views/ProjectDetail.vue"), props: true, meta: { title: "Project" } },
  { path: "/gallery/exhibitions", name: "exhibitions", component: () => import("./views/gallery/Exhibitions.vue"), meta: { title: "Exhibitions" } },
  { path: "/gallery/exhibitions/:id", name: "exhibition", component: () => import("./views/gallery/ExhibitionEdit.vue"), props: true, meta: { title: "Exhibition" } },
  { path: "/gallery/auctions", name: "auctions", component: () => import("./views/gallery/Auctions.vue"), meta: { title: "Auctions" } },
  { path: "/gallery/auctions/:id", name: "auction", component: () => import("./views/gallery/AuctionEdit.vue"), props: true, meta: { title: "Auction" } },
  { path: "/gallery/artworks", name: "artworks", component: () => import("./views/gallery/Artworks.vue"), meta: { title: "Artworks" } },
  { path: "/gallery/artworks/:id", name: "artwork", component: () => import("./views/gallery/ArtworkEdit.vue"), props: true, meta: { title: "Artwork" } },
  { path: "/store/orders", name: "orders", component: () => import("./views/store/Orders.vue"), meta: { title: "Orders" } },
  { path: "/store/orders/:id", name: "order", component: () => import("./views/store/OrderDetail.vue"), props: true, meta: { title: "Order" } },
  { path: "/store/products", name: "products", component: () => import("./views/store/Products.vue"), meta: { title: "Products" } },
  { path: "/store/products/:id", name: "product", component: () => import("./views/store/ProductEdit.vue"), props: true, meta: { title: "Product" } },
  { path: "/store/settings", name: "store-settings", component: () => import("./views/store/StoreSetup.vue"), meta: { title: "Store settings" } },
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
