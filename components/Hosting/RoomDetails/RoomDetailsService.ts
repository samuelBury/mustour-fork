import { RoomTypeFormData } from "@/types/hosting";

// Constantes
export const TO_DELETE = "TO_DELETE";

/**
 * Crée un FormData à partir des données du formulaire et des photos
 */
export const createFormData = (
  data: RoomTypeFormData,
  roomPhoto: File | string | null,
  roomPlanPhoto: File | string | null,
  defaultValues?: RoomTypeFormData
): FormData => {
  const formData = new FormData();

  // Convertir les données principales en JSON et les ajouter au FormData
  formData.append("data", JSON.stringify(data));

  // Gestion des photos principales
  if (roomPhoto instanceof File) {
    formData.append("roomPhoto", roomPhoto);
  } else if (roomPhoto === TO_DELETE || data.deletePhoto) {
    formData.append("deletePhoto", "true");
  }

  if (roomPlanPhoto instanceof File) {
    formData.append("roomPlanPhoto", roomPlanPhoto);
  } else if (roomPlanPhoto === TO_DELETE || data.deleteRoomPlanPhoto) {
    formData.append("deleteRoomPlanPhoto", "true");
  }

  // Gestion des lits réguliers et supplémentaires
  if (data.regularBeds) {
    formData.append("regularBeds", JSON.stringify(data.regularBeds));
  }

  if (data.extraBeds) {
    formData.append("extraBeds", JSON.stringify(data.extraBeds));
  }

  // Gestion des options d'équipement
  if (data.equipmentOptions) {
    formData.append("equipmentOptions", JSON.stringify(data.equipmentOptions));
  }

  // Gestion des options génériques
  if (data.options) {
    formData.append("options", JSON.stringify(data.options));
  }

  // Gestion des équipements supplémentaires
  if (data.supplyEquipment) {
    formData.append("supplyEquipment", JSON.stringify(data.supplyEquipment));
  }

  // Gestion des photos additionnelles
  if (data.photos && data.photos.length > 0) {
    // Ajouter les métadonnées des photos
    const photosData = data.photos.map((photo) => ({
      id: photo.id,
      description: photo.description,
      toDelete: photo.toDelete,
    }));
    formData.append("photosData", JSON.stringify(photosData));

    // Ajouter les fichiers des photos
    data.photos.forEach((photo, index) => {
      if (photo.file instanceof File) {
        formData.append("photos", photo.file);
      }
    });
  }

  return formData;
};

/**
 * Envoie les données du formulaire à l'API
 */
export const saveRoomType = async (
  formData: FormData,
  hostingId: string,
  dbId?: string
): Promise<Response> => {
  // Construire l'URL avec l'ID de l'hébergement en paramètre de requête
  const url = `/api/hostings/roomType?hostingId=${hostingId}`;

  return fetch(url, {
    method: "POST",
    body: formData,
  });
};

/**
 * Convertit une chaîne en nombre ou null si vide
 */
export const convertToNumber = (v: string) => (v === "" ? null : Number(v));

/**
 * Constantes pour les options de sélection
 */
export const roomTypeOptions = {
  hoursOptions: Array.from({ length: 24 }, (_, i) =>
    i.toString().padStart(2, "0")
  ),

  minutesOptions: Array.from({ length: 60 }, (_, i) =>
    i.toString().padStart(2, "0")
  ),

  occupancyInputs: [
    {
      label: "Nbre max de personnes",
      placeholder: "4",
      name: "maxOccupancy",
    },
    {
      label: "Nbre max d'adultes",
      placeholder: "2",
      name: "adults",
    },
    {
      label: "Nbre max d'enfants",
      placeholder: "2",
      name: "children",
    },
    {
      label: "Nbre max de bébés",
      placeholder: "1",
      name: "infants",
    },
  ],

  equipmentOptions: [
    { label: "TV", value: "tv" },
    { label: "Wi-Fi", value: "wifi" },
    { label: "Mini-bar", value: "mini-bar" },
    { label: "Climatisation", value: "climatisation" },
    { label: "Parking", value: "parking" },
    { label: "Lave-linge", value: "lave-linge" },
    { label: "Lave-vaisselle", value: "lave-vaisselle" },
    { label: "Baignoire", value: "baignoire" },
    { label: "Douche", value: "douche" },
    { label: "Jacuzzi", value: "jacuzzi" },
    { label: "Piscine", value: "piscine" },
  ],

  options: [
    { label: "Balcon", value: "balcony" },
    { label: "Terrace", value: "terrace" },
    { label: "Jardin", value: "garden" },
    { label: "Piscine", value: "pool" },
    { label: "Jacuzzi", value: "jacuzzi" },
  ],

  supplyEquipmentOptions: [
    { label: "Machine à café", value: "coffeeMachine" },
    { label: "Playstation", value: "playstation" },
  ],

  roomTypes: [
    { label: "Suite junior", value: "juniorSuite" },
    { label: "Suite royale", value: "royalSuite" },
    { label: "Chambre", value: "room" },
    { label: "Appartement", value: "apartment" },
  ],

  regularBedTypes: [
    { label: "Lit simple", value: "single" },
    { label: "Lit double", value: "double" },
  ],

  extraBedTypes: [
    { label: "Couchage", value: "couchage" },
    { label: "Canapé lit", value: "couch" },
  ],
};
