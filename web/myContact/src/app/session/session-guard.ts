import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Session } from './session';

export const sessionGuard: CanActivateFn = async () => {
  const session = inject(Session);
  const router = inject(Router);

  const isInMemory = session.username() !== null;
  if (isInMemory) {
    return true;
  }

  const isRestored = await session.restore();
  if (isRestored) {
    return true;
  }

  return router.createUrlTree(['/login']);
};
