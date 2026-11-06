import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Category } from './category';

describe('Category', () => {
  let service: Category;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Category);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('gets categories for the administrator', () => {
    let categories: { _id: string; name: string }[] = [];

    service.getCategories({page: 2, limit: 5, sort: 'createdAt', order: 'desc', search: 'tech'}, (response) => {
      categories = response.categories;
    }, () => {});

    const request = httpTesting.expectOne(
      'http://localhost:3000/api/admin/categories?page=2&limit=5&sort=createdAt&order=desc&search=tech',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush({categories: [{_id: 'category-id', name: 'Techniczna'}]});

    expect(categories).toEqual([{_id: 'category-id', name: 'Techniczna'}]);
  });

  it('gets categories available for entry forms', () => {
    let categories: { _id: string; name: string; normalizedName?: string }[] = [];

    service.getAvailableCategories((responseCategories) => {
      categories = responseCategories;
    }, () => {});

    const request = httpTesting.expectOne('http://localhost:3000/api/categories');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush({
      categories: [{_id: 'category-id', name: 'Sprzęt', normalizedName: 'sprzęt'}],
    });

    expect(categories).toEqual([{
      _id: 'category-id',
      name: 'Sprzęt',
      normalizedName: 'sprzęt',
    }]);
  });

  it('creates a category', () => {
    let message = '';

    service.addCategory('Nowa', (responseMessage) => {
      message = responseMessage;
    }, () => {});

    const request = httpTesting.expectOne('http://localhost:3000/api/admin/categories');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({name: 'Nowa'});
    expect(request.request.withCredentials).toBe(true);

    request.flush({message: 'Kategoria dodana poprawnie'});

    expect(message).toBe('Kategoria dodana poprawnie');
  });

  it('updates and deletes a category', () => {
    let updateMessage = '';
    let deleteMessage = '';

    service.updateCategory('category-id', 'Zmieniona', (message) => {
      updateMessage = message;
    }, () => {});

    const updateRequest = httpTesting.expectOne(
      'http://localhost:3000/api/admin/categories/category-id',
    );
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual({name: 'Zmieniona'});
    updateRequest.flush({message: 'Kategoria zaktualizowana poprawnie'});

    service.deleteCategory('category-id', (message) => {
      deleteMessage = message;
    }, () => {});

    const deleteRequest = httpTesting.expectOne(
      'http://localhost:3000/api/admin/categories/category-id',
    );
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush({message: 'Kategoria usunięta poprawnie'});

    expect(updateMessage).toBe('Kategoria zaktualizowana poprawnie');
    expect(deleteMessage).toBe('Kategoria usunięta poprawnie');
  });
});
