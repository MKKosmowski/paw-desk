import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { User } from '../services/user';
import { sessionInterceptor } from './session.interceptor';

describe('sessionInterceptor', () => {
  it('clears the user and redirects after a 401 response', () => {
    TestBed.configureTestingModule({
      providers: [
        User,
        provideRouter([]),
        provideHttpClient(withInterceptors([sessionInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    const httpTesting = TestBed.inject(HttpTestingController);
    const user = TestBed.inject(User);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');
    let error: HttpErrorResponse | undefined;

    user.login({login: 'jan', password: 'secret'}, () => {}, () => {});
    httpTesting.expectOne('http://localhost:3000/api/login').flush({
      message: 'Zalogowano poprawnie',
      user: {id: '1', login: 'jan', firstname: 'Jan', lastname: 'Kowalski', role: 'user'},
    });

    TestBed.inject(User);
    TestBed.inject(Router);
    user.getUsers({page: 1, limit: 10, sort: 'login', order: 'asc'}, () => {}, (message) => {
      error = new HttpErrorResponse({status: 401, error: {message}});
    });
    httpTesting.expectOne('http://localhost:3000/api/admin/users?page=1&limit=10&sort=login&order=asc')
      .flush({message: 'Sesja wygasła'}, {status: 401, statusText: 'Unauthorized'});

    expect(error).toBeDefined();
    expect(user.loggedIn()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
