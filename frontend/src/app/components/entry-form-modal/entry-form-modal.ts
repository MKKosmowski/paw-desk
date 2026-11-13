import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Entry,
  EntryCategory,
  EntryFormData,
  EntryStatus,
  FormErrorField,
  FormErrors,
} from '../../../models/entry';
import { Category as CategoryData } from '../../../models/category';
import { Category } from '../../services/category';
import { Entry as EntryService } from '../../services/entry';

const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB, tak jak na backendzie

@Component({
  selector: 'app-entry-form-modal',
  imports: [FormsModule],
  templateUrl: './entry-form-modal.html',
})
export class EntryFormModalComponent implements OnInit {
  private readonly categoryService = inject(Category);
  private readonly entryService = inject(EntryService);

  entry = input<Entry | null>(null);
  errors = input<FormErrors>({});
  save = output<EntryFormData>();
  cancel = output<void>();
  clearError = output<FormErrorField>();

  title = '';
  description = '';
  category: EntryCategory | '' = '';
  status: EntryStatus = 'open';
  categories = signal<CategoryData[]>([]);
  categoryLoadError = signal('');
  // Pliku nie wiążemy przez ngModel – zapisujemy go przy zdarzeniu change.
  imageFile: File | null = null;
  removeImage = false;
  imageError = signal('');

  ngOnInit() {
    this.categoryService.getAvailableCategories(
      (categories) => this.categories.set(categories),
      (message) => this.categoryLoadError.set(message || 'Nie udało się pobrać kategorii'),
    );

    const entry = this.entry();
    if (entry) {
      this.title = entry.title;
      this.description = entry.description;
      this.category = entry.category;
      this.status = entry.status;
    }
  }

  // Wstępne sprawdzenie dla wygody użytkownika; prawdziwą kontrolę robi backend.
  onFileSelected(event: Event) {
    const fileInput = event.target as HTMLInputElement;
    const file = fileInput.files?.[0] ?? null;
    this.imageFile = null;
    this.imageError.set('');

    if (!file) {
      return;
    }
    if (file.type !== 'image/png' && file.type !== 'image/jpeg') {
      this.imageError.set('Dozwolone są tylko obrazy PNG i JPEG');
      fileInput.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      this.imageError.set('Obraz może mieć maksymalnie 2 MB');
      fileInput.value = '';
      return;
    }

    this.imageFile = file;
  }

  imageUrl(): string {
    const entry = this.entry();
    return entry ? this.entryService.entryImageUrl(entry) : '';
  }

  submit() {
    this.save.emit({
      title: this.title,
      description: this.description,
      category: this.category,
      status: this.status,
      imageFile: this.imageFile,
      removeImage: this.removeImage,
    });
  }
}
