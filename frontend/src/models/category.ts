export interface Category {
  _id: string;
  name: string;
  normalizedName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoriesResponse {
  categories: Category[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type CategorySort = 'name' | 'createdAt';
export type CategorySortOrder = 'asc' | 'desc';

export interface CategoryQuery {
  page: number;
  limit: number;
  sort: CategorySort;
  order: CategorySortOrder;
  search?: string;
}

export interface CategoryResponse {
  category: Category;
  message?: string;
}

export interface CategoryMutationResponse {
  message: string;
  category?: Category;
}
