import { LinkedClientFormData } from "@/types/client";
import { RoomTypeFormData } from "@/types/hosting";

export const formDataToObject = async (
  request: Request
): Promise<RoomTypeFormData & { photoFile: File | null }> => {
  const input = await request.formData();

  // Créer un objet pour stocker les données
  const formData: Partial<RoomTypeFormData> & { photoFile: File | null } = {
    photoFile: null,
  };

  // Traiter les champs simples
  for (const [key, value] of input.entries()) {
    if (key === "photo" && value instanceof File) {
      formData.photoFile = value;
    } else if (
      key === "regularBeds" ||
      key === "extraBeds" ||
      key === "options" ||
      key === "supplyEquipment" ||
      key === "equipmentOptions"
    ) {
      // Traiter les objets JSON
      try {
        formData[key] = JSON.parse(value.toString());
      } catch (error) {
        console.error(`Erreur lors du parsing de ${key}:`, error);
      }
    } else if (key !== "photos" && !key.startsWith("photos.")) {
      // Traiter les champs simples
      formData[key] = value.toString();
    }
  }

  // Traiter les photos
  const photos = [];
  const photoKeys = Array.from(input.keys()).filter((key) =>
    key.startsWith("photos.")
  );

  // Regrouper les clés par index
  const photoIndexes = new Set(
    photoKeys
      .map((key) => {
        const match = key.match(/photos\.(\d+)/);
        return match ? match[1] : null;
      })
      .filter(Boolean)
  );

  // Traiter chaque photo
  for (const index of photoIndexes) {
    const photo: any = {};

    const file = input.get(`photos.${index}`);
    if (file instanceof File) {
      photo.file = file;
    }

    const description = input.get(`photos.${index}.description`);
    if (description) {
      photo.description = description.toString();
    }

    const toDelete = input.get(`photos.${index}.toDelete`);
    if (toDelete) {
      photo.toDelete = toDelete.toString() === "true";
    }

    photos.push(photo);
  }

  formData.photos = photos;

  // Vérifier si la photo doit être supprimée
  const deletePhoto = input.get("deletePhoto");
  if (deletePhoto && deletePhoto.toString() === "true") {
    formData.deletePhoto = true;
  }

  return formData as RoomTypeFormData & { photoFile: File | null };
};
