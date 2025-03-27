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
  features?: string[];
}

export interface Session {
  user: SessionUser | null;
}
