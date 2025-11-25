export const URL_CONFIG = {
  create: {
    transport: "/dashboard/flight/add",
    transfert: "/dashboard/autocar/add",
    hebergement: "/dashboard/hebergement/create",
    restaurations: "/dashboard/restauration/create",
    activites: "/dashboard/activite/create",
    other: "/dashboard/other/create",
  },
  edit: {
    transport: { url: "/dashboard/flight/", id: "flightId" },
    transfert: { url: "/dashboard/autocar/", id: "transfertId" },
    hebergement: { url: "/dashboard/hebergement/", id: "hostingId" },
    restaurations: { url: "/dashboard/restauration/", id: "restaurantId" },
    activites: { url: "/dashboard/activite/", id: "activityId" },
    other: { url: "/dashboard/other/", id: "otherId" },
  },
  paramMapping: {
    transport: [
      "departureCity",
      "arrivalCity",
      "departureCountry",
      "arrivalCountry",
      "departureDate",
      "arrivalDate",
      "departureTime",
    ],
    transfert: [
      "departureCity",
      "arrivalCity",
      "departureCountry",
      "arrivalCountry",
    ],
    hebergement: ["title", "address", "city", "country"],
    restaurations: ["title", "city", "country"],
    activites: ["title", "city", "country"],
    other: ["title"],
  },
};
