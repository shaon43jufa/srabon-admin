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
/* gallery: marigold = waiting on you, rain = running now */
.pending, .proposed { color: var(--marigold); border-color: rgba(255, 122, 31, 0.55); }
.live, .open_call, .judging { color: var(--rain); border-color: rgba(127, 166, 201, 0.5); }
.showing, .approved { color: var(--night); background: var(--cream); border-color: var(--cream); }
.past, .ended, .rejected, .cancelled, .deleted, .withdrawn, .draft { color: var(--muted); }
/* store orders: marigold = your move, rain = on its way, filled = done */
.says_paid, .to_ship { color: var(--marigold); border-color: rgba(255, 122, 31, 0.55); }
.awaiting { color: var(--cream-2); }
.paid, .shipped { color: var(--rain); border-color: rgba(127, 166, 201, 0.5); }
.delivered { color: var(--night); background: var(--cream); border-color: var(--cream); }
.refunded { color: var(--muted); }
</style>
