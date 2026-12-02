<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import TheNavbar from './components/layout/TheNavbar.vue'
import TheSidebar from './components/layout/TheSidebar.vue'
import TheFooter from './components/layout/TheFooter.vue'
import ToastContainer from './components/base/ToastContainer.vue'
import {
  startTerminalOfflineAgent,
  stopTerminalOfflineAgent,
} from './services/terminalOfflineAgent'

const route = useRoute()
const isFullscreen = computed(() => Boolean(route.meta.fullscreen))

onMounted(() => {
  startTerminalOfflineAgent()
})

onUnmounted(() => {
  stopTerminalOfflineAgent()
})
</script>

<template>
  <ToastContainer />
  <router-view v-if="isFullscreen" />

  <div v-else class="app-layout">
    <TheNavbar />
    <div class="app-body">
      <TheSidebar />
      <main class="app-content">
        <router-view />
      </main>
    </div>
    <TheFooter />
  </div>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f8fafc;
}
.app-body {
  flex: 1;
  display: flex;
  align-items: stretch;
  min-height: 0;
}
.app-content {
  flex: 1;
  min-width: 0;
  min-height: 0;
  padding: 32px;
  background: var(--neutral-color);
}
@media (max-width: 900px) {
  .app-content { padding: 20px; }
}
</style>
