import { AgeType } from "@/types";

/**
 * Génère le libellé d'affichage complet pour un AgeType
 * Centralise la logique de génération des labels pour garantir la cohérence
 * 
 * @param ageType - Le type d'âge à formater
 * @returns Le libellé complet avec toutes les informations pertinentes
 */
export function getAgeTypeDisplayLabel(ageType: AgeType): string {
  let label = ageType.label;

  // Ajouter la plage d'âge si nécessaire
  if (ageType.includeAgeRange) {
    const unitLabel = ageType.ageUnit === "MONTHS" ? "mois" : "ans";
    label += ` (${ageType.minAge}-${ageType.maxAge} ${unitLabel})`;
  }

  // Ajouter "En dehors de la chambre des parents" si applicable
  if (ageType.outsideParentRoom) {
    label += " - En dehors de la chambre des parents";
  }

  // Ajouter "(individuel)" pour les adultes en chambre individuelle
  if (ageType.baseType === "adulte" && ageType.isSingleRoom) {
    label += " (individuel)";
  }

  return label;
}

/**
 * Type enrichi avec le label d'affichage
 */
export interface EnrichedAgeType extends AgeType {
  displayLabel: string;
}

/**
 * Enrichit un AgeType avec son label d'affichage
 * 
 * @param ageType - Le type d'âge à enrichir
 * @returns Le type d'âge enrichi avec son displayLabel
 */
export function enrichAgeType(ageType: AgeType): EnrichedAgeType {
  return {
    ...ageType,
    displayLabel: getAgeTypeDisplayLabel(ageType)
  };
}

/**
 * Enrichit une liste d'AgeTypes avec leurs labels d'affichage
 * 
 * @param ageTypes - La liste des types d'âge à enrichir
 * @returns La liste des types d'âge enrichis
 */
export function enrichAgeTypes(ageTypes: AgeType[]): EnrichedAgeType[] {
  return ageTypes.map(enrichAgeType);
}