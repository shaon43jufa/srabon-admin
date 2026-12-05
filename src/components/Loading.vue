<script setup>
// Waiting for the API: the paper boat's loading loop (unfold, fold, turn).
import Boat from "./Boat.vue";
defineProps({ error: [String, Object] });
</script>

<template>
  <p v-if="error" class="error">{{ typeof error === "string" ? error : error.message }}</p>
  <div v-else class="loading" role="status" aria-label="Loading">
    <Boat cut="full" motion="loop" class="b" />
  </div>
</template>

<style scoped>
.loading { display: grid; place-items: center; padding: 56px 0; }
.b { width: 56px; height: 56px; }
</style>
