import React, { useRef } from "react";
import Image from "next/image";
import { Trash } from "lucide-react";
import { FieldValues, UseFormRegister } from "react-hook-form";
import { twMerge } from "tailwind-merge";

interface PhotoItem {
  file: File | string | null;
  id: string;
  toDelete: boolean;
  description: string;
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      // Itère sur tous les fichiers sélectionnés et les ajoute
      Array.from(files).forEach((file) => {
        onAddPhoto(file);
      });
    }
    e.target.value = "";
  };

  const handleRemovePhoto = (index: number) => {
    removePhoto(index);
  };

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
          "flex justify-center",
          classnames.addButtonContainer
        )}
      >
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className={twMerge(
            "px-4 py-2 bg-blue-500 text-white rounded-md shadow-md",
            classnames.addButton
          )}
        >
          + Ajouter une photo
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

      {/* Wrapper pour éviter l'élargissement infini et bien gérer le scroll */}
      <div className="relative w-full lg:max-w-[1500px] md:max-w-[1000px] sm:max-w-[800px] max-w-[200px] overflow-hidden">
        <div
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth w-full"
          style={{
            scrollPaddingLeft: "1rem", // Permet d'avoir un léger padding au début du scroll
          }}
        >
          {photos.map((photo, index) => {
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
