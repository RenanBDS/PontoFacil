<script setup>
const props = defineProps({
  title: { type: String, required: true },
  busy: { type: Boolean, default: false },
})
const emit = defineEmits(['close'])
</script>

<template>
  <Teleport to="body">
    <div class="modal-backdrop-custom" @click.self="!props.busy && emit('close')">
      <section class="modal-card-custom" role="dialog" aria-modal="true">
        <header class="d-flex justify-content-between align-items-center gap-3 mb-3">
          <h2 class="h5 mb-0">{{ props.title }}</h2>
          <button class="btn-close" :disabled="props.busy" @click="emit('close')" />
        </header>
        <slot />
        <footer v-if="$slots.footer" class="d-flex justify-content-end gap-2 mt-4">
          <slot name="footer" />
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-backdrop-custom {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(15, 23, 42, .55);
}
.modal-card-custom {
  width: min(680px, 100%);
  max-height: 90vh;
  overflow: auto;
  padding: 24px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(15, 23, 42, .25);
}
</style>
