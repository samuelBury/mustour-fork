import type { FlightFormData } from "@/types/flight";

export function flightReferenceGenerator(data: FlightFormData): string {
  const transportCompany = data.transportCompany.substring(0, 3).toUpperCase();
  const transportNumber = data.transportNumber.padStart(4, "0");
  const departureDate = new Date(data.departureDate);
  const day = departureDate.getDate().toString().padStart(2, "0");
  const month = (departureDate.getMonth() + 1).toString().padStart(2, "0");
  const year = departureDate.getFullYear().toString().slice(-2);
  return `${transportCompany}${transportNumber}-${day}${month}${year}-${new Date().getTime()}`;
}
