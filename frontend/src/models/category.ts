export interface Category {
  _id: string;
  name: string;
  normalizedName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoriesResponse {
  categories: Category[];
}

export interface CategoryResponse {
  category: Category;
  message?: string;
}

export interface CategoryMutationResponse {
  message: string;
  category?: Category;
}
