// firebaseStorageUtil.ts

// Importation des fonctions nécessaires depuis le SDK Firebase
import { initializeApp } from "firebase/app";
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import env from "@/lib/env";
import { logger } from "./logger";

// Configuration Firebase (remplacez ces valeurs par vos propres informations)
const firebaseConfig = {
  apiKey: env.FIREBASE_API_KEY,
  authDomain: env.FIREBASE_AUTH_DOMAIN,
  projectId: env.FIREBASE_PROJECT_ID,
  storageBucket: env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID,
  appId: env.FIREBASE_APP_ID,
};

// Initialisation de l'application Firebase
const app = initializeApp(firebaseConfig);
// Récupération de l'instance de Firebase Storage
const storage = getStorage(app);

/**
 * Upload d'un fichier avec retry logic en cas de timeout
 * @param file Le fichier à uploader
 * @param path Chemin de destination
 * @param maxRetries Nombre maximum de tentatives
 * @param timeoutMs Timeout en millisecondes
 * @returns L'URL de téléchargement du fichier uploadé
 */
async function uploadWithRetry(
  file: File,
  path: string,
  maxRetries = 2,
  timeoutMs = 30000
): Promise<string> {
  for (let i = 0; i <= maxRetries; i++) {
    try {
      const storageRef = ref(storage, path);

      // Create a promise that will reject after timeout
      const uploadPromise = (async () => {
        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);
        return downloadURL;
      })();

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error('Upload timeout'));
        }, timeoutMs);
      });

      // Race between upload and timeout
      const downloadURL = await Promise.race([uploadPromise, timeoutPromise]);
      return downloadURL;
    } catch (error) {
      const isLastRetry = i === maxRetries;
      const errorObj = error as { code?: number; name?: string; message?: string };
      const isTimeoutError =
        errorObj.code === 23 ||
        errorObj.name === 'AbortError' ||
        errorObj.message === 'Upload timeout';

      if (!isLastRetry && isTimeoutError) {
        logger({
          message: `Upload timeout, retrying (attempt ${i + 1}/${maxRetries})...`,
          context: { path, fileName: file.name, error },
        }).warn();
        // Wait a bit before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
        continue;
      }

      logger({
        message: "Error upload file to firebase storage",
        context: error,
      }).error();
      throw error;
    }
  }
  throw new Error('Upload failed after all retries');
}

/**
 * Upload d'un fichier sur Firebase Storage.
 * @param file Le fichier à uploader (de type File)
 * @param path Chemin de destination dans le bucket de stockage
 * @returns L'URL de téléchargement du fichier uploadé
 */
export const uploadFile = async (file: File, path: string): Promise<string> => {
  return await uploadWithRetry(file, path);
};

/**
 * Récupération de l'URL de téléchargement d'un fichier stocké.
 * @param path Chemin du fichier dans le bucket de stockage
 * @returns L'URL de téléchargement du fichier
 */
export const getFileURL = async (path: string): Promise<string> => {
  const storageRef = ref(storage, path);
  try {
    const downloadURL = await getDownloadURL(storageRef);
    return downloadURL;
  } catch (error) {
    logger({
      message: "Error get file url from firebase storage",
      context: error,
    }).error();
    throw error;
  }
};

/**
 * Suppression d'un fichier depuis Firebase Storage.
 * @param path Chemin du fichier dans le bucket de stockage
 */
export const deleteFile = async (path: string): Promise<void> => {
  const storageRef = ref(storage, path);
  try {
    await deleteObject(storageRef);
  } catch (error) {
    logger({
      message: "Error delete file from firebase storage",
      context: error,
    }).error();
    throw error;
  }
};
