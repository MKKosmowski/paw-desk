import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  CategoriesResponse,
  Category as CategoryData,
  CategoryMutationResponse,
  CategoryQuery,
} from '../../models/category';

const API_URL = `http://${window.location.hostname}:3000`;

@Injectable({
  providedIn: 'root',
})
export class Category {
  private readonly httpClient = inject(HttpClient);

  getCategories(
    query: CategoryQuery,
    onSuccess: (response: CategoriesResponse) => void,
    onError: (message: string) => void,
  ): void {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit)
      .set('sort', query.sort)
      .set('order', query.order);
    if (query.search) {
      params = params.set('search', query.search);
    }

    this.httpClient
      .get<CategoriesResponse>(`${API_URL}/api/admin/categories`, { params, withCredentials: true })
      .subscribe({
        next: (response) => onSuccess(response),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  getAvailableCategories(
    onSuccess: (categories: CategoryData[]) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .get<CategoriesResponse>(`${API_URL}/api/categories`, { withCredentials: true })
      .subscribe({
        next: (response) => onSuccess(response.categories),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  addCategory(
    name: string,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .post<CategoryMutationResponse>(
        `${API_URL}/api/admin/categories`,
        { name },
        { withCredentials: true },
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  updateCategory(
    id: string,
    name: string,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .put<CategoryMutationResponse>(
        `${API_URL}/api/admin/categories/${id}`,
        { name },
        { withCredentials: true },
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  deleteCategory(
    id: string,
    onSuccess: (message: string) => void,
    onError: (message: string) => void,
  ): void {
    this.httpClient
      .delete<CategoryMutationResponse>(
        `${API_URL}/api/admin/categories/${id}`,
        { withCredentials: true },
      )
      .subscribe({
        next: (response) => onSuccess(response.message),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'Brak połączenia z serwerem';
      case 401:
        return 'Musisz być zalogowany';
      case 403:
        return 'Brak uprawnień';
      case 404:
        return 'Nie znaleziono';
      case 409:
        return 'Kategoria o tej nazwie już istnieje';
      case 429:
        return 'Zbyt wiele zapytań. Spróbuj ponownie później.';
      default:
        return error.error?.message ?? 'Wystąpił błąd';
    }
  }
}
