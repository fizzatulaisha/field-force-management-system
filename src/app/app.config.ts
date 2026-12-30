
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners
} from '@angular/core';

import { provideRouter } from '@angular/router';

import {
  HttpErrorResponse,
  HttpInterceptorFn,
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';

import { catchError, throwError } from 'rxjs';

import { routes } from './app.routes';

const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('token');

  const authReq = token
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      })
    : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // Login failures should be handled by the login component.
      // Only clear an existing session for other unauthorized requests.
      if (
        error.status === 401 &&
        !req.url.endsWith('/auth/login')
      ) {
        localStorage.removeItem('token');
        localStorage.removeItem('fieldflow_session');
        localStorage.removeItem('userId');
        localStorage.removeItem('role');
        window.location.reload();
      }

      return throwError(() => error);
    })
  );
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(
      withInterceptors([authInterceptor])
    )
  ]
};
