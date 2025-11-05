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
      name: "departureLocation",
      label: `${labels.location} de Départ`,
      placeholder: (() => {
        switch (transportType) {
          case "flight":
            return "Charles de Gaulle";
          case "autocar":
            return "Gare Routière";
          default:
            return "";
        }
      })(),
      type: "text",
    },
  ];

  const conditionalFields: FieldConfig[] = [
    ...(visibility.locationCode
      ? [
          {
            name: "departureLocationIATA",
            label: `${labels.locationCode} de Départ`,
            placeholder: (() => {
              switch (transportType) {
                case "flight":
                  return "CDG";
                case "autocar":
                  return "GR01";
                default:
                  return "";
              }
            })(),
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
      name: "arrivalLocation",
      label: `${labels.location} d'Arrivée`,
      placeholder: (() => {
        switch (transportType) {
          case "flight":
            return "Fiumicino";
          case "autocar":
            return "Gare Routière";
          default:
            return "";
        }
      })(),
      type: "text",
      required: true,
    },
  ];

  const conditionalFields: FieldConfig[] = [
    ...(visibility.locationCode
      ? [
          {
            name: "arrivalLocationIATA",
            label: `${labels.locationCode} d'Arrivée`,
            placeholder: (() => {
              switch (transportType) {
                case "flight":
                  return "FCO";
                case "autocar":
                  return "GR02";
                default:
                  return "";
              }
            })(),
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
      name: "transportNumber",
      label: labels.number,
      placeholder: (() => {
        switch (transportType) {
          case "flight":
            return "AF1234";
          case "autocar":
            return "BUS123";
          default:
            return "";
        }
      })(),
      type: "text",
    },
    {
      name: "transportCompany",
      label: labels.provider,
      placeholder: (() => {
        switch (transportType) {
          case "flight":
            return "Air France";
          case "autocar":
            return "FlixBus";
          default:
            return "";
        }
      })(),
      type: "text",
    },
    {
      name: "transportType",
      label: labels.vehicleType,
      placeholder: (() => {
        switch (transportType) {
          case "flight":
            return "Airbus A320";
          case "autocar":
            return "Mercedes Tourismo";
          default:
            return "";
        }
      })(),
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
