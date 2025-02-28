// withErrorHandling.ts
import { NextResponse } from "next/server";
import { handlePrismaError } from "@/lib/handlers/prismaErrorHandler";

export function withErrorHandling(
  handler: (
    request: Request,
    { params }: { params?: Promise<{ id?: string }> }
  ) => Promise<NextResponse>
) {
  return async (
    request: Request,
    { params }: { params?: Promise<{ id?: string }> }
  ): Promise<NextResponse> => {
    try {
      return await handler(request, { params });
    } catch (error) {
      const errorHandler = handlePrismaError(error);
      console.log("error handler", JSON.stringify(error));

      if (errorHandler) {
        // Ici on passe l'erreur dans un objet
        return NextResponse.json(
          { error: errorHandler.error },
          {
            status: errorHandler.status,
          }
        );
      }
    }
  };
}
