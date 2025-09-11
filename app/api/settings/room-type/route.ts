import { NextResponse } from "next/server";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { SettingType } from "@prisma/client";
import { GroupedSettings } from "@/types/hosting";

export async function GET() {
  try {
    const { user } = await validateSession();

    // Récupère les paramètres existants pour l'organisation de l'utilisateur
    const settings = await db.settings.findFirst({
      where: {
        key: "roomType",
        organizationId: user.organizationId,
      },
      include: {
        roomType: true,
      },
    });

    const groupedSettings = groupSettings(settings?.roomType || []);

    return NextResponse.json({ ...groupedSettings }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Erreur lors de la récupération des paramètres" },
      { status: 500 }
    );
  }
}

// 📌 POST : Ajouter ou mettre à jour des éléments pour un type donné
export async function POST(req: Request) {
  try {
    const { user } = await validateSession();
    const { type, items } = await req.json();

    // Vérification du type valide
    if (!Object.values(SettingType).includes(type)) {
      return NextResponse.json(
        { error: "Type de paramètre invalide" },
        { status: 400 }
      );
    }

    // Récupérer l'entrée `settings` pour l'organisation
    let settings = await db.settings.findFirst({
      where: {
        key: "roomType",
        organizationId: user.organizationId,
      },
    });

    // Créer l'entrée `settings` si elle n'existe pas encore
    if (!settings) {
      settings = await db.settings.create({
        data: {
          key: "roomType",
          organizationId: user.organizationId,
        },
      });
    }

    // Supprimer les anciennes valeurs pour éviter les doublons
    await db.settingValue_roomType.deleteMany({
      where: { settingsId: settings.id, type },
    });

    // Ajouter les nouveaux paramètres
    const createdItems = await db.settingValue_roomType.createMany({
      data: items.map((label: string) => ({
        label,
        type,
        settingsId: settings.id,
      })),
    });

    return NextResponse.json({ success: true, createdItems }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Erreur lors de l'ajout des paramètres" },
      { status: 500 }
    );
  }
}

// 📌 DELETE : Supprimer un élément
export async function DELETE(req: Request) {
  try {
    const { user } = await validateSession();
    const { type, label } = await req.json();

    if (!type || !label) {
      return NextResponse.json(
        { error: "Type et label requis" },
        { status: 400 }
      );
    }

    // Vérifier si l'élément existe
    const existingItem = await db.settingValue_roomType.findFirst({
      where: {
        type,
        label,
        settings: {
          organizationId: user.organizationId,
        },
      },
    });

    if (!existingItem) {
      return NextResponse.json(
        { error: "Élément non trouvé" },
        { status: 404 }
      );
    }

    // Supprimer l'élément
    await db.settingValue_roomType.delete({
      where: { id: existingItem.id },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Erreur lors de la suppression du paramètre" },
      { status: 500 }
    );
  }
}

// utils/groupSettings.ts

export interface Setting {
  id: string;
  label: string;
  type:
    | "BED_TYPE"
    | "ROOM_TYPE"
    | "OPTIONS"
    | "SUPPLY_EQUIP"
    | "EXTRA_BED_TYPE"
    | "SECTION_TYPE";
  settingsId: string;
  extraBedType?: boolean;
}

function groupSettings(settings: Setting[]): GroupedSettings {
  const grouped: GroupedSettings = {
    bedTypes: [],
    extraBedTypes: [],
    roomTypes: [],
    options: [],
    supplyEquipment: [],
    sectionTypes: [],
  };

  settings.forEach((setting) => {
    // Créer un objet option standard
    const option = {
      label: setting.label,
      value: setting.label,
    };

    switch (setting.type) {
      case "BED_TYPE":
        // Si c'est un lit extra, l'ajouter aux extraBedTypes
        if (setting.extraBedType) {
          grouped.extraBedTypes.push(option);
        } else {
          // Sinon, l'ajouter aux bedTypes normaux
          grouped.bedTypes.push(option);
        }
        break;
      case "EXTRA_BED_TYPE":
        grouped.extraBedTypes.push(option);
        break;
      case "ROOM_TYPE":
        grouped.roomTypes.push(option);
        break;
      case "OPTIONS":
        grouped.options.push(option);
        break;
      case "SUPPLY_EQUIP":
        grouped.supplyEquipment.push(option);
        break;
      case "SECTION_TYPE":
        grouped.sectionTypes.push(option);
        break;
      default:
        break;
    }
  });

  return grouped;
}
