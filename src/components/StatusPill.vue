<script setup>
defineProps({ status: String, label: String });
</script>

<template>
  <span class="pill" :class="status">{{ label || status }}</span>
</template>

<style scoped>
.pill {
  display: inline-block; padding: 4px 9px; border-radius: 999px; border: 1px solid var(--line-2);
  font: 600 10px/1 var(--mono); letter-spacing: 0.1em; text-transform: uppercase; color: var(--cream-2);
  white-space: nowrap;
}
.new { color: var(--marigold); border-color: rgba(255, 122, 31, 0.55); }
.asked { color: var(--rain); border-color: rgba(127, 166, 201, 0.5); }
.accepted { color: var(--night); background: var(--cream); border-color: var(--cream); }
.declined, .archived { color: var(--muted); }
</style>
