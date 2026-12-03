<script setup>
defineProps({ error: [String, Object] });
</script>

<template>
  <p v-if="error" class="error">{{ typeof error === "string" ? error : error.message }}</p>
  <div v-else class="loading" aria-label="Loading"><span /></div>
</template>

<style scoped>
.loading { height: 2px; background: var(--line); overflow: hidden; border-radius: 2px; margin: 40px 0; }
.loading span { display: block; width: 30%; height: 100%; background: var(--rain); animation: slide 1.1s var(--ease) infinite; }
@keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(340%); } }
</style>
