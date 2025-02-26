import { NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      firstName,
      lastName,
      address,
      postalCode,
      city,
      country,
      excludeId,
    } = body;

    const existingClient = await db.client.findFirst({
      where: {
        firstName,
        lastName,
        address,
        postalCode,
        city,
        country,
        ...(excludeId && {
          NOT: {
            id: excludeId,
          },
        }),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        address: true,
        postalCode: true,
        city: true,
        country: true,
        phone: true,
        email: true,
        civility: true,
        photo: true,
      },
    });

    return NextResponse.json({ client: existingClient });
  } catch (error) {
    logger({
      message: "Error checking client",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Erreur lors de la vérification du client" },
      { status: 500 }
    );
  }
}
