import { createApp } from "vue";
import { createPinia } from "pinia";
import "@fontsource-variable/fraunces";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "./styles/base.css";
import App from "./App.vue";
import { router } from "./router.js";

createApp(App).use(createPinia()).use(router).mount("#app");
