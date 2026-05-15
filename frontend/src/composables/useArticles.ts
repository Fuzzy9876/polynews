import { ref, onMounted, watch } from 'vue';
import type {
  Article,
  ArticlesResponse,
  CategoriesResponse,
  SourcesResponse,
} from '@shared/types';

const articles = ref<Article[]>([]);
const sources = ref<string[]>([]);
const categories = ref<string[]>([]);
const loading = ref(false);
const hasMore = ref(true);
const selectedSource = ref('');
const selectedCategory = ref('');
const currentPage = ref(1);

async function fetchArticles(page: number, append = false) {
  loading.value = true;
  try {
    const params = new URLSearchParams({ page: String(page) });
    if (selectedSource.value) params.set('source', selectedSource.value);
    if (selectedCategory.value) params.set('category', selectedCategory.value);

    const res = await fetch(`/api/articles?${params}`);
    const json: ArticlesResponse = await res.json();

    if (json.success) {
      if (append) {
        articles.value.push(...json.data);
      } else {
        articles.value = json.data;
      }
      hasMore.value = json.hasMore;
      currentPage.value = page;
    }
  } finally {
    loading.value = false;
  }
}

async function fetchFilters() {
  const [srcRes, catRes] = await Promise.all([
    fetch('/api/sources').then((r) => r.json() as Promise<SourcesResponse>),
    fetch('/api/categories').then(
      (r) => r.json() as Promise<CategoriesResponse>,
    ),
  ]);
  if (srcRes.success) sources.value = srcRes.data;
  if (catRes.success) categories.value = catRes.data;
}

export function useArticles() {
  onMounted(() => {
    fetchFilters();
    fetchArticles(1);
  });

  watch([selectedSource, selectedCategory], () => {
    hasMore.value = true;
    fetchArticles(1);
  });

  function setSource(source: string) {
    selectedSource.value = source;
  }

  function setCategory(category: string) {
    selectedCategory.value = category;
  }

  function loadMore() {
    if (!loading.value && hasMore.value) {
      fetchArticles(currentPage.value + 1, true);
    }
  }

  function clearFilters() {
    selectedSource.value = '';
    selectedCategory.value = '';
  }

  return {
    articles,
    sources,
    categories,
    loading,
    hasMore,
    selectedSource,
    selectedCategory,
    setSource,
    setCategory,
    loadMore,
    clearFilters,
  };
}
