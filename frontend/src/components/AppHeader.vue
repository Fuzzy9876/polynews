<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { REFRESH_OPTIONS } from '../composables/useAutoRefresh';

defineProps<{
  isDark: boolean;
  refreshInterval: number;
}>();

const emit = defineEmits<{
  toggleTheme: [];
  setRefreshInterval: [value: number];
}>();

const currentTime = ref('');
let clockTimer: ReturnType<typeof setInterval> | null = null;

function updateClock() {
  const now = new Date();
  currentTime.value = now.toLocaleTimeString('zh-CN', { hour12: false });
}

onMounted(() => {
  updateClock();
  clockTimer = setInterval(updateClock, 200);
});

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer);
});
</script>

<template>
  <header class="header">
    <div class="header-inner">
      <!-- Left: brand -->
      <div class="brand">
        <h1 class="brand-name">PolyNews</h1>
        <span class="brand-sub">财经新闻聚合</span>
      </div>

      <!-- Center: clock -->
      <time class="clock">{{ currentTime }}</time>

      <!-- Right: controls -->
      <div class="controls">
        <!-- Refresh interval selector -->
        <div class="segmented" role="group" aria-label="自动刷新间隔">
          <button
            v-for="opt in REFRESH_OPTIONS"
            :key="opt.value"
            class="seg-btn"
            :class="{ active: refreshInterval === opt.value }"
            @click="emit('setRefreshInterval', opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>

        <!-- Theme toggle -->
        <div class="segmented theme-seg" role="group" aria-label="主题切换">
          <button
            class="seg-btn"
            :class="{ active: !isDark }"
            @click="isDark && emit('toggleTheme')"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          </button>
          <button
            class="seg-btn"
            :class="{ active: isDark }"
            @click="!isDark && emit('toggleTheme')"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 50;
  border-bottom: 1px solid var(--border);
  background-color: color-mix(in srgb, var(--bg-primary) 85%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition: background-color 0.3s ease, border-color 0.3s ease;
}

.header-inner {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  max-width: 80rem;
  margin: 0 auto;
  padding: 0.625rem 1rem;
  gap: 1rem;
}

@media (min-width: 640px) {
  .header-inner {
    padding: 0.625rem 1.5rem;
  }
}

@media (min-width: 1024px) {
  .header-inner {
    padding: 0.625rem 2rem;
  }
}

/* Brand */
.brand {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
}

.brand-name {
  font-family: var(--font-display);
  font-style: italic;
  font-weight: 600;
  font-size: 1.25rem;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  transition: color 0.3s ease;
}

.brand-sub {
  font-size: 0.75rem;
  color: var(--text-secondary);
  transition: color 0.3s ease;
}

/* Clock */
.clock {
  font-size: 0.9375rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.05em;
  color: var(--text-primary);
  transition: color 0.3s ease;
  white-space: nowrap;
}

/* Controls */
.controls {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  justify-content: flex-end;
}

/* Segmented control */
.segmented {
  display: flex;
  border-radius: 8px;
  border: 1px solid var(--border);
  overflow: hidden;
  transition: border-color 0.3s ease;
}

.seg-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.25rem 0.625rem;
  font-size: 0.6875rem;
  font-family: var(--font-body);
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  line-height: 1.4;
}

.seg-btn:hover {
  color: var(--text-primary);
}

.seg-btn.active {
  background: var(--accent);
  color: white;
}

.theme-seg .seg-btn {
  padding: 0.25rem 0.5rem;
}

/* Hide labels on very small screens */
@media (max-width: 480px) {
  .brand-sub {
    display: none;
  }
  .seg-btn {
    padding: 0.25rem 0.4rem;
    font-size: 0.625rem;
  }
}
</style>
