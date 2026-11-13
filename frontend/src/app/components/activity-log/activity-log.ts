import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  ActivityLog as ActivityLogData,
  ActivityLogQuery,
  ActivityLogTargetType,
} from '../../../models/activity-log';
import { ActivityLog } from '../../services/activity-log';
import { ToastService } from '../../services/toast';

const TARGET_LABELS: Record<ActivityLogTargetType, string> = {
  user: 'Konto',
  entry: 'Wpis',
  category: 'Kategoria',
};

const ACTION_LABELS: Record<string, string> = {
  create: 'Dodanie',
  update: 'Edycja',
  delete: 'Usunięcie',
  register: 'Rejestracja',
  close: 'Zamknięcie',
  password_request: 'Prośba o hasło',
  password_approve: 'Akceptacja hasła',
  password_reject: 'Odrzucenie hasła',
};

@Component({
  selector: 'app-activity-log',
  imports: [CommonModule, FormsModule],
  templateUrl: './activity-log.html',
  styleUrl: './activity-log.css',
})
export class ActivityLogComponent implements OnInit {
  private readonly activityLogService = inject(ActivityLog);
  private readonly toastService = inject(ToastService);

  readonly back = output<void>();
  readonly logs = signal<ActivityLogData[]>([]);
  readonly pagination = signal({ page: 1, limit: 20, total: 0, totalPages: 0 });

  targetType: ActivityLogTargetType | '' = '';
  dateFrom = '';
  dateTo = '';

  ngOnInit() {
    this.fetchLogs();
  }

  fetchLogs() {
    const query: ActivityLogQuery = {
      page: this.pagination().page,
      limit: this.pagination().limit,
      ...(this.targetType ? { targetType: this.targetType } : {}),
      ...(this.dateFrom ? { dateFrom: this.dateFrom } : {}),
      ...(this.dateTo ? { dateTo: this.dateTo } : {}),
    };
    this.activityLogService.getLogs(
      query,
      (response) => {
        this.logs.set(response.logs);
        this.pagination.set(response.pagination);
      },
      (message) => this.toastService.error(message || 'Błąd pobierania logów'),
    );
  }

  resetAndFetch() {
    this.pagination.update((pagination) => ({ ...pagination, page: 1 }));
    this.fetchLogs();
  }

  goToPage(page: number) {
    if (page < 1 || page > this.pagination().totalPages) {
      return;
    }
    this.pagination.update((pagination) => ({ ...pagination, page }));
    this.fetchLogs();
  }

  targetLabel(targetType: ActivityLogTargetType): string {
    return TARGET_LABELS[targetType] ?? targetType;
  }

  actionLabel(action: string): string {
    return ACTION_LABELS[action] ?? action;
  }
}
