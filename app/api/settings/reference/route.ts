import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { user } = await validateSession();

    if (!user?.organizationId) {
      return NextResponse.json(
        { error: "Vous devez être connecté à une organisation" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { prefix, fetishNumber, startNumber, currentYear } = body;

    const settings = await db.settings.upsert({
      where: {
        organizationId_key: {
          organizationId: user.organizationId,
          key: "reference",
        },
      },
      create: {
        organizationId: user.organizationId,
        key: "reference",
        reference: {
          create: {
            prefix,
            fetishNumber,
            startNumber,
            currentYear,
          },
        },
      },
      update: {
        reference: {
          upsert: {
            create: {
              prefix,
              fetishNumber,
              startNumber,
              currentYear,
            },
            update: {
              prefix,
              fetishNumber,
              startNumber,
              currentYear,
            },
          },
        },
      },
    });

    return NextResponse.json({
      message: "Configuration enregistrée avec succès",
    });
  } catch (error) {
    logger({
      message: "Erreur lors de l'enregistrement de la configuration",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Une erreur est survenue lors de l'enregistrement" },
      { status: 500 }
    );
  }
}
