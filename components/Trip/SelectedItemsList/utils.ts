import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { OrganigrammeItem } from "@/types/trip";
import { URL_CONFIG } from "./config";

export const createProductUrl = (section: string, item: OrganigrammeItem): string => {
  const baseUrl = URL_CONFIG.create[section as keyof typeof URL_CONFIG.create];
  if (!baseUrl) return "";

  const params = new URLSearchParams();
  const fields = URL_CONFIG.paramMapping[section as keyof typeof URL_CONFIG.paramMapping] || [];
  fields.forEach((field) => {
    if (item[field]) params.append(field, item[field] as string);
  });

  return params.toString() ? `${baseUrl}?${params.toString()}` : baseUrl;
};

export const getEditUrl = (item: OrganigrammeItem): string => {
  const config = URL_CONFIG.edit[item.section as keyof typeof URL_CONFIG.edit];
  if (!config) return "";
  const id = item[config.id as keyof OrganigrammeItem];
  return `${config.url}${id}`;
};

export const getPeriodDisplay = (item: OrganigrammeItem): string => {
  if (!item.pricingPeriodId) return "Aucune";
  const partialCount = item.partialPricings?.filter((p) => p.isPartial).length || 0;
  return partialCount > 0 ? `${partialCount} partielle(s)` : "Complète";
};

export const formatDate = (date: string | undefined, checkIn?: string | undefined): string => {
  if (date) return format(new Date(date), "dd/MM", { locale: fr });
  if (checkIn) return format(new Date(checkIn), "dd/MM", { locale: fr });
  return "";
};

export const getCityDisplay = (
  item: OrganigrammeItem,
  type: "departure" | "arrival"
): string => {
  if (type === "departure") {
    return (item.departureCity || item.title || item.city || "") as string;
  }
  return (item.arrivalCity || item.city || "") as string;
};