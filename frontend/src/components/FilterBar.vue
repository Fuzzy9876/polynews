<script setup lang="ts">
defineProps<{
  sources: string[];
  categories: string[];
  selectedSource: string;
  selectedCategory: string;
}>();

defineEmits<{
  selectSource: [source: string];
  selectCategory: [category: string];
}>();
</script>

<template>
  <div class="filter-bar">
    <!-- Sources -->
    <div class="filter-row">
      <span class="filter-label">来源</span>
      <div class="filter-chips scrollbar-hide">
        <button
          class="chip"
          :class="{ active: selectedSource === '' }"
          @click="$emit('selectSource', '')"
        >
          全部
        </button>
        <button
          v-for="source in sources"
          :key="source"
          class="chip"
          :class="{ active: selectedSource === source }"
          @click="$emit('selectSource', source)"
        >
          {{ source }}
        </button>
      </div>
    </div>

    <!-- Categories -->
    <div class="filter-row">
      <span class="filter-label">分类</span>
      <div class="filter-chips scrollbar-hide">
        <button
          class="chip"
          :class="{ active: selectedCategory === '' }"
          @click="$emit('selectCategory', '')"
        >
          全部
        </button>
        <button
          v-for="cat in categories"
          :key="cat"
          class="chip"
          :class="{ active: selectedCategory === cat }"
          @click="$emit('selectCategory', cat)"
        >
          {{ cat }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.filter-bar {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 2rem;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.filter-label {
  flex-shrink: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-secondary);
  min-width: 2rem;
  transition: color 0.3s ease;
}

.filter-chips {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  padding-bottom: 0.25rem;
}

.chip {
  flex-shrink: 0;
  padding: 0.3rem 0.875rem;
  border-radius: 9999px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 0.8125rem;
  font-family: var(--font-body);
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.chip:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.chip.active {
  background: var(--accent);
  border-color: var(--accent);
  color: white;
}

.chip.active:hover {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
  color: white;
}
</style>
