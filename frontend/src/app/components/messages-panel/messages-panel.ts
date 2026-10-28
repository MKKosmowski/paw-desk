import { Component, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Entry, EntryMessage } from '../../../models/entry';
import { User } from '../../services/user';

@Component({
  selector: 'app-messages-panel',
  imports: [DatePipe],
  templateUrl: './messages-panel.html',
})
export class MessagesPanelComponent {
  userService = inject(User);

  entry = input.required<Entry>();
  messages = input<EntryMessage[]>([]);
  add = output<void>();
  edit = output<EntryMessage>();
  remove = output<EntryMessage>();

  canManageMessage(message: EntryMessage): boolean {
    return (
      this.userService.currentUser()?.role === 'admin' ||
      message.userId === this.userService.currentUser()?.id
    );
  }
}
