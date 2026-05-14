import { AuthenticatedUser } from '../../common/interfaces/auth.interface';

declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-interface
    interface User extends AuthenticatedUser {}

    interface Request {
      correlationId?: string;
    }
  }
}

export {};
