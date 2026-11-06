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
      getUsers: vi.fn((onSuccess: (users: never[]) => void) => onSuccess([])),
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
});
