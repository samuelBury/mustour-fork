import { NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";

export async function GET() {
  try {
    const { user } = (await validateSession()) || { user: null };

    const settings = await db.settings.findFirst({
      where: {
        key: "variousInfosHosting",
        organizationId: user.organizationId,
      },
      include: {
        variousInfosHosting: true,
      },
    });

    return NextResponse.json({
      keys: settings?.variousInfosHosting || [],
    });
  } catch (error) {
    logger({
      message: "Error fetching keys",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Failed to fetch keys" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await validateSession();
    const { key } = await request.json();

    let settings = await db.settings.findFirst({
      where: {
        key: "variousInfosHosting",
        organizationId: user.organizationId,
      },
    });

    if (!settings) {
      settings = await db.settings.create({
        data: {
          key: "variousInfosHosting",
          organizationId: user.organizationId,
        },
      });
    }

    const existingKey = await db.settingValue_variousInfosHosting.findFirst({
      where: {
        key,
        settingsId: settings.id,
      },
    });

    if (existingKey) {
      return NextResponse.json(
        {
          error: "La clé existe déjà",
        },
        { status: 409 }
      );
    }

    const newKey = await db.settingValue_variousInfosHosting.create({
      data: {
        key,
        settingsId: settings.id,
      },
    });

    return NextResponse.json(newKey);
  } catch (error) {
    logger({
      message: "Error creating key",
      context: error,
    }).error();
    return NextResponse.json(
      { error: "Failed to create key" },
      { status: 500 }
    );
  }
}
