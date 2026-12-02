<script setup>
import { useToast } from '../../composables/useToast'
const { toasts, remove } = useToast()

const classes = {
  success: 'text-bg-success',
  info: 'text-bg-primary',
  error: 'text-bg-danger',
}
</script>

<template>
  <Teleport to="body">
    <div class="toast-stack" aria-live="polite">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast show border-0 mb-2"
        :class="classes[toast.type]"
        role="alert"
      >
        <div class="d-flex">
          <div class="toast-body">{{ toast.message }}</div>
          <button
            type="button"
            class="btn-close btn-close-white me-2 my-auto"
            aria-label="Fechar"
            @click="remove(toast.id)"
          />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 3000;
  width: min(380px, calc(100vw - 32px));
}
</style>
