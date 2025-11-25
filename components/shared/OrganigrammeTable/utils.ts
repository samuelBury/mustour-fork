import { OrganigrammeItem } from "@/types/trip";
import { URL_CONFIG } from "./config";
import { formatDate } from "@/utils/date";

/**
 * Format a date for the organigramme display (dd/MM format)
 * Falls back to checkInDate if departureDate is not available
 */
export const formatOrganigrammeDate = (
  date: string | undefined,
  checkIn?: string | undefined
): string => {
  if (date) return formatDate(new Date(date), "dd/MM");
  if (checkIn) return formatDate(new Date(checkIn), "dd/MM");
  return "";
};

/**
 * Get the city display value for departure or arrival
 */
export const getCityDisplay = (
  item: OrganigrammeItem,
  type: "departure" | "arrival"
): string => {
  if (type === "departure") {
    return (item.departureCity || item.title || item.city || "") as string;
  }
  return (item.arrivalCity || item.city || "") as string;
};

/**
 * Get the edit URL for an item
 */
export const getEditUrl = (item: OrganigrammeItem): string => {
  const config = URL_CONFIG.edit[item.section as keyof typeof URL_CONFIG.edit];
  if (!config) return "";
  const id = item[config.id as keyof OrganigrammeItem];
  return `${config.url}${id}`;
};

/**
 * Get the item type label based on section and direction
 */
export const getItemType = (item: OrganigrammeItem): string => {
  if (item.section === "transport") {
    return item.direction?.aller ? "ALLER" : "RETOUR";
  } else if (item.section === "transfert") {
    return item.direction?.aller
      ? "TRANSFERT ALLER"
      : item.direction?.retour
      ? "TRANSFERT RETOUR"
      : "TRANSFERT";
  } else if (item.section === "hebergement") {
    return "HEBERGEMENT";
  }
  return "";
};

/**
 * Get the row color class based on item type
 */
export const getRowColor = (type: string): string => {
  switch (type) {
    case "ALLER":
    case "TRANSFERT ALLER":
      return "bg-[#EF6D00] text-white";
    case "HEBERGEMENT":
      return "text-black-500";
    case "TRANSFERT RETOUR":
    case "RETOUR":
      return "bg-blue-500 text-white";
    default:
      return "";
  }
};
