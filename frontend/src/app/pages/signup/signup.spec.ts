import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';

import { Signup } from './signup';
import { ToastService } from '../../services/toast';
import { User } from '../../services/user';

describe('Signup', () => {
  let component: Signup;
  let fixture: ComponentFixture<Signup>;
  let registrationSuccess: ((message: string) => void) | undefined;

  beforeEach(async () => {
    registrationSuccess = undefined;

    await TestBed.configureTestingModule({
      imports: [Signup],
      providers: [
        provideRouter([]),
        {
          provide: User,
          useValue: {
            register: vi.fn(
              (
                _data: unknown,
                onSuccess: (message: string) => void,
                _onError: (message: string) => void,
              ) => {
                registrationSuccess = onSuccess;
              },
            ),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Signup);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('redirects to login after successful registration', () => {
    const navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate');

    component.register({ valid: true, value: {} } as never);

    expect(registrationSuccess).toBeDefined();
    registrationSuccess!('Rejestracja zakończona sukcesem');

    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('shows a password length message when the password is too short', () => {
    const register = TestBed.inject(User).register as ReturnType<typeof vi.fn>;

    component.register({ valid: false, value: { password: 'abcde' } } as never);

    expect(register).not.toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts()[0]).toMatchObject({
      type: 'error',
      text: 'Hasło musi mieć co najmniej 6 znaków.',
    });
  });

  it('does not send an invalid empty form', () => {
    const register = TestBed.inject(User).register as ReturnType<typeof vi.fn>;

    component.register({ valid: false, value: {} } as never);

    expect(register).not.toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts()[0].text).toMatch(/uzupełnij/i);
  });
});
