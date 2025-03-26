import type { FlightFormData } from "@/types/flight";

export function flightReferenceGenerator(data: FlightFormData): string {
  const airline = data.airline.substring(0, 3).toUpperCase();
  const flightNumber = data.flightNumber.padStart(4, "0");
  const departureDate = new Date(data.departureDate);
  const day = departureDate.getDate().toString().padStart(2, "0");
  const month = (departureDate.getMonth() + 1).toString().padStart(2, "0");
  const year = departureDate.getFullYear().toString().slice(-2);
  return `${airline}${flightNumber}-${day}${month}${year}-${new Date().getTime()}`;
}
