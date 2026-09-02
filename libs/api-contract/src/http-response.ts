export interface ApiMeta {
  requestId?: string;
}

export interface ApiResponse<T> {
  data: T;
  meta?: ApiMeta;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: {
    number: number;
    limit: number;
    total: number;
    hasNext: boolean;
  };
  meta?: ApiMeta;
}
