// Shared search types — used by both the frontend and the backend.

export interface SearchResult {
  /** 1-based page number in the manual. */
  page: number;
  /** Relevance score from the ranker (higher = more relevant). */
  score: number;
  /** Short excerpt around the first match, for the result list. */
  snippet: string;
  /** Full page text, so the result can be expanded without another request. */
  text: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
}

export interface SearchRequest {
  input: string;
}

export interface SearchError {
  error: string;
}
