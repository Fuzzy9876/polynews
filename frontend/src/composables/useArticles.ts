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
const refreshing = ref(false);
const hasMore = ref(true);
const error = ref<string | null>(null);
const filterError = ref<string | null>(null);
const selectedSource = ref('');
const selectedCategory = ref('');
const currentPage = ref(1);
const listVersion = ref(0);

async function fetchPageData(page: number): Promise<ArticlesResponse | null> {
  const params = new URLSearchParams({ page: String(page) });
  if (selectedSource.value) params.set('source', selectedSource.value);
  if (selectedCategory.value) params.set('category', selectedCategory.value);

  const res = await fetch(`/api/articles?${params}`);
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  const json: ArticlesResponse = await res.json();
  return json.success ? json : null;
}

async function fetchArticles(page: number, append = false) {
  loading.value = true;
  error.value = null;
  try {
    const json = await fetchPageData(page);
    if (json) {
      if (append) {
        articles.value.push(...json.data);
      } else {
        articles.value = json.data;
        listVersion.value++;
      }
      hasMore.value = json.hasMore;
      currentPage.value = page;
    }
  } catch (e) {
    error.value = '加载文章失败，请稍后重试';
    console.error('fetchArticles failed:', e);
  } finally {
    loading.value = false;
  }
}

async function fetchFilters() {
  try {
    const [srcRes, catRes] = await Promise.all([
      fetch('/api/sources').then((r) => {
        if (!r.ok) throw new Error(`Sources API returned ${r.status}`);
        return r.json() as Promise<SourcesResponse>;
      }),
      fetch('/api/categories').then((r) => {
        if (!r.ok) throw new Error(`Categories API returned ${r.status}`);
        return r.json() as Promise<CategoriesResponse>;
      }),
    ]);
    if (srcRes.success) sources.value = srcRes.data;
    if (catRes.success) categories.value = catRes.data;
    filterError.value = null;
  } catch (e) {
    filterError.value = '筛选条件加载失败';
    console.error('fetchFilters failed:', e);
  }
}

async function refresh() {
  if (refreshing.value) return;
  refreshing.value = true;
  error.value = null;
  try {
    const existingIds = new Set(articles.value.map((a) => a.id));
    const json = await fetchPageData(1);
    if (json) {
      const newArticles = json.data.filter((a) => !existingIds.has(a.id));
      if (newArticles.length > 0) {
        articles.value = [...newArticles, ...articles.value];
      }
      hasMore.value = json.hasMore;
    }
  } catch (e) {
    error.value = '刷新失败，请稍后重试';
    console.error('refresh failed:', e);
  } finally {
    refreshing.value = false;
  }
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

  function clearCategory() {
    selectedCategory.value = '';
  }

  return {
    articles,
    sources,
    categories,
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
  };
}
