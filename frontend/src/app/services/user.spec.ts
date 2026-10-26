import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { User } from './user';

describe('User', () => {
  let service: User;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(User);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('logs in and stores the authenticated user', () => {
    const user = {
      id: '1',
      login: 'jan',
      firstname: 'Jan',
      lastname: 'Kowalski',
    };
    let loggedIn = false;

    service.login({ login: 'jan', password: 'secret' }, () => {
      loggedIn = true;
    }, () => {});

    const request = httpTesting.expectOne('http://localhost:3000/api/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);

    request.flush({ message: 'Zalogowano poprawnie', user });

    expect(loggedIn).toBe(true);
    expect(service.currentUser()).toEqual(user);
    expect(service.loggedIn()).toBe(true);
  });

  it('registers a user through the service', () => {
    let registered = false;

    service.register(
      {
        firstname: 'Jan',
        lastname: 'Kowalski',
        login: 'jan',
        password: 'secret',
      },
      () => {
        registered = true;
      },
      () => {},
    );

    const request = httpTesting.expectOne('http://localhost:3000/api/registration');
    expect(request.request.method).toBe('POST');
    request.flush({ message: 'Pomyślnie dodano użytkownika' });

    expect(registered).toBe(true);
  });

  it('clears the stored user after a successful logout', () => {
    service.login({ login: 'jan', password: 'secret' }, () => {}, () => {});
    httpTesting.expectOne('http://localhost:3000/api/login').flush({
      message: 'Zalogowano poprawnie',
      user: {
        id: '1',
        login: 'jan',
        firstname: 'Jan',
        lastname: 'Kowalski',
      },
    });

    let loggedOut = false;
    service.logout(() => {
      loggedOut = true;
    }, () => {});

    const request = httpTesting.expectOne('http://localhost:3000/api/logout');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ message: 'Wylogowano poprawnie' });

    expect(loggedOut).toBe(true);
    expect(service.currentUser()).toBeNull();
    expect(service.loggedIn()).toBe(false);
  });

  it('restores the user from the current session', async () => {
    const session = service.checkSession();
    const request = httpTesting.expectOne('http://localhost:3000/check');

    request.flush({
      signedIn: true,
      user: {
        id: '1',
        login: 'jan',
        firstname: 'Jan',
        lastname: 'Kowalski',
      },
    });

    expect(await session).toBe(true);
    expect(service.loggedIn()).toBe(true);
  });
});
