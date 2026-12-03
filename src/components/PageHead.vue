<script setup>
defineProps({ eyebrow: String, title: String });
</script>

<template>
  <header class="head">
    <div>
      <div v-if="eyebrow" class="label">{{ eyebrow }}</div>
      <h1 class="title"><slot name="title">{{ title }}</slot></h1>
    </div>
    <div class="actions"><slot /></div>
  </header>
</template>

<style scoped>
.head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 26px; }
.head .label { margin-bottom: 10px; }
.actions { display: flex; gap: 10px; flex-wrap: wrap; }
</style>
