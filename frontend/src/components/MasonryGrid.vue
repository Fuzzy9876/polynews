<script setup lang="ts">
import type { Article } from '@shared/types';
import ArticleCard from './ArticleCard.vue';

defineProps<{
  articles: Article[];
  loading: boolean;
  hasMore: boolean;
  selectedSource: string;
  selectedCategory: string;
}>();

defineEmits<{
  loadMore: [];
  filterSource: [source: string];
  filterCategory: [category: string];
  clearFilters: [];
}>();
</script>

<template>
  <div>
    <!-- Active filter bar -->
    <div v-if="selectedSource || selectedCategory" class="filter-status">
      <span class="filter-label">筛选中:</span>
      <span v-if="selectedSource" class="filter-tag source-tag">
        {{ selectedSource }}
      </span>
      <span v-if="selectedCategory" class="filter-tag category-tag">
        {{ selectedCategory }}
      </span>
      <button class="clear-btn" @click="$emit('clearFilters')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
        清除筛选
      </button>
    </div>

    <!-- Empty state -->
    <div v-if="!loading && articles.length === 0" class="empty-state">
      <svg
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="empty-icon"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
      <p class="empty-text">暂无新闻</p>
      <p class="empty-hint">请稍后再来，或尝试切换筛选条件</p>
    </div>

    <!-- Masonry grid -->
    <div v-else class="masonry">
      <ArticleCard
        v-for="article in articles"
        :key="article.id"
        :article="article"
        @filter-source="(s) => $emit('filterSource', s)"
        @filter-category="(c) => $emit('filterCategory', c)"
      />

      <!-- Loading skeletons -->
      <template v-if="loading">
        <div v-for="n in 6" :key="'skeleton-' + n" class="masonry-item">
          <div class="skeleton-card">
            <div class="skeleton-line skeleton-badge"></div>
            <div class="skeleton-line skeleton-title"></div>
            <div class="skeleton-line skeleton-title-short"></div>
            <div class="skeleton-line skeleton-text"></div>
            <div class="skeleton-line skeleton-text"></div>
            <div class="skeleton-line skeleton-text-short"></div>
          </div>
        </div>
      </template>
    </div>

    <!-- Load more -->
    <div v-if="hasMore && !loading && articles.length > 0" class="load-more-wrap">
      <button class="load-more-btn" @click="$emit('loadMore')">加载更多</button>
    </div>
  </div>
</template>

<style scoped>
/* Filter status bar */
.filter-status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
  padding: 0.625rem 1rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
  font-size: 0.8125rem;
  transition: background-color 0.3s ease, border-color 0.3s ease;
}

.filter-label {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.filter-tag {
  display: inline-block;
  padding: 0.125rem 0.625rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 500;
}

.source-tag {
  background: var(--accent);
  color: white;
}

.category-tag {
  background: var(--accent-teal);
  color: white;
}

.clear-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  margin-left: auto;
  padding: 0.25rem 0.625rem;
  border-radius: 9999px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.75rem;
  font-family: var(--font-body);
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.clear-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 1rem;
  color: var(--text-secondary);
  transition: color 0.3s ease;
}

.empty-icon {
  opacity: 0.4;
  margin-bottom: 1rem;
}

.empty-text {
  font-size: 1.125rem;
  font-weight: 500;
}

.empty-hint {
  font-size: 0.8125rem;
  margin-top: 0.5rem;
  opacity: 0.7;
}

/* Skeleton */
.skeleton-card {
  background: var(--bg-card);
  border-radius: 12px;
  padding: 1.25rem;
  border: 1px solid var(--border);
  transition: background-color 0.3s ease, border-color 0.3s ease;
}

.skeleton-line {
  background: var(--border);
  border-radius: 4px;
  animation: pulse 1.5s ease-in-out infinite;
  transition: background-color 0.3s ease;
}

.skeleton-badge {
  width: 4rem;
  height: 1.25rem;
  border-radius: 9999px;
}

.skeleton-title {
  width: 100%;
  height: 1.5rem;
  margin-top: 0.75rem;
}

.skeleton-title-short {
  width: 75%;
  height: 1.5rem;
  margin-top: 0.375rem;
}

.skeleton-text {
  width: 100%;
  height: 1rem;
  margin-top: 0.75rem;
}

.skeleton-text-short {
  width: 66%;
  height: 1rem;
  margin-top: 0.375rem;
}

/* Load more */
.load-more-wrap {
  display: flex;
  justify-content: center;
  margin-top: 2rem;
}

.load-more-btn {
  padding: 0.625rem 2rem;
  border-radius: 9999px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 0.875rem;
  font-family: var(--font-body);
  cursor: pointer;
  transition: all 0.2s ease;
}

.load-more-btn:hover {
  background: var(--accent);
  border-color: var(--accent);
  color: white;
}
</style>
