import { AgeType } from "@/types";

// Configuration des couleurs par type d'âge
export const AGE_TYPE_COLORS = {
  adulte: "white",
  enfant: "#E3F7FB",
  adolescent: "#E3F7FB",
  bébé: "#F2DFE7",
} as const;

type AgeTypeBaseType = keyof typeof AGE_TYPE_COLORS;

/**
 * Détermine la couleur de fond d'une ligne basée sur le type d'âge
 */
export const getAgeTypeRowStyle = (
  ageType?: AgeType | null,
  isAllAges?: boolean
): React.CSSProperties => {
  if (isAllAges) {
    return {};
  }

  if (!ageType?.baseType) {
    return {};
  }

  const backgroundColor = AGE_TYPE_COLORS[ageType.baseType as AgeTypeBaseType];

  return backgroundColor ? { backgroundColor } : {};
};

/**
 * Détermine la couleur de fond basée sur un clientType (fallback)
 */
export const getClientTypeRowStyle = (
  clientType?: "adult" | "child" | "infant" | null
): React.CSSProperties => {
  if (!clientType) {
    return {};
  }

  const colorMap = {
    adult: AGE_TYPE_COLORS.adulte,
    child: AGE_TYPE_COLORS.enfant,
    infant: AGE_TYPE_COLORS.bébé,
  };

  const backgroundColor = colorMap[clientType];

  return backgroundColor ? { backgroundColor } : {};
};

/**
 * Utilitaire principal pour obtenir le style d'une ligne de tableau
 */
export const getRowStyleForAgeType = (
  item: {
    ageTypeId?: string | null;
    isAllAges?: boolean;
    clientType?: "adult" | "child" | "infant" | null;
  },
  ageTypes: AgeType[] = []
): React.CSSProperties => {
  if (item.isAllAges) {
    return {};
  }

  // Priorité 1: utiliser ageTypeId si disponible
  if (item.ageTypeId) {
    const ageType = ageTypes.find((at) => at.id === item.ageTypeId);
    if (ageType) {
      return getAgeTypeRowStyle(ageType);
    }
  }

  // Priorité 2: fallback sur clientType
  return getClientTypeRowStyle(item.clientType);
};
