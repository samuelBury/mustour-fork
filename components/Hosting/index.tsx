"use client";

import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Rating from "@/components/Form/Rating";
import { Upload, Camera } from "lucide-react";
import Image from "next/image";
import { hebergementSchema, type HebergementFormData } from "@/types/hosting";
import GlobalInfo from "./GlobalInfo";
import Button from "@/components/Button";

const Hebergement = () => {
  const [hotelImage, setHotelImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<HebergementFormData>({
    resolver: zodResolver(hebergementSchema),
    defaultValues: {
      rating: 5,
    },
  });

  const ratingValue = watch("rating");

  const values = watch();

  const onSubmit = (data: HebergementFormData) => {
    console.log(data);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setHotelImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit, (errors) => {
        console.log(errors);
      })}
      className="flex flex-col gap-6"
    >
      <div className="relative w-full h-[300px] bg-sky-100 rounded-md overflow-hidden">
        {hotelImage ? (
          <>
            <Image
              src={hotelImage}
              alt="Image de l'hôtel"
              fill
              className="object-cover"
            />
            <button
              type="button"
              onClick={triggerFileInput}
              className="absolute bottom-4 right-4 bg-white p-2 rounded-full shadow-md z-20"
            >
              <Camera className="w-5 h-5" />
            </button>
          </>
        ) : (
          <div className="absolute top-0 left-0 w-full h-full flex flex-col items-center justify-center">
            <p className="text-lg text-gray-500 mb-4">
              Aucune image sélectionnée
            </p>
            <button
              type="button"
              onClick={triggerFileInput}
              className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2"
            >
              <Upload className="w-5 h-5" />
              Télécharger une image
            </button>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center z-10">
          <h1 className="text-4xl font-bold text-white drop-shadow-lg">
            {values.title}
          </h1>
          <div className="mt-2 flex justify-center">
            <Rating name="rating" value={ratingValue} register={register} />
          </div>
        </div>
      </div>
      <GlobalInfo register={register} errors={errors} />
      <div className="flex justify-end mt-4">
        <Button
          type="submit"
          variant="primary"
          className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>
    </form>
  );
};

export default Hebergement;
