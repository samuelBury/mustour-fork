import { NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import {
  reservationConfigSchema,
  type ReservationConfig,
} from "@/types/reservationSettings";

/**
 * GET : Récupérer la configuration des réservations
 */
export async function GET() {
  try {
    const { user } = await validateSession();

    // Récupérer les paramètres existants pour l'organisation
    const settings = await db.settings.findFirst({
      where: {
        key: "reservationConfig",
        organizationId: user.organizationId,
      },
      include: {
        reservationRoomCapacities: true,
        reservationSuiteCategories: true,
      },
    });

    const config: ReservationConfig = {
      roomCapacities: settings?.reservationRoomCapacities || [],
      suiteCategories: settings?.reservationSuiteCategories || [],
    };

    return NextResponse.json(config, { status: 200 });
  } catch (error) {
    console.error("Error fetching reservation config:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération de la configuration" },
      { status: 500 }
    );
  }
}

/**
 * POST : Sauvegarder la configuration des réservations
 */
export async function POST(req: Request) {
  try {
    const { user } = await validateSession();
    const body = await req.json();

    // Validation avec Zod
    const validatedData = reservationConfigSchema.parse(body);

    // Récupérer ou créer l'entrée settings
    let settings = await db.settings.findFirst({
      where: {
        key: "reservationConfig",
        organizationId: user.organizationId,
      },
    });

    if (!settings) {
      settings = await db.settings.create({
        data: {
          key: "reservationConfig",
          organizationId: user.organizationId,
        },
      });
    }

    // Utiliser une transaction pour garantir la cohérence des données
    await db.$transaction(async (tx) => {
      // 1. Supprimer les anciennes capacités de chambres
      await tx.settingValue_reservationRoomCapacity.deleteMany({
        where: { settingsId: settings!.id },
      });

      // 2. Créer les nouvelles capacités de chambres
      if (validatedData.roomCapacities.length > 0) {
        await tx.settingValue_reservationRoomCapacity.createMany({
          data: validatedData.roomCapacities.map((item) => ({
            capacity: item.capacity,
            enabled: item.enabled,
            settingsId: settings!.id,
          })),
        });
      }

      // 3. Supprimer les anciennes catégories de suites
      await tx.settingValue_reservationSuiteCategory.deleteMany({
        where: { settingsId: settings!.id },
      });

      // 4. Créer les nouvelles catégories de suites
      if (validatedData.suiteCategories.length > 0) {
        await tx.settingValue_reservationSuiteCategory.createMany({
          data: validatedData.suiteCategories.map((item) => ({
            label: item.label,
            enabled: item.enabled ?? true,
            settingsId: settings!.id,
          })),
        });
      }
    });

    return NextResponse.json(
      { success: true, message: "Configuration sauvegardée avec succès" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error saving reservation config:", error);

    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Données invalides", details: error },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Erreur lors de la sauvegarde de la configuration" },
      { status: 500 }
    );
  }
}
