<script setup lang="ts">
import { computed } from 'vue';
import type { Article } from '@shared/types';
import { useTheme } from '../composables/useTheme';

const props = defineProps<{
  article: Article;
}>();

const emit = defineEmits<{
  filterSource: [source: string];
  filterCategory: [category: string];
}>();

const { isDark } = useTheme();

// Source badge colors
const SOURCE_COLORS: Record<string, string> = {
  '新浪财经': '#C41E3A',
  '东方财富': '#E63946',
  '富途牛牛': '#1B7F79',
  '同花顺财经': '#2D6A4F',
  '财联社': '#3D5A80',
};

const DEFAULT_SOURCE_COLOR = '#6B7280';

// Category badge palette
const CATEGORY_PALETTE = [
  { bg: '#FEF3C7', text: '#92400E' },
  { bg: '#DBEAFE', text: '#1E40AF' },
  { bg: '#D1FAE5', text: '#065F46' },
  { bg: '#FCE7F3', text: '#9D174D' },
  { bg: '#E0E7FF', text: '#3730A3' },
  { bg: '#FED7AA', text: '#9A3412' },
  { bg: '#CCFBF1', text: '#115E59' },
  { bg: '#E5E7EB', text: '#374151' },
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

const sourceStyle = computed(() => {
  const bg = SOURCE_COLORS[props.article.source] ?? DEFAULT_SOURCE_COLOR;
  return { background: bg, color: '#ffffff' };
});

function categoryStyle(cat: string) {
  const color = CATEGORY_PALETTE[hashString(cat) % CATEGORY_PALETTE.length];
  if (isDark.value) {
    return {
      background: color.text + '22',
      color: color.bg,
    };
  }
  return {
    background: color.bg,
    color: color.text,
  };
}

const relativeTime = computed(() => {
  const now = Date.now();
  const published = props.article.publishedAt * 1000;
  const diffMs = now - published;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin}分钟前`;
  if (diffHour < 24) return `${diffHour}小时前`;
  if (diffDay < 2) return '昨天';
  if (diffDay < 7) return `${diffDay}天前`;

  const d = new Date(published);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
});

function openArticle() {
  window.open(props.article.url, '_blank', 'noopener,noreferrer');
}
</script>

<template>
  <article class="masonry-item card-wrapper" @click="openArticle">
    <div class="card-inner">
      <span
        class="source-badge"
        :style="sourceStyle"
        @click.stop="emit('filterSource', article.source)"
      >
        {{ article.source }}
      </span>

      <h2 class="card-title">{{ article.title }}</h2>

      <p v-if="article.summary" class="card-summary">{{ article.summary }}</p>

      <div v-if="article.categories.length > 0" class="card-categories">
        <span
          v-for="cat in article.categories"
          :key="cat"
          class="category-badge"
          :style="categoryStyle(cat)"
          @click.stop="emit('filterCategory', cat)"
        >
          {{ cat }}
        </span>
      </div>

      <time class="card-time">{{ relativeTime }}</time>
    </div>
  </article>
</template>

<style scoped>
.card-wrapper {
  cursor: pointer;
}

.card-inner {
  background: var(--bg-card);
  border-radius: 12px;
  padding: 1.25rem;
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  transition: all 0.3s ease;
}

.card-wrapper:hover .card-inner {
  transform: translateY(-4px);
  box-shadow: var(--shadow-hover);
  border-color: var(--accent);
}

.source-badge {
  display: inline-block;
  padding: 0.125rem 0.625rem;
  border-radius: 9999px;
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.source-badge:hover {
  opacity: 0.8;
}

.card-title {
  font-family: var(--font-headline);
  font-size: 1.0625rem;
  font-weight: 700;
  line-height: 1.5;
  margin-top: 0.75rem;
  color: var(--text-primary);
  transition: color 0.3s ease;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-summary {
  font-size: 0.8125rem;
  color: var(--text-secondary);
  line-height: 1.65;
  margin-top: 0.5rem;
  transition: color 0.3s ease;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-categories {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 0.75rem;
}

.category-badge {
  display: inline-block;
  padding: 0.1rem 0.5rem;
  border-radius: 9999px;
  font-size: 0.6875rem;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.category-badge:hover {
  opacity: 0.7;
}

.card-time {
  display: block;
  margin-top: 0.75rem;
  font-size: 0.6875rem;
  color: var(--text-secondary);
  transition: color 0.3s ease;
}
</style>
