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
      getCategories: vi.fn((onSuccess: (categories: never[]) => void) => onSuccess([])),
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

  it('validates an empty category name without calling the service', () => {
    component.openCreate();
    component.submit();

    expect(categoryServiceMock.addCategory).not.toHaveBeenCalled();
    expect(component.formError()).toBe('Nazwa kategorii jest wymagana.');
  });
});
