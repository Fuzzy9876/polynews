export interface Article {
    categories: string[];
    id: string;
    publishedAt: number;
    source: string;
    summary: string;
    title: string;
    url: string;
}

export interface ArticlesResponse {
    data: Article[];
    error?: string;
    hasMore: boolean;
    success: boolean;
}

export interface SourcesResponse {
    data: string[];
    error?: string;
    success: boolean;
}

export interface CategoriesResponse {
    data: string[];
    error?: string;
    success: boolean;
}
