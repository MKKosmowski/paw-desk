import { CanActivateFn, Router, Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Signup } from './pages/signup/signup';
import { Home } from './pages/home/home';
import { Dashboard } from './pages/dashboard/dashboard';
import { PrivacyPolicy } from './pages/privacy-policy/privacy-policy';
import { inject } from '@angular/core';
import { User } from './services/user';

const loginRequire: CanActivateFn = () => {
  const router = inject(Router);
  const userService = inject(User);

  return userService
    .checkSession()
    .then((signedIn) => (signedIn ? true : router.createUrlTree(['/login'])));
};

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
    path: 'polityka-prywatnosci',
    component: PrivacyPolicy,
  },
  {
    path: 'dashboard',
    component: Dashboard,
    canActivate: [loginRequire],
  },
];
