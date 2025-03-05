import { RoomTypeFormData } from "@/types/hosting";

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

  // Ajout des champs simples
  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      if (
        key === "regularBeds" ||
        key === "extraBeds" ||
        key === "options" ||
        key === "supplyEquipment" ||
        key === "equipmentOptions"
      ) {
        formData.append(key, JSON.stringify(value));
      } else if (
        key !== "photos" &&
        key !== "photo" &&
        key !== "roomPlanPhoto"
      ) {
        formData.append(key, value.toString());
      }
    }
  });

  // Gestion de la photo principale
  if (roomPhoto instanceof File) {
    formData.append("photo", roomPhoto);
  } else if (roomPhoto === null && defaultValues?.photo) {
    formData.append("deletePhoto", "true");
  }

  // Gestion de la photo du plan
  if (roomPlanPhoto instanceof File) {
    formData.append("roomPlanPhoto", roomPlanPhoto);
  } else if (roomPlanPhoto === null && defaultValues?.roomPlanPhoto) {
    formData.append("deleteRoomPlanPhoto", "true");
  }

  // Gestion des photos additionnelles
  data.photos?.forEach((photo, index) => {
    if (photo.file instanceof File) {
      formData.append(`photos.${index}`, photo.file);
    }
    if (photo.description) {
      formData.append(`photos.${index}.description`, photo.description);
    }
    if (photo.toDelete) {
      formData.append(`photos.${index}.toDelete`, "true");
    }
  });

  return formData;
};

/**
 * Envoie les données du formulaire à l'API
 */
export const saveRoomType = async (
  formData: FormData,
  dbId?: string
): Promise<Response> => {
  const method = dbId ? "PUT" : "POST";
  const url = dbId
    ? `/api/hostings/roomType/${dbId}`
    : "/api/hostings/roomType";

  return fetch(url, {
    method,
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
