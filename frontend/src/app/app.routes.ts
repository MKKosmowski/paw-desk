import {CanActivateFn, Router, Routes} from '@angular/router';
import { Login } from './pages/login/login';
import { Signup } from './pages/signup/signup';
import { Home } from './pages/home/home';
import { Dashboard } from './pages/dashboard/dashboard';
import {inject} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {catchError, map, of, throwError} from 'rxjs';

const loginRequire: CanActivateFn = () => {
  const http = inject(HttpClient);
  const router = inject(Router);

  return http.get("http://localhost:3000/api/me", {withCredentials: true}).pipe(
    map(() => true),
    catchError(error => error.status==401
      ? of(router.createUrlTree(['/login']))
      : throwError(() => error))
  )
}

export const routes: Routes = [
  {
    path: '',
    component: Home,
  },
  {
    path: 'login',
    component: Login,
  },
  {
    path: 'signup',
    component: Signup,
  },
  {
    path: 'dashboard',
    component: Dashboard,
    canActivate: [loginRequire],
  },
];
