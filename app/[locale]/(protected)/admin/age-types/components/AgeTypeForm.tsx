"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AgeTypeFormData,
  ageTypeSchema,
  CLIENT_TYPE_OPTIONS,
  ICON_OPTIONS,
  PARENT_ROOM_TYPES,
  ClientTypeOption,
} from "@/types/age-types";
import { createAgeType, updateAgeType } from "@/actions/age-types";
import LabelBlock from "@/components/Form/LabelBlock";
import { useEffect, useState } from "react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import { logger } from "@/utils/logger";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { iconMapping } from "@/app/fontawesome";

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
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AgeTypeFormData>({
    resolver: zodResolver(ageTypeSchema),
    defaultValues: initialData || {
      baseType: "enfant",
      label: "Enfant",
      minAge: 3,
      maxAge: 12,
      isActive: true,
      includeAgeRange: false,
      iconClass: "fa-solid fa-child",
      outsideParentRoom: false,
    },
  });

  // Observez les changements dans baseType pour mettre à jour automatiquement le libellé
  const baseType = watch("baseType");
  const includeAgeRange = watch("includeAgeRange");
  const minAge = watch("minAge");
  const maxAge = watch("maxAge");
  const baseLabel = watch("label");
  const iconClass = watch("iconClass");
  const outsideParentRoom = watch("outsideParentRoom");

  // Vérifier si baseType est dans les valeurs prédéfinies
  const isStandardBaseType = CLIENT_TYPE_OPTIONS.includes(
    baseType as ClientTypeOption
  );
  const showCustomLabel = !isStandardBaseType || baseType === "autre";

  const canBeOutsideParentRoom = PARENT_ROOM_TYPES.includes(
    baseType as (typeof PARENT_ROOM_TYPES)[number]
  );

  // Mettre à jour le libellé lorsque le type de base change
  useEffect(() => {
    // Ne mettre à jour le libellé que si on n'est pas en mode édition et que le type n'est pas "autre"
    if (isEditing || !isStandardBaseType || baseType === "autre") return;

    // Capitaliser la première lettre du type
    const capitalizedType =
      baseType.charAt(0).toUpperCase() + baseType.slice(1);
    setValue("label", capitalizedType);

    // Mettre à jour l'icône en fonction du type
    if (baseType === "adulte") {
      setValue("iconClass", "solid fa-user-tie");
    } else if (baseType === "enfant") {
      setValue("iconClass", "fa-solid fa-child");
    } else if (baseType === "adolescent") {
      setValue("iconClass", "fa-solid fa-children");
    } else if (baseType === "bébé") {
      setValue("iconClass", "fa-solid fa-baby");
    }

    setValue("outsideParentRoom", false);
  }, [baseType, setValue, isEditing, isStandardBaseType]);

  // Générer un aperçu du libellé final
  const getLabelPreview = () => {
    let label = baseLabel;

    if (includeAgeRange) {
      label += ` (${minAge}-${maxAge} ans)`;
    }

    if (canBeOutsideParentRoom && outsideParentRoom) {
      label += " - En dehors de la chambre des parents";
    }

    return label;
  };

  const onSubmit = async (data: AgeTypeFormData) => {
    setServerError(null);

    try {
      let result: { success: boolean; error?: string } = { success: false };

      if (isEditing && initialData?.id) {
        result = await updateAgeType(initialData.id, data);
      } else {
        result = await createAgeType(data);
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
          <LabelBlock label="Type de base" error={errors.baseType?.message}>
            <select
              className="w-full p-2 outline-none border-0"
              {...register("baseType")}
            >
              {CLIENT_TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
              {!isStandardBaseType && (
                <option value={baseType}>{baseType}</option>
              )}
            </select>
          </LabelBlock>
        </div>

        <div>
          <LabelBlock label="Icône" error={errors.iconClass?.message}>
            <div className="flex items-center space-x-3">
              <select
                className="w-full p-2 outline-none border-0"
                {...register("iconClass")}
              >
                {ICON_OPTIONS.map((icon) => (
                  <option key={icon.value} value={icon.value}>
                    {icon.label}
                  </option>
                ))}
              </select>
              <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">
                {iconClass && (
                  <FontAwesomeIcon
                    icon={
                      iconMapping[iconClass] || iconMapping["fa-solid fa-child"]
                    }
                    className="text-gray-700 text-lg"
                  />
                )}
              </div>
            </div>
          </LabelBlock>
        </div>

        {showCustomLabel && (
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
        )}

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

        <div className="flex items-center gap-2 mb-2">
          <Input
            type="checkbox"
            id="includeAgeRange"
            className="w-4 h-4"
            {...register("includeAgeRange")}
          />
          <label htmlFor="includeAgeRange" className="text-gray-700">
            Inclure la plage d'âge dans le libellé
          </label>
        </div>

        {canBeOutsideParentRoom && (
          <div className="flex items-center gap-2 mb-2">
            <Input
              type="checkbox"
              id="outsideParentRoom"
              className="w-4 h-4"
              {...register("outsideParentRoom")}
            />
            <label htmlFor="outsideParentRoom" className="text-gray-700">
              En dehors de la chambre des parents
            </label>
          </div>
        )}

        {/* Aperçu du libellé final */}
        <div className="bg-gray-50 p-3 rounded-md">
          <div className="text-sm text-gray-600 mb-1">
            Aperçu du libellé final:
          </div>
          <div className="font-medium flex items-center gap-2">
            {iconClass && (
              <FontAwesomeIcon
                icon={
                  iconMapping[iconClass] || iconMapping["fa-solid fa-child"]
                }
                className="text-gray-700"
              />
            )}
            <span>{getLabelPreview()}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4">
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
