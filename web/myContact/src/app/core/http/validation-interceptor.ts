import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { FieldProblem, ValidationFailure } from './validation-failure';

export const validationInterceptor: HttpInterceptorFn = (request, next) => {
  return next(request).pipe(
    catchError((error) => {
      const problems = readValidationProblems(error);
      if (problems === null) {
        return throwError(() => error);
      }
      return throwError(() => new ValidationFailure(problems));
    }),
  );
};

function readValidationProblems(error: unknown): FieldProblem[] | null {
  if (!(error instanceof HttpErrorResponse) || error.status !== 400) {
    return null;
  }

  const errorsByField = error.error?.errors;
  if (errorsByField === undefined || errorsByField === null) {
    return null;
  }

  const problems: FieldProblem[] = [];
  for (const field of Object.keys(errorsByField)) {
    const messages: string[] = errorsByField[field];
    for (const message of messages) {
      problems.push({ field: toCamelCase(field), message: message });
    }
  }

  if (problems.length === 0) {
    return null;
  }
  return problems;
}

function toCamelCase(field: string): string {
  return field.charAt(0).toLowerCase() + field.slice(1);
}
