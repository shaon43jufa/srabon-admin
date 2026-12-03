import { defineStore } from "pinia";
import { api, setCsrf } from "./api.js";

export const useSession = defineStore("session", {
  state: () => ({ user: null, loaded: false }),
  getters: {
    isStaff: (s) => Boolean(s.user?.is_staff),
  },
  actions: {
    async load() {
      try {
        this.user = (await api("/v1/accounts/me/")).user;
      } catch {
        this.user = null;
      }
      this.loaded = true;
    },
    async login(username, password) {
      const data = await api("/v1/accounts/login/", { method: "POST", body: { username, password } });
      setCsrf(data.csrfToken); // Django rotates the token on login
      this.user = data.user;
      return data.user;
    },
    async logout() {
      try {
        await api("/v1/accounts/logout/", { method: "POST" });
      } finally {
        setCsrf(null);
        this.user = null;
      }
    },
  },
});
