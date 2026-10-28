import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';

import { Dashboard } from './dashboard';
import { User } from '../../services/user';
import { Entry } from '../../services/entry';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  const currentUser = signal({
    id: '1',
    firstname: 'Ada',
    lastname: 'Admin',
    login: 'admin',
    role: 'admin' as const,
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        { provide: User, useValue: { currentUser } },
        {
          provide: Entry,
          useValue: {
            getEntries: (onSuccess: (entries: never[]) => void) => onSuccess([]),
          },
        },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the administrator account label for an admin', () => {
    expect(fixture.nativeElement.textContent).toContain('Konto administratorskie');
  });

  it('allows an admin to manage another user’s entry', () => {
    expect(component.canManageEntry({
      _id: 'entry-id',
      userId: 'another-user',
      title: 'Wpis',
      description: 'Opis',
      category: 'other',
      status: 'open',
      createdAt: '',
    })).toBe(true);
  });
});
