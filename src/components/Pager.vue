<script setup>
const props = defineProps({ page: Number, count: Number, size: { type: Number, default: 50 } });
const emit = defineEmits(["go"]);
const pages = () => Math.max(1, Math.ceil((props.count || 0) / props.size));
</script>

<template>
  <div v-if="pages() > 1" class="row pager">
    <button class="btn small" :disabled="page <= 1" @click="emit('go', page - 1)">← Newer</button>
    <span class="mono muted">{{ page }} / {{ pages() }}</span>
    <button class="btn small" :disabled="page >= pages()" @click="emit('go', page + 1)">Older →</button>
  </div>
</template>

<style scoped>
.pager { justify-content: center; margin-top: 18px; }
</style>
