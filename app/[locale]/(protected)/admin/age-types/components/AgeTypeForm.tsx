"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AgeTypeFormData, ageTypeSchema } from "@/types/age-types";
import { createAgeType, updateAgeType } from "@/actions/age-types/age-types";
import LabelBlock from "@/components/Form/LabelBlock";
import { useState } from "react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import { logger } from "@/utils/logger";
interface AgeTypeFormProps {
  initialData: AgeTypeFormData | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AgeTypeForm({
  initialData,
  onClose,
  onSuccess,
}: AgeTypeFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const isEditing = !!initialData?.id;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AgeTypeFormData>({
    resolver: zodResolver(ageTypeSchema),
    defaultValues: initialData || {
      label: "",
      minAge: 0,
      maxAge: 18,
      isActive: true,
    },
  });

  const onSubmit = async (data: AgeTypeFormData) => {
    setServerError(null);

    try {
      let result: { success: boolean; error?: string } = { success: false };

      if (isEditing && initialData?.id) {
        result = await updateAgeType(initialData.id, {
          label: data.label,
          minAge: data.minAge,
          maxAge: data.maxAge,
          isActive: data.isActive,
        });
      } else {
        result = await createAgeType({
          label: data.label,
          minAge: data.minAge,
          maxAge: data.maxAge,
          isActive: data.isActive,
        });
      }

      if (result.success) {
        onSuccess();
      } else {
        setServerError(result.error || "Une erreur est survenue");
      }
    } catch (error) {
      setServerError("Une erreur inattendue est survenue");
      logger({ message: "Failed to create age type", context: error }).error();
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-4">
        {isEditing ? "Modifier" : "Ajouter"} un Type d'Âge
      </h2>

      {serverError && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <LabelBlock label="Libellé" error={errors.label?.message}>
            <Input
              type="text"
              className="w-full p-2 outline-none"
              placeholder="Ex: Enfant, Adolescent, Adulte..."
              {...register("label")}
            />
          </LabelBlock>
        </div>

        <div className="flex gap-4">
          <div className="flex-1">
            <LabelBlock label="Âge Minimum" error={errors.minAge?.message}>
              <Input
                type="number"
                min="0"
                className="w-full p-2 outline-none"
                {...register("minAge")}
              />
            </LabelBlock>
          </div>

          <div className="flex-1">
            <LabelBlock label="Âge Maximum" error={errors.maxAge?.message}>
              <Input
                type="number"
                min="0"
                className="w-full p-2 outline-none"
                {...register("maxAge")}
              />
            </LabelBlock>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Input
            type="checkbox"
            id="isActive"
            className="w-4 h-4"
            {...register("isActive")}
          />
          <label htmlFor="isActive" className="text-gray-700">
            Actif
          </label>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-100 transition-colors"
          >
            Annuler
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 bg-teal-700 text-white rounded-md hover:bg-teal-800 transition-colors disabled:opacity-50"
          >
            {isSubmitting
              ? "Traitement..."
              : isEditing
              ? "Mettre à jour"
              : "Créer"}
          </Button>
        </div>
      </form>
    </div>
  );
}
