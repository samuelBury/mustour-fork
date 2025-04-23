import {
  getHostingById,
  getHostingAgeTypes,
} from "@/repository/hosting-age-types/queries";
import {
  HostingAgeTypeInput,
  updateHostingAgeTypes,
} from "@/repository/hosting-age-types/mutations";
import { getAllActiveAgeTypes } from "@/repository/age-types/queries";
import { AgeType } from "@prisma/client";

export interface HostingAgeTypeAssociation {
  id: string;
  ageTypeId: string;
  order: number;
  isActive: boolean;
  ageType: AgeType;
}

export async function getHostingWithAgeTypes(hostingId: string) {
  return getHostingById(hostingId);
}

export async function getAvailableAgeTypesForHosting(hostingId: string) {
  // Obtenir tous les types d'âge actifs
  const allActiveAgeTypes = await getAllActiveAgeTypes();

  // Obtenir les types d'âge déjà associés à cet hébergement
  const existingAssociations = await getHostingAgeTypes(hostingId);

  // Identifier les IDs des types d'âge déjà associés
  const associatedIds = new Set(
    existingAssociations.map((assoc) => assoc.ageTypeId)
  );

  // Filtrer pour obtenir uniquement les types d'âge non associés
  return {
    available: allActiveAgeTypes.filter(
      (ageType) => !associatedIds.has(ageType.id)
    ),
    associated: existingAssociations,
  };
}

export async function updateHostingAgeTypeAssociations(
  hostingId: string,
  associations: HostingAgeTypeInput[]
) {
  // Valider que tous les types d'âge existent et sont actifs
  const allActiveAgeTypes = await getAllActiveAgeTypes();
  const activeAgeTypeIds = new Set(allActiveAgeTypes.map((type) => type.id));

  // Vérifier que tous les types d'âge dans les associations sont valides
  const invalidAgeTypes = associations.filter(
    (assoc) => !activeAgeTypeIds.has(assoc.ageTypeId)
  );

  if (invalidAgeTypes.length > 0) {
    throw new Error(
      "Certains types d'âge sélectionnés n'existent pas ou ne sont pas actifs"
    );
  }

  // Mettre à jour les associations
  return updateHostingAgeTypes(hostingId, associations);
}
