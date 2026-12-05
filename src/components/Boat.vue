<script setup>
// The paper boat, from srabon-ui/brand (synced from whoami/brand/logo/make_logo.py).
// motion: "" (still) | "loop" (the loading loop) | "drop" | any BoatMotion name; hover: rock on pointer-over.
import { onBeforeUnmount, onMounted, ref } from "vue";
import small from "srabon-ui/brand/boat-small.svg?raw";
import boat from "srabon-ui/brand/boat-boat.svg?raw";
import full from "srabon-ui/brand/boat-full.svg?raw";
import { BoatMotion } from "srabon-ui/brand/boat-motion.js";

const props = defineProps({
  cut: { type: String, default: "small" },
  motion: { type: String, default: "" },
  hover: { type: Boolean, default: false },
});
const svgs = { small, boat, full };
const html = (svgs[props.cut] || small).replace('role="img" aria-label="Studio Srabon"', 'aria-hidden="true" focusable="false"');
const host = ref(null);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

onMounted(() => {
  const svg = host.value?.querySelector("svg");
  if (!svg || still) return;
  if (props.motion) BoatMotion.play(svg, props.motion);
  if (props.hover) BoatMotion.hover(svg, host.value.closest("a, button") || svg);
});
onBeforeUnmount(() => {
  const svg = host.value?.querySelector("svg");
  if (svg) BoatMotion.reset(svg);
});
</script>

<template>
  <span ref="host" class="boat-host" v-html="html" />
</template>

<style scoped>
.boat-host { display: inline-block; line-height: 0; color: var(--cream); --boat-shade: #cdbfa6; }
.boat-host :deep(svg) { width: 100%; height: 100%; overflow: visible; }
</style>
