<script setup>
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSession } from "../session.js";
import Boat from "../components/Boat.vue";

const session = useSession();
const route = useRoute();
const router = useRouter();
const username = ref("");
const password = ref("");
const error = ref("");
const busy = ref(false);

async function submit() {
  error.value = "";
  busy.value = true;
  try {
    const user = await session.login(username.value.trim(), password.value);
    if (!user.is_staff) {
      await session.logout();
      error.value = "This account isn't a staff account.";
      return;
    }
    router.replace(route.query.next || "/");
  } catch (e) {
    error.value = e.status === 429 ? "Too many tries. Wait a while and try again." : e.message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="wrap">
    <form class="card stack" @submit.prevent="submit">
      <div>
        <Boat cut="full" motion="drop" class="boat" />
        <div class="label">Studio Srabon · Admin</div>
        <h1 class="title">Good to see you<em>.</em></h1>
      </div>
      <label class="field">
        <span class="label">Username or email</span>
        <input v-model="username" class="input" autocomplete="username" autofocus required />
      </label>
      <label class="field">
        <span class="label">Password</span>
        <input v-model="password" class="input" type="password" autocomplete="current-password" required />
      </label>
      <p v-if="error" class="error">{{ error }}</p>
      <button class="btn primary" :disabled="busy">{{ busy ? "Logging in…" : "Log in" }}</button>
    </form>
  </div>
</template>

<style scoped>
.wrap {
  min-height: 100vh; display: grid; place-items: center; padding: 24px;
  background: radial-gradient(1200px 600px at 70% -10%, rgba(127, 166, 201, 0.12), transparent 60%), var(--night);
}
.card { width: min(380px, 100%); --gap: 18px; }
.card .title { margin-top: 12px; font-size: 40px; }
.boat { width: 84px; height: 84px; margin: 0 0 14px -10px; }
.card .btn { width: 100%; justify-content: center; height: 40px; }
</style>
