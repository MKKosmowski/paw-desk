import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { CategoryManagementComponent } from './category-management';
import { Category } from '../../services/category';

describe('CategoryManagementComponent', () => {
  let component: CategoryManagementComponent;
  let fixture: ComponentFixture<CategoryManagementComponent>;
  let categoryServiceMock: {
    getCategories: ReturnType<typeof vi.fn>;
    getAvailableCategories: ReturnType<typeof vi.fn>;
    addCategory: ReturnType<typeof vi.fn>;
    updateCategory: ReturnType<typeof vi.fn>;
    deleteCategory: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    categoryServiceMock = {
      getCategories: vi.fn((query, onSuccess) => onSuccess({
        categories: [],
        pagination: {page: query.page, limit: query.limit, total: 0, totalPages: 0},
      })),
      getAvailableCategories: vi.fn((onSuccess: (categories: never[]) => void) => onSuccess([])),
      addCategory: vi.fn(),
      updateCategory: vi.fn(),
      deleteCategory: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [CategoryManagementComponent],
      providers: [{provide: Category, useValue: categoryServiceMock}],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the category management view', () => {
    expect(fixture.nativeElement.textContent).toContain('Kategorie');
    expect(categoryServiceMock.getCategories).toHaveBeenCalled();
  });

  it('renders the category form in a modal', () => {
    component.openCreate();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.modal-backdrop-custom')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.category-editor')).toBeNull();
  });

  it('validates an empty category name without calling the service', () => {
    component.openCreate();
    component.submit();

    expect(categoryServiceMock.addCategory).not.toHaveBeenCalled();
    expect(component.formError()).toBe('Nazwa kategorii jest wymagana.');
  });

  it('reloads categories with search and sorting', () => {
    component.search = 'sprzęt';
    component.sort = 'createdAt';
    component.order = 'desc';
    component.resetAndFetch();

    expect(categoryServiceMock.getCategories).toHaveBeenLastCalledWith(
      {
        page: 1,
        limit: 10,
        sort: 'createdAt',
        order: 'desc',
        search: 'sprzęt',
      },
      expect.any(Function),
      expect.any(Function),
    );
  });
});
