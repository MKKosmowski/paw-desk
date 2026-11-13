import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ActivityLog } from './activity-log';

describe('ActivityLog', () => {
  let service: ActivityLog;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ActivityLog);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('gets logs with page, limit and target type', () => {
    let total = 0;

    service.getLogs(
      { page: 2, limit: 20, targetType: 'entry' },
      (response) => {
        total = response.pagination.total;
      },
      () => {},
    );

    const request = httpTesting.expectOne(
      'http://localhost:3000/api/admin/logs?page=2&limit=20&targetType=entry',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush({ logs: [], pagination: { page: 2, limit: 20, total: 5, totalPages: 1 } });

    expect(total).toBe(5);
  });

  it('sends the date range as start and end of the day', () => {
    service.getLogs(
      { page: 1, limit: 20, dateFrom: '2026-11-01', dateTo: '2026-11-30' },
      () => {},
      () => {},
    );

    const from = new Date('2026-11-01T00:00:00').toISOString();
    const to = new Date('2026-11-30T23:59:59.999').toISOString();
    const request = httpTesting.expectOne(
      (req) =>
        req.url === 'http://localhost:3000/api/admin/logs' &&
        req.params.get('dateFrom') === from &&
        req.params.get('dateTo') === to,
    );
    request.flush({ logs: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } });
  });

  it('does not send target type when it is not set', () => {
    service.getLogs(
      { page: 1, limit: 20 },
      () => {},
      () => {},
    );

    const request = httpTesting.expectOne('http://localhost:3000/api/admin/logs?page=1&limit=20');
    request.flush({ logs: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } });
  });

  it('reports an error message', () => {
    let message = '';

    service.getLogs(
      { page: 1, limit: 20 },
      () => {},
      (errorMessage) => {
        message = errorMessage;
      },
    );

    httpTesting
      .expectOne('http://localhost:3000/api/admin/logs?page=1&limit=20')
      .flush(
        { message: 'Brak uprawnień administratora' },
        { status: 403, statusText: 'Forbidden' },
      );

    expect(message).toBe('Brak uprawnień');
  });
});
