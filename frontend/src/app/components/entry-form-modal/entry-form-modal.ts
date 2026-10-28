import { Component, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Entry,
  EntryCategory,
  EntryFormData,
  EntryStatus,
  FormErrorField,
  FormErrors,
} from '../../../models/entry';

@Component({
  selector: 'app-entry-form-modal',
  imports: [FormsModule],
  templateUrl: './entry-form-modal.html',
})
export class EntryFormModalComponent implements OnInit {
  entry = input<Entry | null>(null);
  errors = input<FormErrors>({});
  save = output<EntryFormData>();
  cancel = output<void>();
  clearError = output<FormErrorField>();

  title = '';
  description = '';
  category: EntryCategory | '' = '';
  status: EntryStatus = 'open';

  ngOnInit() {
    const entry = this.entry();
    if (entry) {
      this.title = entry.title;
      this.description = entry.description;
      this.category = entry.category;
      this.status = entry.status === 'closed' ? 'closed' : 'open';
    }
  }

  submit() {
    this.save.emit({
      title: this.title,
      description: this.description,
      category: this.category,
      status: this.status,
    });
  }
}
