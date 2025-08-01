"use client";

import { useState, useRef } from "react";
import { useFormContext } from "react-hook-form";
import Image from "next/image";
import { Upload, Trash2 } from "lucide-react";
import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";
import Input from "@/components/Form/Input";

interface TripPhotoUploadProps {
  currentPhoto?: string | null;
}

export default function TripPhotoUpload({
  currentPhoto,
}: TripPhotoUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentPhoto || null);
  const { setValue } = useFormContext();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validation de la taille (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Erreur",
        description: "La photo est trop volumineuse (max 5MB)",
        variant: "destructive",
      });
      return;
    }

    // Validation du type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Erreur",
        description: "Le fichier doit être une image",
        variant: "destructive",
      });
      return;
    }

    // Créer un preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    setValue("photoFile", file);
    setValue("photoToRemove", false);
  };

  const handleRemove = () => {
    setPreview(null);
    setValue("photoFile", null);
    setValue("photoToRemove", true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="relative w-full h-96">
      {preview ? (
        <>
          <Image
            src={preview}
            alt="Photo du voyage"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute top-4 right-4 z-10">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRemove}
              className="bg-red-500 hover:bg-red-600"
            >
              <Trash2 size={16} className="mr-1" />
              Supprimer
            </Button>
          </div>
        </>
      ) : (
        <div className="w-full h-full bg-gray-100 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg">
          <Upload size={48} className="text-gray-400 mb-4" />
          <p className="text-gray-600 mb-4">Aucune photo sélectionnée</p>
          <Button
            variant="primary"
            onClick={() => fileInputRef.current?.click()}
          >
            Sélectionner une photo
          </Button>
        </div>
      )}

      <Input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
