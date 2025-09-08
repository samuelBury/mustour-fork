import { validateSession } from "./index";
import { SessionUser } from "@/types/auth";

export interface ServerSession {
  user: SessionUser | null;
}

export const getServerSession = async (): Promise<ServerSession | null> => {
  const { user, session } = await validateSession();
  
  if (!session || !user) {
    return null;
  }

  return {
    user: user as SessionUser
  };
};