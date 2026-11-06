import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Category as CategoryData } from '../../../models/category';
import { Category } from '../../services/category';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-category-management',
  imports: [CommonModule, FormsModule, ConfirmDialogComponent],
  templateUrl: './category-management.html',
  styleUrl: './category-management.css',
})
export class CategoryManagementComponent implements OnInit {
  private readonly categoryService = inject(Category);

  readonly back = output<void>();
  readonly categories = signal<CategoryData[]>([]);
  readonly info = signal('');
  readonly infoIsError = signal(false);
  readonly formError = signal('');
  readonly isEditorOpen = signal(false);
  readonly editingCategory = signal<CategoryData | null>(null);
  readonly pendingDelete = signal<CategoryData | null>(null);

  categoryName = '';

  ngOnInit() {
    this.fetchCategories();
  }

  fetchCategories() {
    this.categoryService.getCategories(
      (categories) => this.categories.set(categories),
      (message) => this.showError(message || 'Błąd pobierania kategorii'),
    );
  }

  openCreate() {
    this.editingCategory.set(null);
    this.categoryName = '';
    this.formError.set('');
    this.isEditorOpen.set(true);
  }

  openEdit(category: CategoryData) {
    this.editingCategory.set(category);
    this.categoryName = category.name;
    this.formError.set('');
    this.isEditorOpen.set(true);
  }

  closeEditor() {
    this.isEditorOpen.set(false);
    this.editingCategory.set(null);
    this.categoryName = '';
    this.formError.set('');
  }

  submit() {
    const name = this.categoryName.trim();
    if (!name) {
      this.formError.set('Nazwa kategorii jest wymagana.');
      return;
    }

    if (name.length > 100) {
      this.formError.set('Nazwa kategorii może mieć maksymalnie 100 znaków.');
      return;
    }

    const category = this.editingCategory();
    if (category) {
      this.categoryService.updateCategory(
        category._id,
        name,
        (message) => this.handleMutationSuccess(message),
        (message) => this.showError(message || 'Błąd aktualizacji kategorii'),
      );
      return;
    }

    this.categoryService.addCategory(
      name,
      (message) => this.handleMutationSuccess(message),
      (message) => this.showError(message || 'Błąd dodawania kategorii'),
    );
  }

  requestDelete(category: CategoryData) {
    this.pendingDelete.set(category);
  }

  confirmDelete() {
    const category = this.pendingDelete();
    if (!category) {
      return;
    }

    this.categoryService.deleteCategory(
      category._id,
      (message) => {
        this.pendingDelete.set(null);
        this.showInfo(message);
        this.fetchCategories();
      },
      (message) => this.showError(message || 'Błąd usuwania kategorii'),
    );
  }

  cancelDelete() {
    this.pendingDelete.set(null);
  }

  private handleMutationSuccess(message: string) {
    this.closeEditor();
    this.showInfo(message);
    this.fetchCategories();
  }

  private showInfo(message: string) {
    this.info.set(message);
    this.infoIsError.set(false);
  }

  private showError(message: string) {
    this.info.set(message);
    this.infoIsError.set(true);
  }
}
