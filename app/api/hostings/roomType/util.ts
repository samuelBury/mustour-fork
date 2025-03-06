import {
  FileData,
  RoomTypeFormData,
  RoomTypeServiceInput,
} from "@/types/hosting";
import { TO_DELETE } from "./service";

// Fonction utilitaire pour convertir les données du formulaire
export const formDataToRoomTypeInput = async (
  request: Request,
  hostingId: string,
  userId: string
): Promise<RoomTypeServiceInput> => {
  const formData = await request.formData();

  // Récupérer les données principales
  const dataJson = formData.get("data");
  if (!dataJson || typeof dataJson !== "string") {
    throw new Error("Données du formulaire manquantes");
  }

  const formDataObj: RoomTypeFormData = JSON.parse(dataJson);

  // Récupérer les photos principales
  const roomPhotoFile = formData.get("roomPhoto") as File | null;
  const deletePhoto = formData.get("deletePhoto") === "true";
  const keepPhoto = formData.get("keepPhoto") as string | null;

  const roomPlanPhotoFile = formData.get("roomPlanPhoto") as File | null;
  const deleteRoomPlanPhoto = formData.get("deleteRoomPlanPhoto") === "true";
  const keepRoomPlanPhoto = formData.get("keepRoomPlanPhoto") as string | null;

  // Déterminer les valeurs finales des photos
  let roomPhoto: File | string | null = roomPhotoFile;
  if (deletePhoto) {
    roomPhoto = TO_DELETE;
  } else if (!roomPhotoFile && keepPhoto) {
    roomPhoto = keepPhoto;
  }

  let roomPlanPhoto: File | string | null = roomPlanPhotoFile;
  if (deleteRoomPlanPhoto) {
    roomPlanPhoto = TO_DELETE;
  } else if (!roomPlanPhotoFile && keepRoomPlanPhoto) {
    roomPlanPhoto = keepRoomPlanPhoto;
  }

  // Récupérer les métadonnées des photos additionnelles
  const photosDataJson = formData.get("photosData");
  const photosData =
    photosDataJson && typeof photosDataJson === "string"
      ? JSON.parse(photosDataJson)
      : [];

  // Récupérer tous les fichiers de photos additionnelles
  // Rechercher tous les champs qui commencent par "photo_"
  const photoFiles: File[] = [];
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("photo_") && value instanceof File) {
      photoFiles.push(value);
    }
  }

  console.log(`Nombre de fichiers de photos trouvés: ${photoFiles.length}`);

  // Combiner les métadonnées et les fichiers
  const photos: FileData[] = [];

  // Traiter les photos existantes (à conserver ou supprimer)
  photosData.forEach((data: any, index: number) => {
    if (data.id) {
      // Photo existante
      photos.push({
        id: data.id,
        file: data.id, // Pour les photos existantes, on utilise l'ID comme référence
        description: data.description || "",
        toDelete: data.toDelete || false,
      });
    } else if (data.isNew) {
      // Nouvelle photo - trouver le fichier correspondant
      const fileIndex = photos.length - photosData.filter((p) => p.id).length;
      if (fileIndex >= 0 && fileIndex < photoFiles.length) {
        photos.push({
          file: photoFiles[fileIndex],
          description: data.description || "",
          toDelete: false,
        });
      }
    }
  });

  // Ajouter les fichiers qui n'ont pas été associés à des métadonnées
  // Cela peut arriver si l'utilisateur ajoute des photos après avoir supprimé d'autres
  const existingFileCount = photos.filter((p) => p.file instanceof File).length;
  if (existingFileCount < photoFiles.length) {
    for (let i = existingFileCount; i < photoFiles.length; i++) {
      photos.push({
        file: photoFiles[i],
        description: "",
        toDelete: false,
      });
    }
  }

  console.log(`Photos traitées: ${photos.length}`);

  return {
    formData: formDataObj,
    roomPhoto,
    roomPlanPhoto,
    photos,
    hostingId,
    userId,
  };
};
