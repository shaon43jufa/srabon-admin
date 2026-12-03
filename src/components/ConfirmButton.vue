<script setup>
// Two-step button for irreversible actions (send, delete). No browser dialogs.
import { onBeforeUnmount, ref } from "vue";

const props = defineProps({
  label: String,
  confirmLabel: String,
  kind: { type: String, default: "" },
  busy: Boolean,
  disabled: Boolean,
});
const emit = defineEmits(["confirm"]);
const armed = ref(false);
let timer;

function click() {
  if (!armed.value) {
    armed.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => (armed.value = false), 5000);
    return;
  }
  armed.value = false;
  emit("confirm");
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <button type="button" class="btn" :class="armed ? 'hot' : kind" :disabled="busy || disabled" @click="click">
    {{ busy ? "Working…" : armed ? props.confirmLabel : props.label }}
  </button>
</template>
