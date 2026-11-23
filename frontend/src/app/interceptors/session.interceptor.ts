import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { User } from '../services/user';

export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const userService = inject(User);
  const router = inject(Router);
  const sessionRequest =
    request.url.endsWith('/api/login') ||
    request.url.endsWith('/api/logout') ||
    request.url.endsWith('/api/check');

  return next(request).pipe(
    catchError((error) => {
      if (error.status === 401 && !sessionRequest) {
        userService.clearSession();
        void router.navigate(['/login']);
      }

      return throwError(() => error);
    }),
  );
};
