export interface AuthUser {
  id: string;
  email: string;
  role: string;
  plantId: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
