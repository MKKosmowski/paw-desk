import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ActivityLogQuery, ActivityLogsResponse } from '../../models/activity-log';

const API_URL = `http://${window.location.hostname}:3000`;

@Injectable({
  providedIn: 'root',
})
export class ActivityLog {
  private readonly httpClient = inject(HttpClient);

  getLogs(
    query: ActivityLogQuery,
    onSuccess: (response: ActivityLogsResponse) => void,
    onError: (message: string) => void,
  ): void {
    let params = new HttpParams().set('page', query.page).set('limit', query.limit);
    if (query.targetType) {
      params = params.set('targetType', query.targetType);
    }

    this.httpClient
      .get<ActivityLogsResponse>(`${API_URL}/api/admin/logs`, { params, withCredentials: true })
      .subscribe({
        next: (response) => onSuccess(response),
        error: (error: HttpErrorResponse) => onError(this.getErrorMessage(error)),
      });
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'Brak połączenia z serwerem';
      case 401:
        return 'Musisz być zalogowany';
      case 403:
        return 'Brak uprawnień';
      case 429:
        return 'Zbyt wiele zapytań. Spróbuj ponownie później.';
      default:
        return error.error?.message ?? 'Wystąpił błąd';
    }
  }
}
