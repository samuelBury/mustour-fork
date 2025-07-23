import { AgeUnit } from "@prisma/client";

// Type pour les paramètres de chevauchement
export interface AgeRange {
  minAge: number;
  maxAge: number;
  ageUnit: AgeUnit;
}

// Type pour un type d'âge avec les propriétés nécessaires
export interface AgeTypeForOverlap {
  id: string;
  label: string;
  minAge: number;
  maxAge: number;
  ageUnit?: AgeUnit;
  outsideParentRoom?: boolean;
}

// Convertir l'âge en mois pour une comparaison uniforme
export function convertToMonths(age: number, unit: AgeUnit): number {
  return unit === "YEARS" ? age * 12 : age;
}

// Vérifie si deux tranches d'âge se chevauchent
export function doAgeRangesOverlap(
  range1: AgeRange,
  range2: AgeRange
): boolean {
  // Convertir toutes les valeurs en mois pour une comparaison uniforme
  const minAge1InMonths = convertToMonths(range1.minAge, range1.ageUnit);
  const maxAge1InMonths = convertToMonths(range1.maxAge, range1.ageUnit);
  const minAge2InMonths = convertToMonths(range2.minAge, range2.ageUnit);
  const maxAge2InMonths = convertToMonths(range2.maxAge, range2.ageUnit);
  
  // Si une plage commence après que l'autre se termine, pas de chevauchement
  if (minAge1InMonths > maxAge2InMonths || minAge2InMonths > maxAge1InMonths) {
    return false;
  }
  
  // Permettre les tranches qui se touchent exactement (ex: 2-6 ans et 6-12 ans)
  if (maxAge1InMonths === minAge2InMonths || maxAge2InMonths === minAge1InMonths) {
    return false;
  }
  
  return true;
}

// Vérifie le chevauchement entre un nouveau type d'âge et une liste existante
export function checkOverlapWithExisting(
  newAgeType: AgeTypeForOverlap,
  existingAgeTypes: AgeTypeForOverlap[]
): { hasOverlap: boolean; message: string | null } {
  // Si aucun type d'âge existant, pas de chevauchement possible
  if (existingAgeTypes.length === 0) {
    return { hasOverlap: false, message: null };
  }

  const newRange: AgeRange = {
    minAge: newAgeType.minAge,
    maxAge: newAgeType.maxAge,
    ageUnit: newAgeType.ageUnit || "YEARS"
  };

  // Vérifier pour chaque type d'âge déjà existant
  for (const existing of existingAgeTypes) {
    const existingRange: AgeRange = {
      minAge: existing.minAge,
      maxAge: existing.maxAge,
      ageUnit: existing.ageUnit || "YEARS"
    };

    if (doAgeRangesOverlap(newRange, existingRange)) {
      // Vérifier si l'un des types d'âge a outsideParentRoom activé
      const newHasOutside = newAgeType.outsideParentRoom === true;
      const existingHasOutside = existing.outsideParentRoom === true;

      // Autoriser le chevauchement si l'un des deux a outsideParentRoom
      if (newHasOutside || existingHasOutside) {
        continue;
      }

      const newUnit = newAgeType.ageUnit === "MONTHS" ? "mois" : "ans";
      const existingUnit = existing.ageUnit === "MONTHS" ? "mois" : "ans";

      return {
        hasOverlap: true,
        message: `Chevauchement détecté: "${newAgeType.label}" (${newAgeType.minAge}-${newAgeType.maxAge} ${newUnit}) et "${existing.label}" (${existing.minAge}-${existing.maxAge} ${existingUnit}). Le chevauchement n'est autorisé que si l'un des types d'âge a l'option "Hors chambre parent" activée.`,
      };
    }
  }

  return { hasOverlap: false, message: null };
}

// Vérifie les chevauchements dans une liste de types d'âge
export function checkOverlapsInList(
  ageTypes: AgeTypeForOverlap[]
): { hasOverlap: boolean; message?: string } {
  if (ageTypes.length <= 1) {
    return { hasOverlap: false };
  }

  // Vérifier les chevauchements entre chaque paire de types d'âge
  for (let i = 0; i < ageTypes.length; i++) {
    for (let j = i + 1; j < ageTypes.length; j++) {
      const type1 = ageTypes[i];
      const type2 = ageTypes[j];

      const range1: AgeRange = {
        minAge: type1.minAge,
        maxAge: type1.maxAge,
        ageUnit: type1.ageUnit || "YEARS"
      };

      const range2: AgeRange = {
        minAge: type2.minAge,
        maxAge: type2.maxAge,
        ageUnit: type2.ageUnit || "YEARS"
      };

      if (doAgeRangesOverlap(range1, range2)) {
        // Vérifier si l'un des types d'âge a outsideParentRoom activé
        const type1HasOutside = type1.outsideParentRoom === true;
        const type2HasOutside = type2.outsideParentRoom === true;

        // Autoriser le chevauchement si l'un des deux a outsideParentRoom
        if (type1HasOutside || type2HasOutside) {
          continue;
        }

        const unit1Label = type1.ageUnit === "MONTHS" ? "mois" : "ans";
        const unit2Label = type2.ageUnit === "MONTHS" ? "mois" : "ans";

        return {
          hasOverlap: true,
          message: `Chevauchement détecté: "${type1.label}" (${type1.minAge}-${type1.maxAge} ${unit1Label}) et "${type2.label}" (${type2.minAge}-${type2.maxAge} ${unit2Label}). Le chevauchement n'est autorisé que si l'un des types d'âge a l'option "Hors chambre parent" activée.`,
        };
      }
    }
  }

  return { hasOverlap: false };
}