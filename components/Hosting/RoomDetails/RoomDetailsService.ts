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
  const isUpdate = !!data.id;

  // Ajouter l'ID si c'est une mise à jour
  if (isUpdate) {
    formData.append("id", data.id);
  }

  // Nettoyer les sections avant de les envoyer
  const cleanedData = {
    ...data,
    // Nettoyer les sections en filtrant les lits vides
    sections:
      data.sections?.map((section) => ({
        ...section,
        regularBeds: section.regularBeds?.filter((bed) => bed.bedType) || [],
        extraBeds: section.extraBeds?.filter((bed) => bed.bedType) || [],
      })) || [],
  };

  // Convertir les données principales en JSON et les ajouter au FormData
  formData.append("data", JSON.stringify(cleanedData));

  // Gestion des photos principales
  if (roomPhoto instanceof File) {
    formData.append("roomPhoto", roomPhoto);
  } else if (roomPhoto === TO_DELETE || data.deletePhoto) {
    formData.append("deletePhoto", "true");
  } else if (typeof roomPhoto === "string" && roomPhoto) {
    // Conserver la photo existante
    formData.append("keepPhoto", roomPhoto);
  }

  if (roomPlanPhoto instanceof File) {
    formData.append("roomPlanPhoto", roomPlanPhoto);
  } else if (roomPlanPhoto === TO_DELETE || data.deleteRoomPlanPhoto) {
    formData.append("deleteRoomPlanPhoto", "true");
  } else if (typeof roomPlanPhoto === "string" && roomPlanPhoto) {
    // Conserver la photo du plan existante
    formData.append("keepRoomPlanPhoto", roomPlanPhoto);
  }

  // Gestion des lits réguliers et supplémentaires
  // Filtrer les lits vides
  if (data.regularBeds) {
    const validRegularBeds = data.regularBeds.filter((bed) => bed.bedType);
    formData.append("regularBeds", JSON.stringify(validRegularBeds));
  }

  if (data.extraBeds) {
    const validExtraBeds = data.extraBeds.filter((bed) => bed.bedType);
    formData.append("extraBeds", JSON.stringify(validExtraBeds));
  }

  // Gestion des options d'équipement
  if (data.equipmentOptions) {
    formData.append("equipmentOptions", JSON.stringify(data.equipmentOptions));
  }

  // Gestion des options génériques
  if (data.options) {
    const validOptions = data.options.filter((option) => option.label);
    formData.append("options", JSON.stringify(validOptions));
  }

  // Gestion des équipements supplémentaires
  if (data.supplyEquipment) {
    const validSupplyEquipment = data.supplyEquipment.filter(
      (equipment) => equipment.label
    );
    formData.append("supplyEquipment", JSON.stringify(validSupplyEquipment));
  }

  // Gestion des photos additionnelles
  if (data.photos && data.photos.length > 0) {
    // Filtrer les photos vides et traiter correctement les suppressions
    const photosData = data.photos.map((photo) => ({
      id: photo.dbId,
      description: photo.description || "",
      toDelete: photo.toDelete || false,
      isNew: photo.file instanceof File,
      // Ne pas inclure le fichier lui-même dans les métadonnées JSON
    }));

    // Ajouter les métadonnées de toutes les photos (y compris celles à supprimer)
    formData.append("photosData", JSON.stringify(photosData));

    // Ajouter uniquement les fichiers des nouvelles photos
    const newPhotoFiles = data.photos.filter(
      (photo) => photo.file instanceof File && !photo.toDelete
    );

    // Ajouter chaque fichier individuellement avec un index pour maintenir l'ordre
    newPhotoFiles.forEach((photo, index) => {
      if (photo.file instanceof File) {
        // Utiliser un nom unique pour chaque fichier pour éviter les conflits
        formData.append(`photo_${index}`, photo.file);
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
  let url = `/api/hostings/roomType?hostingId=${hostingId}`;
  let method = "POST";

  if (dbId) {
    url = `/api/hostings/roomType?id=${dbId}`;
    method = "PUT";
  }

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
    { label: "Lave-linge", value: "lave-linge" },
    { label: "Lave-vaisselle", value: "lave-vaisselle" },
    { label: "Baignoire", value: "baignoire" },
    { label: "Douche", value: "douche" },
    { label: "Jacuzzi", value: "jacuzzi" },
    { label: "Piscine", value: "piscine" },
    { label: "terasse", value: "terasse" },
    { label: "Balcon", value: "balcony" },
  ],

  viewOptions: [
    { value: "", label: "Veuillez sélectionner une vue" },
    { value: "mer", label: "Mer" },
    { value: "jardin", label: "Jardin" },
    { value: "piscine", label: "Piscine" },
    { value: "montagne", label: "Montagne" },
    { value: "ville", label: "Ville" },
  ],

  // options: [
  //   { label: "Balcon", value: "balcony" },
  //   { label: "terasse", value: "terasse" },
  //   { label: "Jardin", value: "garden" },
  //   { label: "Piscine", value: "pool" },
  //   { label: "Jacuzzi", value: "jacuzzi" },
  // ],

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

  // Types de sections par défaut si aucun n'existe en base
  defaultSectionTypes: [
    { label: "Chambre", value: "ROOM" },
    { label: "Salon", value: "LIVING_ROOM" },
    { label: "Cabinet", value: "OFFICE" },
  ],
};
