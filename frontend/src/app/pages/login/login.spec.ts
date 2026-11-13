import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { Login } from './login';
import { ToastService } from '../../services/toast';
import { User } from '../../services/user';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        {
          provide: User,
          useValue: {
            login: vi.fn(),
            requestPasswordReset: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not send an invalid empty form', () => {
    const login = TestBed.inject(User).login as ReturnType<typeof vi.fn>;

    component.signIn({ valid: false, value: {} } as never);

    expect(login).not.toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts()[0]).toMatchObject({
      type: 'error',
      text: 'Uzupełnij wymagane pola.',
    });
  });

  it('does not send an invalid password reset request', () => {
    const requestPasswordReset = TestBed.inject(User).requestPasswordReset as ReturnType<
      typeof vi.fn
    >;

    component.sendResetRequest({ login: ' ', password: 'secret1' });
    expect(component.resetError()).toBe('Login musi być podany.');

    component.sendResetRequest({ login: 'jan', password: 'abc' });
    expect(component.resetError()).toBe('Hasło musi mieć co najmniej 6 znaków.');
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it('sends a password reset request and shows the confirmation', () => {
    const requestPasswordReset = TestBed.inject(User).requestPasswordReset as ReturnType<
      typeof vi.fn
    >;
    requestPasswordReset.mockImplementation((data: unknown, onSuccess: (message: string) => void) =>
      onSuccess('Prośba wysłana'),
    );

    component.openReset();
    component.sendResetRequest({ login: ' jan ', password: 'secret1' });

    expect(requestPasswordReset).toHaveBeenCalledWith(
      { login: 'jan', password: 'secret1' },
      expect.any(Function),
      expect.any(Function),
    );
    expect(component.isResetOpen()).toBe(false);
    expect(TestBed.inject(ToastService).toasts()[0]).toMatchObject({
      type: 'success',
      text: 'Prośba wysłana',
    });
  });
});
