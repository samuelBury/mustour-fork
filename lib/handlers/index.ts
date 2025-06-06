import { NextResponse } from "next/server";
import { withErrorHandling } from "./withErrorHandling";
import { withCheckAuth } from "./withCheckAuth";
import { withCheckOrganization } from "./withCheckOrganization";

type HandlerFunction = (
  request: Request,
  { params }: { params?: Promise<{ [key: string]: string }> }
) => Promise<NextResponse>;

type AvailableHandlers = "errorHandling" | "checkAuth" | "checkOrganization";

const handlerMap = {
  errorHandling: withErrorHandling,
  checkAuth: withCheckAuth,
  checkOrganization: withCheckOrganization,
};

export function withHandlers(
  handlers: AvailableHandlers[],
  baseHandler: HandlerFunction
): HandlerFunction {
  return handlers.reduce((wrappedHandler, handlerName) => {
    const handler = handlerMap[handlerName];
    if (!handler) {
      throw new Error(`Handler "${handlerName}" not found`);
    }
    return handler(wrappedHandler);
  }, baseHandler);
}
