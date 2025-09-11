import { db } from "@/lib/database/db";
import SettingsManager from "./form";
import { validateSession } from "@/lib/lucia";
import { SettingValue_roomType, SettingType } from "@prisma/client";

export default async function AdminSettingsPage() {
  // Validation de la session utilisateur
  const { user } = await validateSession();

  // Récupération des paramètres existants en base de données
  const settings = await db.settings.findFirst({
    where: {
      key: "roomType",
      organizationId: user.organizationId,
    },
    include: {
      roomType: true,
    },
  });

  // Tri des paramètres par type
  const bedTypes: string[] = [];
  const roomTypes: string[] = [];
  const options: string[] = [];
  const supplyEquipment: string[] = [];
  const extraBedTypes: string[] = [];
  const sectionTypes: string[] = [];

  settings?.roomType.forEach((setting: SettingValue_roomType) => {
    switch (setting.type) {
      case SettingType.BED_TYPE:
        bedTypes.push(setting.label);
        break;
      case SettingType.ROOM_TYPE:
        roomTypes.push(setting.label);
        break;
      case SettingType.OPTIONS:
        options.push(setting.label);
        break;
      case SettingType.EXTRA_BED_TYPE:
        extraBedTypes.push(setting.label);
        break;
      case SettingType.SUPPLY_EQUIP:
        supplyEquipment.push(setting.label);
        break;
      case SettingType.SECTION_TYPE:
        sectionTypes.push(setting.label);
        break;
    }
  });

  return (
    <SettingsManager
      initialValues={{
        bedTypes,
        roomTypes,
        options,
        supplyEquipment,
        extraBedTypes,
        sectionTypes,
      }}
    />
  );
}
