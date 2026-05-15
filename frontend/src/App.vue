<script setup lang="ts">
import { watch, nextTick } from 'vue';
import { useTheme } from './composables/useTheme';
import { useAutoRefresh } from './composables/useAutoRefresh';
import { useArticles } from './composables/useArticles';
import AppHeader from './components/AppHeader.vue';
import FilterBar from './components/FilterBar.vue';
import MasonryGrid from './components/MasonryGrid.vue';
import BackToTop from './components/BackToTop.vue';

const { isDark, toggleTheme } = useTheme();
const {
  articles,
  sources,
  loading,
  refreshing,
  hasMore,
  selectedSource,
  selectedCategory,
  listVersion,
  setSource,
  setCategory,
  loadMore,
  clearCategory,
  refresh,
} = useArticles();

// Scroll position preservation during refresh
let savedScrollY = 0;
let savedDocHeight = 0;

function onRefresh() {
  savedScrollY = window.scrollY;
  savedDocHeight = document.documentElement.scrollHeight;
  refresh();
}

// Expose for console testing: call testRefresh() in browser DevTools
(window as any).testRefresh = onRefresh;

watch(refreshing, (val, oldVal) => {
  if (oldVal && !val) {
    nextTick(() => {
      const newDocHeight = document.documentElement.scrollHeight;
      const delta = newDocHeight - savedDocHeight;
      if (delta > 0) {
        window.scrollTo(0, savedScrollY + delta);
      }
    });
  }
});

const { interval: refreshInterval, setInterval: setRefreshInterval } =
  useAutoRefresh(onRefresh);
</script>

<template>
  <div class="app-root">
    <AppHeader
      :is-dark="isDark"
      :refresh-interval="refreshInterval"
      @toggle-theme="toggleTheme"
      @set-refresh-interval="setRefreshInterval"
    />
    <main class="main-content">
      <FilterBar
        :sources="sources"
        :selected-source="selectedSource"
        @select-source="setSource"
      />
      <MasonryGrid
        :articles="articles"
        :loading="loading"
        :has-more="hasMore"
        :refreshing="refreshing"
        :selected-category="selectedCategory"
        :list-version="listVersion"
        @load-more="loadMore"
        @filter-category="setCategory"
        @clear-category="clearCategory"
      />
    </main>
    <BackToTop />
  </div>
</template>

<style scoped>
.app-root {
  min-height: 100vh;
  background-color: var(--bg-primary);
  transition: background-color 0.3s ease;
}

.main-content {
  max-width: 80rem;
  margin: 0 auto;
  padding: 1.5rem 1rem 5rem;
}

@media (min-width: 640px) {
  .main-content {
    padding-left: 1.5rem;
    padding-right: 1.5rem;
  }
}

@media (min-width: 1024px) {
  .main-content {
    padding-left: 2rem;
    padding-right: 2rem;
  }
}
</style>
