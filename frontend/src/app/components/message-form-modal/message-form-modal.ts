import { Component, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EntryMessage } from '../../../models/entry';

@Component({
  selector: 'app-message-form-modal',
  imports: [FormsModule],
  templateUrl: './message-form-modal.html',
})
export class MessageFormModalComponent implements OnInit {
  message = input<EntryMessage | null>(null);
  error = input<string | undefined>('');
  canCloseEntry = input(false);
  save = output<{ content: string; closeEntry: boolean }>();
  cancel = output<void>();
  clearError = output<void>();

  content = '';
  closeEntry = false;

  ngOnInit() {
    this.content = this.message()?.content ?? '';
  }
}
