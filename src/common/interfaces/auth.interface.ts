export interface JwtPayload {
  userId: string;
  email: string;
}

export interface AuthenticatedUser extends JwtPayload {}
