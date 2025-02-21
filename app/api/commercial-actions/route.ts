import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { commercialActionSchema } from "@/types/client";
import { logger } from "@/utils/logger";

async function validateOrganizationAccess(userId: string, clientId: string) {
  const client = await db.client.findUnique({
    where: { id: clientId },
    select: { organizationId: true },
  });

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { organizationId: true },
  });

  return client?.organizationId === user?.organizationId;
}

export async function POST(request: Request) {
  const body = await request.json();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const validatedData = commercialActionSchema.parse(body);

    // Vérifier l'accès à l'organisation
    const hasAccess = await validateOrganizationAccess(
      user.id,
      validatedData.clientId
    );
    if (!hasAccess) {
      return NextResponse.json(
        { error: "Accès non autorisé à ce client" },
        { status: 403 }
      );
    }

    const { clientId, ...rest } = validatedData;

    const action = await db.commercialAction.create({
      data: {
        title: rest.title,
        firstName: rest.firstName,
        lastName: rest.lastName,
        phone: rest.phone,
        email: rest.email,
        observation: rest.observation,
        date: rest.date,
        user: {
          connect: {
            id: user.id,
          },
        },
        client: {
          connect: {
            id: clientId,
          },
        },
      },
    });

    return NextResponse.json(action);
  } catch (error) {
    logger({
      message: "Erreur lors de la création de l'action",
      context: error,
    });
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Erreur lors de la création de l'action" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = await request.json();
    const { id, ...data } = body;

    if (!id) {
      return NextResponse.json(
        { error: "ID de l'action requis" },
        { status: 400 }
      );
    }

    const validatedData = commercialActionSchema.parse(data);

    // Vérifier l'accès à l'organisation
    const hasAccess = await validateOrganizationAccess(
      user.id,
      validatedData.clientId
    );
    if (!hasAccess) {
      return NextResponse.json(
        { error: "Accès non autorisé à ce client" },
        { status: 403 }
      );
    }

    const action = await db.commercialAction.update({
      where: { id },
      data: validatedData,
    });

    return NextResponse.json(action);
  } catch (error) {
    logger({
      message: "Erreur lors de la modification de l'action",
      context: error,
    });

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Erreur lors de la modification de l'action" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get("clientId");

    if (!clientId) {
      return NextResponse.json({ error: "ID client requis" }, { status: 400 });
    }

    // Vérifier l'accès à l'organisation
    const hasAccess = await validateOrganizationAccess(user.id, clientId);
    if (!hasAccess) {
      return NextResponse.json(
        { error: "Accès non autorisé à ce client" },
        { status: 403 }
      );
    }

    const actions = await db.commercialAction.findMany({
      where: {
        clientId,
        userId: user.id,
      },
      orderBy: {
        date: "desc",
      },
    });

    return NextResponse.json(actions);
  } catch (error) {
    logger({
      message: "Erreur lors de la récupération des actions",
      context: error,
    });
    return NextResponse.json(
      { error: "Erreur lors de la récupération des actions" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = await request.json();
    const { id, clientId } = body;

    if (!id || !clientId) {
      return NextResponse.json(
        { error: "ID de l'action et ID du client requis" },
        { status: 400 }
      );
    }

    // Vérifier l'accès à l'organisation
    const hasAccess = await validateOrganizationAccess(user.id, clientId);
    if (!hasAccess) {
      return NextResponse.json(
        { error: "Accès non autorisé à ce client" },
        { status: 403 }
      );
    }

    await db.commercialAction.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    logger({
      message: "Erreur lors de la suppression de l'action",
      context: error,
    });
    return NextResponse.json(
      { error: "Erreur lors de la suppression de l'action" },
      { status: 500 }
    );
  }
}
