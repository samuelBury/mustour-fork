import { router } from "./trpc";
import { contactRouter } from "./routes/contact";
import { entityRouter, companyRouter, clientRouter } from "./routes/entity";

export const appRouter = router({
  contact: contactRouter,
  entity: entityRouter,
  company: companyRouter,
  client: clientRouter,
});

export type AppRouter = typeof appRouter;
