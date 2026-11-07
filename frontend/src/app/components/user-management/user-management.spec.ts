import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { UserManagementComponent } from './user-management';
import { User } from '../../services/user';

describe('UserManagementComponent', () => {
  let component: UserManagementComponent;
  let fixture: ComponentFixture<UserManagementComponent>;
  let userServiceMock: {
    getUsers: ReturnType<typeof vi.fn>;
    addUser: ReturnType<typeof vi.fn>;
    updateUser: ReturnType<typeof vi.fn>;
    deleteUser: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    userServiceMock = {
      getUsers: vi.fn((query, onSuccess) => onSuccess({
        users: [],
        pagination: {page: query.page, limit: query.limit, total: 0, totalPages: 0},
      })),
      addUser: vi.fn(),
      updateUser: vi.fn(),
      deleteUser: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [UserManagementComponent],
      providers: [{provide: User, useValue: userServiceMock}],
    }).compileComponents();

    fixture = TestBed.createComponent(UserManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the user management view', () => {
    expect(fixture.nativeElement.textContent).toContain('Użytkownicy');
    expect(userServiceMock.getUsers).toHaveBeenCalled();
  });

  it('validates an empty user form without calling the service', () => {
    component.openCreate();
    component.submit();

    expect(userServiceMock.addUser).not.toHaveBeenCalled();
    expect(component.formError()).toBe('Imię, nazwisko, login i hasło są wymagane.');
  });

  it('reloads users with selected filters and sorting', () => {
    component.search = 'jan';
    component.selectedRole = 'admin';
    component.sort = 'firstname';
    component.order = 'desc';
    component.resetAndFetch();

    expect(userServiceMock.getUsers).toHaveBeenLastCalledWith(
      {
        page: 1,
        limit: 10,
        sort: 'firstname',
        order: 'desc',
        role: 'admin',
        search: 'jan',
      },
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('keeps user actions in a mobile-friendly row layout', () => {
    component.users.set([
      {id: '1', firstname: 'Jan', lastname: 'Kowalski', login: 'jan', role: 'user'},
    ]);
    fixture.detectChanges();
    const row = fixture.nativeElement.querySelector('.user-row');

    expect(row).not.toBeNull();
    expect(row.querySelector('.user-row__actions')).not.toBeNull();
  });
});
