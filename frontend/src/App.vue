<script setup lang="ts">
import { watch } from 'vue';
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
  error,
  filterError,
  selectedSource,
  selectedCategory,
  listVersion,
  setSource,
  setCategory,
  loadMore,
  clearCategory,
  refresh,
} = useArticles();

function onRefresh() {
  refresh();
}

watch(refreshing, (val, oldVal) => {
  if (oldVal && !val) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      <div v-if="error" class="error-banner" role="alert">
        {{ error }}
      </div>
      <div v-if="filterError" class="filter-error" role="alert">
        {{ filterError }}
      </div>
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

.error-banner,
.filter-error {
  padding: 0.625rem 1rem;
  border-radius: 8px;
  font-size: 0.8125rem;
  margin-bottom: 1rem;
  transition: background-color 0.3s ease, color 0.3s ease;
}

.error-banner {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.filter-error {
  background: #fffbeb;
  color: #92400e;
  border: 1px solid #fde68a;
}

:root.dark .error-banner {
  background: #2d1b1b;
  color: #fca5a5;
  border-color: #7f1d1d;
}

:root.dark .filter-error {
  background: #2d2416;
  color: #fcd34d;
  border-color: #78350f;
}
</style>
