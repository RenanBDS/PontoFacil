<script setup>
import BaseModal from './BaseModal.vue'
const props = defineProps({
  title: { type: String, default: 'Confirmar ação' },
  message: { type: String, required: true },
  confirmLabel: { type: String, default: 'Confirmar' },
  confirmVariant: { type: String, default: 'danger' },
  busy: { type: Boolean, default: false },
})
const emit = defineEmits(['confirm', 'close'])
</script>

<template>
  <BaseModal :title="props.title" :busy="props.busy" @close="emit('close')">
    <p class="mb-0">{{ props.message }}</p>
    <template #footer>
      <button class="btn btn-outline-secondary" :disabled="props.busy" @click="emit('close')">Cancelar</button>
      <button class="btn" :class="`btn-${props.confirmVariant}`" :disabled="props.busy" @click="emit('confirm')">
        {{ props.busy ? 'Aguarde...' : props.confirmLabel }}
      </button>
    </template>
  </BaseModal>
</template>
