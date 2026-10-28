import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';

import { Signup } from './signup';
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
            register: (
              _data: unknown,
              onSuccess: (message: string) => void,
              _onError: (message: string) => void,
            ) => {
              registrationSuccess = onSuccess;
            },
          },
        },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(Signup);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('redirects to login after successful registration', () => {
    const navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate');

    component.register({ value: {} } as never);

    expect(registrationSuccess).toBeDefined();
    registrationSuccess!('Rejestracja zakończona sukcesem');

    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
