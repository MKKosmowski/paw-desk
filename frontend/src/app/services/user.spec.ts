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

    service.login(
      { login: 'jan', password: 'secret' },
      () => {
        loggedIn = true;
      },
      () => {},
    );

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
    service.login(
      { login: 'jan', password: 'secret' },
      () => {},
      () => {},
    );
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
    service.logout(
      () => {
        loggedOut = true;
      },
      () => {},
    );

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

  it('gets users for the administrator', () => {
    let users: { id: string; login: string }[] = [];

    service.getUsers(
      { page: 2, limit: 5, sort: 'firstname', order: 'asc', role: 'admin' },
      (response) => {
        users = response.users;
      },
      () => {},
    );

    const request = httpTesting.expectOne(
      'http://localhost:3000/api/admin/users?page=2&limit=5&sort=firstname&order=asc&role=admin',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush({
      users: [
        { id: 'user-id', login: 'jan', firstname: 'Jan', lastname: 'Kowalski', role: 'user' },
      ],
    });

    expect(users).toEqual([
      {
        id: 'user-id',
        login: 'jan',
        firstname: 'Jan',
        lastname: 'Kowalski',
        role: 'user',
      },
    ]);
  });

  it('creates, updates and deletes an administrator user', () => {
    let createMessage = '';
    let updateMessage = '';
    let deleteMessage = '';

    service.addUser(
      { firstname: 'Ada', lastname: 'Admin', login: 'ada', password: 'secret123', role: 'admin' },
      (message) => {
        createMessage = message;
      },
      () => {},
    );
    const createRequest = httpTesting.expectOne('http://localhost:3000/api/admin/users');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.withCredentials).toBe(true);
    createRequest.flush({ message: 'Użytkownik dodany poprawnie' });

    service.updateUser(
      'user-id',
      { firstname: 'Ada', lastname: 'Nowa', login: 'ada', password: '', role: 'admin' },
      (message) => {
        updateMessage = message;
      },
      () => {},
    );
    const updateRequest = httpTesting.expectOne('http://localhost:3000/api/admin/users/user-id');
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual({
      firstname: 'Ada',
      lastname: 'Nowa',
      login: 'ada',
      password: '',
      role: 'admin',
    });
    updateRequest.flush({ message: 'Użytkownik zaktualizowany poprawnie' });

    service.deleteUser(
      'user-id',
      (message) => {
        deleteMessage = message;
      },
      () => {},
    );
    const deleteRequest = httpTesting.expectOne('http://localhost:3000/api/admin/users/user-id');
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush({ message: 'Użytkownik usunięty poprawnie' });

    expect(createMessage).toBe('Użytkownik dodany poprawnie');
    expect(updateMessage).toBe('Użytkownik zaktualizowany poprawnie');
    expect(deleteMessage).toBe('Użytkownik usunięty poprawnie');
  });

  it('sends a password reset request', () => {
    let message = '';

    service.requestPasswordReset(
      { login: 'jan', password: 'secret1' },
      (response) => {
        message = response;
      },
      () => {},
    );

    const request = httpTesting.expectOne('http://localhost:3000/api/password-reset');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ login: 'jan', password: 'secret1' });
    request.flush({ message: 'Prośba wysłana' });

    expect(message).toBe('Prośba wysłana');
  });

  it('approves and rejects a password request as administrator', () => {
    let approveMessage = '';
    let rejectMessage = '';

    service.approvePasswordRequest(
      'user-id',
      (message) => {
        approveMessage = message;
      },
      () => {},
    );
    const approveRequest = httpTesting.expectOne(
      'http://localhost:3000/api/admin/users/user-id/password-request/approve',
    );
    expect(approveRequest.request.method).toBe('POST');
    expect(approveRequest.request.withCredentials).toBe(true);
    approveRequest.flush({ message: 'Hasło zaakceptowane' });

    service.rejectPasswordRequest(
      'user-id',
      (message) => {
        rejectMessage = message;
      },
      () => {},
    );
    const rejectRequest = httpTesting.expectOne(
      'http://localhost:3000/api/admin/users/user-id/password-request/reject',
    );
    expect(rejectRequest.request.method).toBe('POST');
    expect(rejectRequest.request.withCredentials).toBe(true);
    rejectRequest.flush({ message: 'Prośba o zmianę hasła odrzucona' });

    expect(approveMessage).toBe('Hasło zaakceptowane');
    expect(rejectMessage).toBe('Prośba o zmianę hasła odrzucona');
  });

  it('asks only for users with a password request', () => {
    service.getUsers(
      { page: 1, limit: 1, sort: 'login', order: 'asc', passwordRequest: true },
      () => {},
      () => {},
    );

    const request = httpTesting.expectOne(
      'http://localhost:3000/api/admin/users?page=1&limit=1&sort=login&order=asc&passwordRequest=true',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ users: [], pagination: { page: 1, limit: 1, total: 0, totalPages: 0 } });
  });
});
