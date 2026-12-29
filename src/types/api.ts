export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
  timestamp: string;
}

export interface PaginationMeta {
  pageIndex: number;
  pageSize: number;
  totalPages: number;
  totalRecords: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: PaginationMeta;
}
