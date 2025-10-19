import { initTRPC, TRPCError } from "@trpc/server";
import { Context } from "./context";

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;

// Middleware pour vérifier l'authentification
const isAuth = t.middleware(({ ctx, next }) => {
  if (!ctx.user || !ctx.session) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  return next({
    ctx: {
      user: ctx.user,
      session: ctx.session,
      organizationId: ctx.organizationId!
    }
  });
});

// Procédure protégée (nécessite authentification)
export const protectedProcedure = t.procedure.use(isAuth);
