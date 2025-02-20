export enum Role {
  ADMIN = "ADMIN",
  USER = "USER",
  MANAGER = "MANAGER",
}

export interface SessionUser {
  id: string;
  email: string;
  role: Role;
  name?: string;
  organizationId: string;
}

export interface Session {
  user: SessionUser | null;
}
