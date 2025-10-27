import { FlightFormData } from "@/types/flight";
import { TransportType } from "@/types/transportConfig";

/**
 * Mapping des champs pour autocar vers les champs de flight
 * Note: Pour flight, aucune conversion n'est nécessaire car les champs
 * utilisent déjà les noms corrects (flightNumber, departureAirport, etc.)
 */
const AUTOCAR_TO_FLIGHT_MAPPINGS: Record<string, string> = {
  autocarNumber: "flightNumber",
  company: "airline",
  busType: "aircraftType",
  departureStation: "departureAirport",
  departureStationCode: "departureAirportIATA",
  arrivalStation: "arrivalAirport",
  arrivalStationCode: "arrivalAirportIATA",
};

/**
 * Mapping inverse pour convertir de flight vers autocar
 */
const FLIGHT_TO_AUTOCAR_MAPPINGS: Record<string, string> = Object.fromEntries(
  Object.entries(AUTOCAR_TO_FLIGHT_MAPPINGS).map(([autocar, flight]) => [flight, autocar])
);

/**
 * Convertit les données du formulaire autocar vers le format backend flight
 * Pour flight: aucune conversion (les champs sont déjà corrects)
 * Pour autocar: conversion des champs autocar vers les champs flight
 */
export const convertToBackendFormat = (
  data: Record<string, unknown>,
  transportType: TransportType
): Record<string, unknown> => {
  // Pour flight, pas de conversion nécessaire
  if (transportType === "flight") {
    return data;
  }

  // Pour autocar, convertir vers le format flight
  if (transportType === "autocar") {
    const converted: Record<string, unknown> = { ...data };

    Object.entries(AUTOCAR_TO_FLIGHT_MAPPINGS).forEach(([autocarField, flightField]) => {
      if (autocarField in converted) {
        converted[flightField] = converted[autocarField];
        delete converted[autocarField];
      }
    });

    return converted;
  }

  // Pour les autres types de transport (train, etc.), pas de conversion pour le moment
  return data;
};

/**
 * Convertit les données du backend flight vers le format formulaire autocar
 * Pour flight: aucune conversion (les champs sont déjà corrects)
 * Pour autocar: conversion des champs flight vers les champs autocar
 */
export const convertFromBackendFormat = (
  data: Record<string, unknown>,
  transportType: TransportType
): Record<string, unknown> => {
  // Pour flight, pas de conversion nécessaire
  if (transportType === "flight") {
    return data;
  }

  // Pour autocar, convertir depuis le format flight
  if (transportType === "autocar") {
    const converted: Record<string, unknown> = { ...data };

    Object.entries(FLIGHT_TO_AUTOCAR_MAPPINGS).forEach(([flightField, autocarField]) => {
      if (flightField in converted) {
        converted[autocarField] = converted[flightField];
        delete converted[flightField];
      }
    });

    return converted;
  }

  // Pour les autres types de transport (train, etc.), pas de conversion pour le moment
  return data;
};
