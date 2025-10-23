import { EntityType } from "./types";

/**
 * Thème de couleurs pour une entité
 * Permet de définir des couleurs cohérentes pour chaque type d'entité
 */
export interface EntityTheme {
  // Couleurs des sections
  primary: string; // Sections principales (Coordonnées, Suivi commercial)
  secondary: string; // Sections secondaires (Adresses secondaires, Clients adjoints)
  neutral: string; // Sections neutres (Informations personnelles)

  // Couleurs des actions
  submit: string; // Bouton submit
  submitHover: string; // Bouton submit au survol

  // Classes Tailwind pour LabelBlock
  label: string; // Classe principale pour les labels
  labelAlt: string; // Classe alternative (labels neutres)
}

/**
 * Thèmes de couleurs par type d'entité
 * Chaque entité a son propre jeu de couleurs pour une identité visuelle distincte
 */
export const ENTITY_THEMES: Record<EntityType, EntityTheme> = {
  client: {
    // Thème bleu-vert (actuel)
    primary: "#166678", // Bleu-vert pour sections principales
    secondary: "#d8d7c3", // Beige pour sections secondaires
    neutral: "#ffffff", // Blanc pour sections neutres
    submit: "#0D7D4C", // Vert pour bouton submit
    submitHover: "#0a6b41", // Vert foncé au survol
    label: "bg-teal-700", // Tailwind teal pour labels
    labelAlt: "bg-[#d8d7c3]", // Beige pour labels alternatifs
  },

  company: {
    // Thème vert émeraude
    primary: "#059669", // Vert émeraude pour sections principales
    secondary: "#D8D7C2", // Vert clair pour sections secondaires
    neutral: "#ffffff", // Blanc pour sections neutres
    submit: "#047857", // Vert foncé pour bouton submit
    submitHover: "#065f46", // Vert très foncé au survol
    label: "bg-emerald-600", // Tailwind emerald pour labels
    labelAlt: "bg-emerald-100", // Vert très clair pour labels alternatifs
  },

  supplier: {
    // Thème violet
    primary: "#8B5CF6", // Violet pour sections principales
    secondary: "#ede9fe", // Violet clair pour sections secondaires
    neutral: "#ffffff", // Blanc pour sections neutres
    submit: "#7C3AED", // Violet foncé pour bouton submit
    submitHover: "#6D28D9", // Violet très foncé au survol
    label: "bg-violet-600", // Tailwind violet pour labels
    labelAlt: "bg-violet-100", // Violet très clair pour labels alternatifs
  },
};

/**
 * Récupère le thème d'une entité
 * @param entityType Type de l'entité (client, company, supplier)
 * @returns Thème de couleurs pour l'entité
 */
export const getEntityTheme = (entityType: EntityType): EntityTheme => {
  return ENTITY_THEMES[entityType];
};

/**
 * Génère les classes COMPLÈTES pour LabelBlock
 * IMPORTANT: Les classes doivent être statiques pour que Tailwind les détecte
 * lors du scan. On ne peut PAS utiliser de concaténation dynamique.
 *
 * LabelBlock nécessite la classe sur 2 éléments :
 * - Le label lui-même
 * - Le pseudo-élément ::after (forme diagonale)
 *
 * @param theme Thème de l'entité
 * @param alt Utiliser la couleur alternative (labelAlt)
 * @returns Objet avec les classes complètes pour className.label
 *
 * @example
 * const theme = getEntityTheme("client");
 * <LabelBlock className={getLabelClasses(theme)} />
 * // → className.label = "bg-teal-700 after:bg-teal-700"
 */
export const getLabelClasses = (
  theme: EntityTheme,
  alt = false
): { label: string } => {
  const colorKey = alt ? theme.labelAlt : theme.label;

  // Mapping statique des couleurs vers leurs classes complètes
  // IMPORTANT: Toutes les classes doivent être écrites en dur pour que
  // le système de purge de Tailwind les détecte correctement
  const classMap: Record<string, string> = {
    "bg-teal-700": "bg-teal-700 after:bg-teal-700",
    "bg-emerald-600": "bg-emerald-600 after:bg-emerald-600",
    "bg-violet-600": "bg-violet-600 after:bg-violet-600",
    "bg-[#d8d7c3]": "bg-[#d8d7c3] after:bg-[#d8d7c3]",
    "bg-emerald-100": "bg-emerald-100 after:bg-emerald-100",
    "bg-violet-100": "bg-violet-100 after:bg-violet-100",
  };

  return {
    label: classMap[colorKey] || `${colorKey} after:${colorKey}`,
  };
};

/**
 * Détermine la couleur d'une section selon son type
 * Applique automatiquement primary, secondary ou neutral selon l'ID de la section
 *
 * @param sectionId ID de la section
 * @param theme Thème de l'entité
 * @returns Couleur appropriée pour la section
 */
export const getSectionColor = (
  sectionId: string,
  theme: EntityTheme
): string => {
  // Sections secondaires utilisent la couleur secondary
  const secondarySections = [
    "secondaryAddresses",
    "linkedClients",
    "linkedEmployees",
    "certifications",
  ];

  // Sections neutres utilisent la couleur neutral
  const neutralSections = ["personal", "companyInfo", "supplierInfo"];

  if (secondarySections.includes(sectionId)) {
    return theme.secondary;
  }

  if (neutralSections.includes(sectionId)) {
    return theme.neutral;
  }

  // Par défaut, utiliser la couleur primaire
  return theme.primary;
};
