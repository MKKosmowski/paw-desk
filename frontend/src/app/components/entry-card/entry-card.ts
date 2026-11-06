import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Entry, EntryCategory, EntryStatus } from '../../../models/entry';

@Component({
  selector: 'app-entry-card',
  imports: [DatePipe],
  templateUrl: './entry-card.html',
})
export class EntryCardComponent {
  entry = input.required<Entry>();
  canManage = input(false);
  messagesOpen = input(false);
  addMessage = output<void>();
  toggleMessages = output<void>();
  edit = output<void>();
  close = output<void>();
  remove = output<void>();

  categoryLabel(category: EntryCategory): string {
    const labels: Record<string, string> = {
      kotlin: 'Kotlin',
      xaml: 'XAML',
      angular: 'Angular',
      express: 'Express',
      wpf: 'WPF',
      csharp: 'C#',
      theory: 'Teoria',
      technical: 'Problem techniczny',
      account: 'Konto',
      billing: 'Płatności',
      other: 'Inne',
    };

    return labels[category] ?? category;
  }

  statusLabel(status: EntryStatus): string {
    if (status === 'closed') {
      return 'Zamknięty';
    }

    return status === 'in_progress' ? 'W toku' : 'Otwarty';
  }
}
