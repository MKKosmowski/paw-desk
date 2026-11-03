import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { Login } from './login';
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
          },
        },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not send an invalid empty form', () => {
    const login = TestBed.inject(User).login as ReturnType<typeof vi.fn>;

    component.signIn({valid: false, value: {}} as never);

    expect(login).not.toHaveBeenCalled();
    expect(component.loginMessage()).toMatch(/uzupełnij/i);
  });
});
