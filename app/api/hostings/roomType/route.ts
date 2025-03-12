import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { logger } from "@/utils/logger";
import { RoomTypeService } from "./service";
import { formDataToRoomTypeInput } from "./util";
import { PhotoProps } from "@/types/hosting";

// Constantes pour les codes d'erreur
const ERRORS = {
  UNAUTHORIZED: { code: "UNAUTHORIZED", message: "Non autorisé" },
  HOSTING_NOT_FOUND: {
    code: "HOSTING_NOT_FOUND",
    message: "Hébergement non trouvé",
  },
  ROOM_TYPE_NOT_FOUND: {
    code: "ROOM_TYPE_NOT_FOUND",
    message: "Type de chambre non trouvé",
  },
  SERVER_ERROR: { code: "SERVER_ERROR", message: "Erreur serveur" },
  INVALID_REQUEST: { code: "INVALID_REQUEST", message: "Requête invalide" },
};

// Créer ou mettre à jour un type de chambre
export async function POST(request: NextRequest) {
  try {
    // Valider la session
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: ERRORS.UNAUTHORIZED }, { status: 401 });
    }

    // Extraire l'ID de l'hébergement
    const hostingId = request.nextUrl.searchParams.get("hostingId");
    if (!hostingId) {
      return NextResponse.json(
        {
          error: ERRORS.INVALID_REQUEST,
          message: "L'ID de l'hébergement est requis",
        },
        { status: 400 }
      );
    }

    // Vérifier que l'hébergement existe et appartient à l'organisation de l'utilisateur
    const hosting = await db.hosting.findFirst({
      where: {
        id: hostingId,
        organizationId: user.organizationId,
      },
    });

    if (!hosting) {
      return NextResponse.json(
        { error: ERRORS.HOSTING_NOT_FOUND },
        { status: 404 }
      );
    }

    // Convertir les données du formulaire
    const roomTypeInput = await formDataToRoomTypeInput(
      request,
      hostingId,
      user.id
    );

    // Créer ou mettre à jour le type de chambre
    const roomTypeService = new RoomTypeService(db);
    const result = await roomTypeService.saveRoomType(roomTypeInput);

    // Retourner le résultat
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    logger({
      message: "Error creating/updating room type",
      context: error,
    }).error();

    return NextResponse.json(
      {
        error: ERRORS.SERVER_ERROR,
        message:
          error instanceof Error ? error.message : "Une erreur est survenue",
      },
      { status: 500 }
    );
  }
}

// Récupérer un type de chambre
export async function GET(request: NextRequest) {
  try {
    // Valider la session
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: ERRORS.UNAUTHORIZED }, { status: 401 });
    }

    // Extraire l'ID du type de chambre
    const roomTypeId = request.nextUrl.searchParams.get("id");

    if (roomTypeId) {
      // Récupérer un type de chambre spécifique
      const roomType = await db.roomType.findFirst({
        where: {
          id: roomTypeId,
          hosting: {
            organizationId: user.organizationId,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        include: {
          regularBeds: true,
          extraBeds: true,
          photos: true,
          equipmentOptions: true,
          options: true,
          supplyEquipment: true,
        },
      });

      const roomTypeWithDbId = {
        ...roomType,
        photos: roomType?.photos.map((photo: PhotoProps) => ({
          ...photo,
          dbId: photo.id,
        })),
      };
      if (!roomType) {
        return NextResponse.json(
          { error: ERRORS.ROOM_TYPE_NOT_FOUND },
          { status: 404 }
        );
      }

      return NextResponse.json(roomTypeWithDbId);
    } else {
      // Extraire l'ID de l'hébergement
      const hostingId = request.nextUrl.searchParams.get("hostingId");
      if (!hostingId) {
        return NextResponse.json(
          {
            error: ERRORS.INVALID_REQUEST,
            message: "L'ID de l'hébergement est requis",
          },
          { status: 400 }
        );
      }

      // Vérifier que l'hébergement existe et appartient à l'organisation de l'utilisateur
      const hosting = await db.hosting.findFirst({
        where: {
          id: hostingId,
          organizationId: user.organizationId,
        },
      });

      if (!hosting) {
        return NextResponse.json(
          { error: ERRORS.HOSTING_NOT_FOUND },
          { status: 404 }
        );
      }

      // Récupérer tous les types de chambre pour cet hébergement
      const roomTypes = await db.roomType.findMany({
        where: {
          hostingId,
        },
        include: {
          regularBeds: true,
          extraBeds: true,
          photos: true,
          equipmentOptions: true,
          options: true,
          supplyEquipment: true,
        },
      });

      const roomTypesWithDbId = roomTypes.map((roomType) => ({
        ...roomType,
        photos: roomType.photos.map((photo: PhotoProps) => ({
          ...photo,
          dbId: photo.id,
        })),
        equipementOptionValues: roomType?.equipmentOptions.map((option) => ({
          name: option.name,
          value: option.value,
        })),
      }));

      return NextResponse.json(roomTypesWithDbId);
    }
  } catch (error) {
    logger({
      message: "Error fetching room type(s)",
      context: error,
    }).error();

    return NextResponse.json(
      {
        error: ERRORS.SERVER_ERROR,
        message:
          error instanceof Error ? error.message : "Une erreur est survenue",
      },
      { status: 500 }
    );
  }
}

// Supprimer un type de chambre
export async function DELETE(request: NextRequest) {
  try {
    // Valider la session
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: ERRORS.UNAUTHORIZED }, { status: 401 });
    }

    // Extraire l'ID du type de chambre
    const roomTypeId = request.nextUrl.searchParams.get("id");
    if (!roomTypeId) {
      return NextResponse.json(
        {
          error: ERRORS.INVALID_REQUEST,
          message: "L'ID du type de chambre est requis",
        },
        { status: 400 }
      );
    }

    // Vérifier que le type de chambre existe et appartient à l'organisation de l'utilisateur
    const roomType = await db.roomType.findFirst({
      where: {
        id: roomTypeId,
        hosting: {
          organizationId: user.organizationId,
        },
      },
    });

    if (!roomType) {
      return NextResponse.json(
        { error: ERRORS.ROOM_TYPE_NOT_FOUND },
        { status: 404 }
      );
    }

    // Supprimer le type de chambre
    const roomTypeService = new RoomTypeService(db);
    await roomTypeService.deleteRoomType(roomTypeId);

    // Retourner le résultat
    return NextResponse.json({ success: true });
  } catch (error) {
    logger({
      message: "Error deleting room type",
      context: error,
    }).error();

    return NextResponse.json(
      {
        error: ERRORS.SERVER_ERROR,
        message:
          error instanceof Error ? error.message : "Une erreur est survenue",
      },
      { status: 500 }
    );
  }
}

// Mettre à jour un type de chambre
export async function PUT(request: NextRequest) {
  try {
    // Valider la session
    const { user } = await validateSession();
    if (!user) {
      return NextResponse.json({ error: ERRORS.UNAUTHORIZED }, { status: 401 });
    }

    // Extraire l'ID du type de chambre
    const roomTypeId = request.nextUrl.searchParams.get("id");
    if (!roomTypeId) {
      return NextResponse.json(
        {
          error: ERRORS.INVALID_REQUEST,
          message: "L'ID du type de chambre est requis",
        },
        { status: 400 }
      );
    }

    // Vérifier que le type de chambre existe et appartient à l'organisation de l'utilisateur
    const roomType = await db.roomType.findFirst({
      where: {
        id: roomTypeId,
        hosting: {
          organizationId: user.organizationId,
        },
      },
      include: {
        hosting: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!roomType) {
      return NextResponse.json(
        { error: ERRORS.ROOM_TYPE_NOT_FOUND },
        { status: 404 }
      );
    }

    // Convertir les données du formulaire
    const roomTypeInput = await formDataToRoomTypeInput(
      request,
      roomType.hosting.id,
      user.id
    );

    // S'assurer que l'ID du type de chambre est défini dans les données du formulaire
    roomTypeInput.formData.id = roomTypeId;

    // Mettre à jour le type de chambre
    const roomTypeService = new RoomTypeService(db);
    const result = await roomTypeService.saveRoomType(roomTypeInput);

    // Retourner le résultat
    return NextResponse.json(result);
  } catch (error) {
    logger({
      message: "Error updating room type",
      context: error,
    }).error();

    return NextResponse.json(
      {
        error: ERRORS.SERVER_ERROR,
        message:
          error instanceof Error ? error.message : "Une erreur est survenue",
      },
      { status: 500 }
    );
  }
}
