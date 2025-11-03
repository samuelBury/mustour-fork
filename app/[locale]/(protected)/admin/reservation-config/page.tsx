import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import ReservationConfigForm from "./form";
import type { ReservationConfig } from "@/types/reservationSettings";

export default async function ReservationConfigPage() {
  // Validation de la session utilisateur
  const { user } = await validateSession();

  // Récupération de la configuration existante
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

  const initialConfig: ReservationConfig = {
    roomCapacities: settings?.reservationRoomCapacities || [],
    suiteCategories: settings?.reservationSuiteCategories || [],
  };

  return <ReservationConfigForm initialConfig={initialConfig} />;
}
