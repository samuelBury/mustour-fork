// withErrorHandling.ts
import { NextResponse } from "next/server";
import { handlePrismaError } from "@/lib/handlers/prismaErrorHandler";
import { isEmpty } from "@/utils/checker";

export function withErrorHandling(
  handler: (
    request: Request,
    { params }: { params?: Promise<{ [key: string]: string }> }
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

      // ✅ Logging plus sûr
      // console.error("Error caught by withErrorHandling:", {
      //   message: error instanceof Error ? error.message : "Unknown error",
      //   name: error instanceof Error ? error.name : "UnknownError",
      //   stack: error instanceof Error ? error.stack : undefined,
      // });

      // for debug
      console.log(
        "prisma error handler",
        JSON.stringify(errorHandler, null, 2)
      );

      if (!isEmpty(errorHandler)) {
        // Ici on passe l'erreur dans un objet
        return NextResponse.json(
          { error: errorHandler.error },
          {
            status: errorHandler.status,
          }
        );
      } else {
        // On récupère le message d'erreur original
        const errorMessage =
          error instanceof Error ? error.message : "Erreur interne du serveur";
        return NextResponse.json({ error: errorMessage }, { status: 400 });
      }
    }
  };
}
