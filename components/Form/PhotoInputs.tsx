import { useState, useRef } from "react";
import { UseFormRegister, FieldValues } from "react-hook-form";
import { twMerge } from "tailwind-merge";
import Image from "next/image";
import { Trash } from "lucide-react";

interface PhotoItem {
  file: File | string | null;
  id?: string;
  toDelete?: boolean;
  description?: string;
}

interface ClassNames {
  container?: string;
  photoItem?: string;
  imageContainer?: string;
  input?: string;
  removeButton?: string;
  addButtonContainer?: string;
  addButton?: string;
  fileInput?: string;
}

interface PhotosInputProps {
  photos: PhotoItem[];
  onAddPhoto: (file: File) => void;
  removePhoto: (index: number) => void;
  register: UseFormRegister<FieldValues>;
  classnames?: ClassNames;
}

function PhotosInput({
  photos,
  onAddPhoto,
  removePhoto,
  register,
  classnames = {},
}: PhotosInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setProgress(0);
    setError(null);

    // Traiter les fichiers par lots pour éviter les problèmes de performance
    const batchSize = 5; // Traiter 5 fichiers à la fois
    const totalFiles = files.length;
    let processedFiles = 0;
    let errorCount = 0;

    for (let i = 0; i < totalFiles; i += batchSize) {
      const batch = Array.from(files).slice(i, i + batchSize);

      // Traiter chaque fichier du lot
      await Promise.all(
        batch.map(async (file) => {
          // Vérifier la taille du fichier (max 5MB)
          if (file.size > 5 * 1024 * 1024) {
            errorCount++;
            console.warn(
              `Le fichier ${file.name} est trop volumineux (max 5MB)`
            );
            return;
          }

          // Ajouter le fichier
          onAddPhoto(file);
        })
      );

      // Mettre à jour la progression
      processedFiles += batch.length;
      setProgress(Math.round((processedFiles / totalFiles) * 100));
    }

    if (errorCount > 0) {
      setError(
        errorCount === 1
          ? "1 fichier ignoré car trop volumineux (max 5MB)"
          : `${errorCount} fichiers ignorés car trop volumineux (max 5MB)`
      );
    }

    setIsUploading(false);
    // Réinitialiser l'input pour permettre de sélectionner à nouveau les mêmes fichiers
    e.target.value = "";
  };

  const handleRemovePhoto = (index: number) => {
    removePhoto(index);
  };

  // Filtrer les photos supprimées
  const visiblePhotos = photos.filter((photo) => !photo.toDelete);

  return (
    <div
      className={twMerge(
        "flex flex-col items-center gap-4",
        classnames.container
      )}
    >
      {/* Bouton Ajouter au-dessus */}
      <div
        className={twMerge(
          "flex justify-center w-full",
          classnames.addButtonContainer
        )}
      >
        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className={twMerge(
            "px-4 py-2 bg-blue-500 text-white rounded-md shadow-md hover:bg-blue-600 transition-colors",
            isUploading ? "opacity-50 cursor-not-allowed" : "",
            classnames.addButton
          )}
        >
          {isUploading ? `Chargement... ${progress}%` : "+ Ajouter des photos"}
        </button>
        <input
          type="file"
          ref={fileInputRef}
          multiple
          accept="image/*"
          onChange={handleFileChange}
          className={twMerge("hidden", classnames.fileInput)}
        />
      </div>

      {/* Message d'erreur */}
      {error && (
        <div className="w-full max-w-md bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded mb-2">
          {error}
        </div>
      )}

      {/* Affichage de la progression pendant le chargement */}
      {isUploading && (
        <div className="w-full max-w-md bg-gray-200 rounded-full h-2.5 mb-4">
          <div
            className="bg-blue-600 h-2.5 rounded-full"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      )}

      {/* Wrapper pour éviter l'élargissement infini et bien gérer le scroll */}
      <div className="relative w-full lg:max-w-[1500px] md:max-w-[1000px] sm:max-w-[800px] max-w-[200px] overflow-hidden">
        <div
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth w-full"
          style={{
            scrollPaddingLeft: "1rem", // Permet d'avoir un léger padding au début du scroll
          }}
        >
          {visiblePhotos.map((photo, index) => {
            if (!photo.file) return null;

            const imageUrl =
              typeof photo.file === "string"
                ? photo.file
                : URL.createObjectURL(photo.file);

            return (
              <div
                key={photo.id || index}
                className={twMerge(
                  "min-w-[200px] flex-shrink-0 text-center snap-start",
                  classnames.photoItem
                )}
              >
                <div
                  className={twMerge(
                    "relative w-full h-48",
                    classnames.imageContainer
                  )}
                >
                  <Image
                    src={imageUrl}
                    alt="Aperçu"
                    fill
                    className="object-cover"
                  />
                </div>

                <input
                  type="text"
                  placeholder="Description"
                  {...register(`photos.${index}.description`)}
                  className={twMerge(
                    "mt-2 w-full border rounded px-2 py-1",
                    classnames.input
                  )}
                />

                <button
                  type="button"
                  onClick={() => handleRemovePhoto(index)}
                  className={twMerge(
                    "mt-2 bg-transparent border-none cursor-pointer text-red-500",
                    classnames.removeButton
                  )}
                >
                  <Trash size={20} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default PhotosInput;
