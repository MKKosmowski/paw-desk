import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { ActivityLogComponent } from './activity-log';
import { ActivityLog } from '../../services/activity-log';
import { ToastService } from '../../services/toast';

describe('ActivityLogComponent', () => {
  let component: ActivityLogComponent;
  let fixture: ComponentFixture<ActivityLogComponent>;
  let activityLogServiceMock: { getLogs: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    activityLogServiceMock = {
      getLogs: vi.fn((query, onSuccess) =>
        onSuccess({
          logs: [
            {
              _id: 'log-id',
              userId: 'user-id',
              userLogin: 'ada',
              targetType: 'entry',
              action: 'delete',
              targetId: 'entry-id',
              details: 'Zepsuty projektor',
              createdAt: '2026-11-06T09:30:00.000Z',
            },
          ],
          pagination: { page: query.page, limit: query.limit, total: 1, totalPages: 1 },
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [ActivityLogComponent],
      providers: [{ provide: ActivityLog, useValue: activityLogServiceMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(ActivityLogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads and shows logs', () => {
    const text = fixture.nativeElement.textContent;

    expect(activityLogServiceMock.getLogs).toHaveBeenCalled();
    expect(text).toContain('Logi aktywności');
    expect(text).toContain('Wpis · Usunięcie');
    expect(text).toContain('Zepsuty projektor');
    expect(text).toContain('ada');
  });

  it('reloads logs with the target type filter from the first page', () => {
    component.targetType = 'user';
    component.resetAndFetch();

    expect(activityLogServiceMock.getLogs).toHaveBeenLastCalledWith(
      { page: 1, limit: 20, targetType: 'user' },
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('reloads logs with the date range from the first page', () => {
    component.dateFrom = '2026-11-01';
    component.dateTo = '2026-11-30';
    component.resetAndFetch();

    expect(activityLogServiceMock.getLogs).toHaveBeenLastCalledWith(
      { page: 1, limit: 20, dateFrom: '2026-11-01', dateTo: '2026-11-30' },
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('shows an error toast when loading fails', () => {
    activityLogServiceMock.getLogs.mockImplementation((query, onSuccess, onError) =>
      onError('Brak uprawnień'),
    );

    component.fetchLogs();

    expect(TestBed.inject(ToastService).toasts()[0]).toMatchObject({
      type: 'error',
      text: 'Brak uprawnień',
    });
  });
});
