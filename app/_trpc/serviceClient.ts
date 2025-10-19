import { appRouter } from "@/server";
import { validateSession } from "@/lib/lucia";

export async function getServerClient() {
  const { user, session } = await validateSession();

  return appRouter.createCaller({
    user,
    session,
    organizationId: user?.organizationId
  });
}
