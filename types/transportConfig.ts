import { FieldConfig } from "@/components/Flight/types";

export type TransportType = "flight" | "train" | "autocar";

export const TRANSPORT_LABELS = {
  flight: {
    // Sections titles
    departureTitle: "DÉPART DU VOL",
    arrivalTitle: "ARRIVÉE DU VOL",
    generalTitle: "INFORMATIONS GÉNÉRALES DU VOL",

    // Field labels
    location: "Aéroport",
    locationCode: "Code IATA",
    terminal: "Terminal",
    gate: "Porte",
    gateTime: "Heure Convocation",
    gatePlace: "Lieu Convocation",
    provider: "Compagnie aérienne",
    number: "Numéro du vol",
    vehicleType: "Type d'avion",
    capacity: "Capacité de sièges total du vol",
    gmt: "Heure GMT",
    landingTime: "Heure d'arrivée locale",
    takeoffTime: "Heure de décollage",
    landingLabel: "Heure d'Atterrissage",
  },
  train: {
    departureTitle: "DÉPART DU TRAIN",
    arrivalTitle: "ARRIVÉE DU TRAIN",
    generalTitle: "INFORMATIONS GÉNÉRALES DU TRAIN",

    location: "Gare",
    locationCode: "Code Gare",
    terminal: "Quai",
    gate: "Voie",
    gateTime: "Heure Arrivée Gare",
    gatePlace: "Lieu RDV",
    provider: "Compagnie ferroviaire",
    number: "Numéro du train",
    vehicleType: "Type de train",
    capacity: "Capacité de sièges total du train",
    gmt: "Fuseau horaire",
    landingTime: "Heure d'arrivée locale",
    takeoffTime: "Heure de départ",
    landingLabel: "Heure d'Arrivée",
  },
  autocar: {
    departureTitle: "DÉPART DE L'AUTOCAR",
    arrivalTitle: "ARRIVÉE DE L'AUTOCAR",
    generalTitle: "INFORMATIONS GÉNÉRALES DE L'AUTOCAR",

    location: "Gare routière",
    locationCode: "Code Station",
    terminal: "Quai",
    gate: "Porte",
    gateTime: "Heure Convocation",
    gatePlace: "Lieu Convocation",
    provider: "Compagnie",
    number: "Numéro de l'autocar",
    vehicleType: "Type de bus",
    capacity: "Capacité de sièges total de l'autocar",
    gmt: "Fuseau horaire",
    landingTime: "Heure d'arrivée locale",
    takeoffTime: "Heure de départ",
    landingLabel: "Heure d'Arrivée",
  },
} as const;

export const TRANSPORT_FIELDS_VISIBILITY = {
  flight: {
    terminal: true,
    gate: true,
    gateTime: true,
    gatePlace: true,
    locationCode: true,
    gmt: true,
    landingTime: true,
  },
  train: {
    terminal: true, // Quai pour train
    gate: true, // Voie pour train
    gateTime: true,
    gatePlace: true,
    locationCode: true,
    gmt: false,
    landingTime: false,
  },
  autocar: {
    terminal: false,
    gate: false,
    gateTime: true,
    gatePlace: true,
    locationCode: false,
    gmt: false,
    landingTime: false,
  },
} as const;

// Helper pour récupérer les labels
export const getTransportLabels = (transportType: TransportType = "flight") => {
  return TRANSPORT_LABELS[transportType];
};

// Helper pour vérifier la visibilité d'un champ
export const isFieldVisible = (
  transportType: TransportType,
  fieldName: keyof typeof TRANSPORT_FIELDS_VISIBILITY.flight
) => {
  return TRANSPORT_FIELDS_VISIBILITY[transportType][fieldName];
};

// Génération des options d'heures par tranches de 15 minutes
const timeOptions = Array.from({ length: 24 * 4 }, (_, i) => {
  const hour = Math.floor(i / 4);
  const minute = (i % 4) * 15;
  return {
    value: `${String(hour).padStart(2, "0")}:${String(minute).padStart(
      2,
      "0"
    )}`,
    label: `${String(hour).padStart(2, "0")}:${String(minute).padStart(
      2,
      "0"
    )}`,
  };
});

// Helper pour générer les champs de départ dynamiquement
export const getDepartureFields = (
  transportType: TransportType = "flight"
): FieldConfig[] => {
  const labels = getTransportLabels(transportType);
  const visibility = TRANSPORT_FIELDS_VISIBILITY[transportType];

  const baseFields: FieldConfig[] = [
    {
      name: "departureCountry",
      label: "Pays de Départ",
      placeholder: "France",
      type: "text",
    },
    {
      name: "departureCity",
      label: "Ville de Départ",
      placeholder: "Paris",
      type: "text",
    },
    {
      name: transportType === "flight" ? "departureAirport" : "departureStation",
      label: `${labels.location} de Départ`,
      placeholder: transportType === "flight" ? "Charles de Gaulle" : "Gare Routière",
      type: "text",
    },
  ];

  const conditionalFields: FieldConfig[] = [
    ...(visibility.locationCode
      ? [
          {
            name: transportType === "flight" ? "departureAirportIATA" : "departureStationCode",
            label: `${labels.locationCode} de Départ`,
            placeholder: transportType === "flight" ? "CDG" : "GR01",
            type: "text",
          } as FieldConfig,
        ]
      : []),
    ...(visibility.terminal
      ? [
          {
            name: "departureTerminal",
            label: labels.terminal,
            placeholder: "2E",
            type: "text",
          } as FieldConfig,
        ]
      : []),
    {
      name: "departureDate",
      label: "Date de Départ",
      placeholder: "",
      type: "date",
    },
    {
      name: "departureTime",
      label: labels.takeoffTime,
      placeholder: "",
      type: "select",
      options: timeOptions,
      defaultValue: "10:10",
    },
    ...(visibility.gateTime
      ? [
          {
            name: "departureGateTime",
            label: labels.gateTime,
            placeholder: "",
            type: "select",
            options: timeOptions,
          } as FieldConfig,
        ]
      : []),
    ...(visibility.gatePlace
      ? [
          {
            name: "departureGatePlace",
            label: labels.gatePlace,
            placeholder: "Porte B12",
            type: "text",
          } as FieldConfig,
        ]
      : []),
  ];

  return [...baseFields, ...conditionalFields];
};

// Helper pour générer les champs d'arrivée dynamiquement
export const getArrivalFields = (
  transportType: TransportType = "flight"
): FieldConfig[] => {
  const labels = getTransportLabels(transportType);
  const visibility = TRANSPORT_FIELDS_VISIBILITY[transportType];

  const baseFields: FieldConfig[] = [
    {
      name: "arrivalCountry",
      label: "Pays d'Arrivée",
      placeholder: "Italie",
      type: "text",
      required: true,
    },
    {
      name: "arrivalCity",
      label: "Ville d'Arrivée",
      placeholder: "Rome",
      type: "text",
      required: true,
    },
    {
      name: transportType === "flight" ? "arrivalAirport" : "arrivalStation",
      label: `${labels.location} d'Arrivée`,
      placeholder: transportType === "flight" ? "Fiumicino" : "Gare Routière",
      type: "text",
      required: true,
    },
  ];

  const conditionalFields: FieldConfig[] = [
    ...(visibility.locationCode
      ? [
          {
            name: transportType === "flight" ? "arrivalAirportIATA" : "arrivalStationCode",
            label: `${labels.locationCode} d'Arrivée`,
            placeholder: transportType === "flight" ? "FCO" : "GR02",
            type: "text",
          } as FieldConfig,
        ]
      : []),
    ...(visibility.terminal
      ? [
          {
            name: "arrivalTerminal",
            label: labels.terminal,
            placeholder: "3",
            type: "text",
          } as FieldConfig,
        ]
      : []),
    {
      name: "arrivalDate",
      label: "Date d'Arrivée",
      placeholder: "",
      type: "date",
      required: true,
    },
    {
      name: "arrivalTime",
      label: labels.landingLabel,
      placeholder: "",
      type: "select",
      options: timeOptions,
      required: true,
      defaultValue: "10:10",
    },
    ...(visibility.gmt
      ? [
          {
            name: "arrivalGMT",
            label: labels.gmt,
            placeholder: "+01:00",
            type: "text",
          } as FieldConfig,
        ]
      : []),
    ...(visibility.landingTime
      ? [
          {
            name: "arrivalLandingTime",
            label: labels.landingTime,
            placeholder: "",
            type: "select",
            options: timeOptions,
          } as FieldConfig,
        ]
      : []),
  ];

  return [...baseFields, ...conditionalFields];
};

// Helper pour générer les champs généraux dynamiquement
export const getGeneralFields = (
  transportType: TransportType = "flight"
): FieldConfig[] => {
  const labels = getTransportLabels(transportType);

  return [
    {
      name: transportType === "flight" ? "flightNumber" : "autocarNumber",
      label: labels.number,
      placeholder: transportType === "flight" ? "AF1234" : "BUS123",
      type: "text",
    },
    {
      name: transportType === "flight" ? "airline" : "company",
      label: labels.provider,
      placeholder: transportType === "flight" ? "Air France" : "FlixBus",
      type: "text",
    },
    {
      name: transportType === "flight" ? "aircraftType" : "busType",
      label: labels.vehicleType,
      placeholder: transportType === "flight" ? "Airbus A320" : "Mercedes Tourismo",
      type: "text",
    },
    {
      name: "totalSeats",
      label: labels.capacity,
      placeholder: "180",
      type: "number",
    },
  ];
};
