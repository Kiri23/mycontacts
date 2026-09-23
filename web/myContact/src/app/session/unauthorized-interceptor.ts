import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Session } from './session';

export const unauthorizedInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  const router = inject(Router);

  return next(request).pipe(
    catchError((error) => {
      const isUnauthorized = error instanceof HttpErrorResponse && error.status === 401;
      if (isUnauthorized) {
        session.forget();
        router.navigate(['/login']);
      }
      return throwError(() => error);
    }),
  );
};
