import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";

export const getSettings = async (key: string) => {
  const { user } = await validateSession();

  const settings = await db.settings.findFirst({
    where: {
      key,
      organizationId: user.organizationId,
    },
  });

  return settings;
};

export const getSettingsWithReservationClasses = async () => {
  const { user } = await validateSession();

  const settings = await db.settings.findFirst({
    where: {
      key: "RESERVATION_CLASS",
      organizationId: user.organizationId,
    },
    include: {
      reservationClasses: true,
    },
  });

  return settings;
};

export const createReservationClasses = async (codes: string[]) => {
  // Récupérer ou créer le setting
  let settings = await getSettings("RESERVATION_CLASS");

  if (!settings) {
    settings = await createSettings("RESERVATION_CLASS");
  }

  // Supprimer les anciennes valeurs
  await db.settingValue_reservationClass.deleteMany({
    where: { settingsId: settings.id },
  });

  // Ajouter les nouveaux paramètres
  const createdItems = await db.settingValue_reservationClass.createMany({
    data: codes.map((code) => ({
      code,
      settingsId: settings.id,
    })),
  });

  return createdItems;
};

export const createSettings = async (key: string) => {
  const { user } = await validateSession();

  const settings = await db.settings.create({
    data: {
      key,
      organizationId: user.organizationId,
    },
  });

  return settings;
};
