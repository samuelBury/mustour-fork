import { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { validateSession } from "@/lib/lucia";

export async function createContext(opts: FetchCreateContextFnOptions) {
  const { user, session } = await validateSession();

  return {
    user,
    session,
    organizationId: user?.organizationId
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;