import { FlightItemWithMeta } from "@/components/Reservation/flightSearchResultsUtils";
import { FlightContext } from "@/components/Reservation/ExpandedFlightContent";
import { OrganigrammeItem } from "@/types/trip";
import { getItemType } from "@/components/shared/OrganigrammeTable/utils";

/**
 * Crée un objet FlightContext à partir d'un FlightItemWithMeta
 *
 * Simplifie la construction de l'objet flight passé à ExpandedFlightContent
 * en extrayant les données nécessaires du FlightItemWithMeta
 *
 * @param meta - Métadonnées du vol avec toutes les informations
 * @param direction - Direction du voyage (aller ou retour)
 * @returns Objet FlightContext prêt pour ExpandedFlightContent
 */
export function createFlightContextFromMeta(
  meta: FlightItemWithMeta,
  direction: "aller" | "retour"
): FlightContext {
  if (!meta.originalFlight) {
    throw new Error("FlightItemWithMeta must have originalFlight");
  }

  return {
    flightId: meta.originalFlight.id,
    direction,
    departureCity: meta.originalFlight.departureCity,
    arrivalCity: meta.originalFlight.arrivalCity,
    departureDate: meta.originalFlight.departureDate.toString(),
  };
}

/**
 * Génère un objet expandedGroups avec tous les groupes ouverts
 *
 * Simplifie la gestion des groupes dans OrganigrammeTable quand
 * on veut afficher tous les items par défaut
 *
 * @param items - Liste des items à afficher
 * @returns Objet avec chaque type de groupe à true (ouvert)
 */
export function getAllGroupsExpanded(
  items: OrganigrammeItem[]
): Record<string, boolean> {
  const groups: Record<string, boolean> = {};

  items.forEach((item) => {
    const type = getItemType(item);
    groups[type] = true; // true = groupe ouvert
  });

  return groups;
}
