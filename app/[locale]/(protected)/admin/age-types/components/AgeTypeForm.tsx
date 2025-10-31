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
import Image from "next/image";
import Select from "@/components/Form/Select";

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
      ageUnit: "YEARS",
      isActive: true,
      isGlobalForHostings: false,
      isGlobalForFlights: false,
      includeAgeRange: false,
      iconPath: "/svgs/icons/child.svg",
      outsideParentRoom: false,
      isSingleRoom: false,
      maxAgeDeltaInMonths: undefined,
    },
  });

  // Observez les changements dans baseType pour mettre à jour automatiquement le libellé
  const baseType = watch("baseType");
  const includeAgeRange = watch("includeAgeRange");
  const minAge = watch("minAge");
  const maxAge = watch("maxAge");
  const baseLabel = watch("label");
  const iconPath = watch("iconPath");
  const outsideParentRoom = watch("outsideParentRoom");
  const ageUnit = watch("ageUnit");
  const isGlobalForHostings = watch("isGlobalForHostings");
  const isGlobalForFlights = watch("isGlobalForFlights");
  const isSingleRoom = watch("isSingleRoom") ? "true" : "false";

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
      setValue("iconPath", "/svgs/icons/adult.svg");
    } else if (baseType === "enfant") {
      setValue("iconPath", "/svgs/icons/child.svg");
    } else if (baseType === "adolescent") {
      setValue("iconPath", "/svgs/icons/child.svg");
    } else if (baseType === "bébé") {
      setValue("iconPath", "/svgs/icons/baby.svg");
      setValue("ageUnit", "MONTHS");
    }

    setValue("outsideParentRoom", false);
  }, [baseType, setValue, isEditing, isStandardBaseType]);

  // Générer un aperçu du libellé final
  const getLabelPreview = () => {
    let label = baseLabel;

    if (includeAgeRange) {
      const unitLabel = ageUnit === "MONTHS" ? "mois" : "ans";
      label += ` (${minAge}-${maxAge} ${unitLabel})`;
    }

    if (canBeOutsideParentRoom && outsideParentRoom) {
      label += " - En dehors de la chambre des parents";
    }

    if (baseType === "adulte" && isSingleRoom) {
      label += " (individuel)";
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
          <LabelBlock label="Icône" error={errors.iconPath?.message}>
            <div className="flex items-center space-x-3">
              <select
                className="w-full p-2 outline-none border-0"
                {...register("iconPath")}
              >
                {ICON_OPTIONS.map((icon) => (
                  <option key={icon.value} value={icon.value}>
                    {icon.label}
                  </option>
                ))}
              </select>
              <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">
                {iconPath && (
                  <Image
                    src={iconPath}
                    alt="Icône sélectionnée"
                    width={24}
                    height={24}
                    className="text-gray-700"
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

        <div className="grid grid-cols-3 gap-4">
          <div>
            <LabelBlock label="Âge Minimum" error={errors.minAge?.message}>
              <Input
                type="number"
                min="0"
                className="w-full p-2 outline-none"
                {...register("minAge")}
              />
            </LabelBlock>
          </div>

          <div>
            <LabelBlock label="Âge Maximum" error={errors.maxAge?.message}>
              <Input
                type="number"
                min="0"
                className="w-full p-2 outline-none"
                {...register("maxAge")}
              />
            </LabelBlock>
          </div>

          <div>
            <LabelBlock label="Unité" error={errors.ageUnit?.message}>
              <select
                className="w-full p-2 outline-none border-0"
                {...register("ageUnit")}
              >
                <option value="YEARS">Années</option>
                <option value="MONTHS">Mois</option>
              </select>
            </LabelBlock>
          </div>
        </div>

        <div>
          <LabelBlock
            label="Tolérance d'âge (en mois)"
            error={errors.maxAgeDeltaInMonths?.message}
          >
            <Input
              type="number"
              min="0"
              className="w-full p-2 outline-none"
              placeholder="Ex: 12 pour accepter 1 an de plus"
              {...register("maxAgeDeltaInMonths")}
            />
          </LabelBlock>
          <p className="text-xs text-gray-500 mt-1">
            Nombre de mois supplémentaires au-delà de l'âge maximum pour
            accepter une personne dans cette catégorie. Ex: si l'age type est
            3-12 ans et le delta est 12, on acceptera jusqu'à 13 ans.
          </p>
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

        {baseType === "adulte" && (
          <div>
            <LabelBlock
              label="Type de chambre"
              error={errors.isSingleRoom?.message}
            >
              <Select
                className="w-full p-2 outline-none border-0"
                {...register("isSingleRoom")}
                options={[
                  { value: "false", label: "Chambre double" },
                  { value: "true", label: "Chambre individuelle" },
                ]}
              />
            </LabelBlock>
          </div>
        )}

        {/* Aperçu du libellé final */}
        <div className="bg-gray-50 p-3 rounded-md">
          <div className="text-sm text-gray-600 mb-1">
            Aperçu du libellé final:
          </div>
          <div className="font-medium flex items-center gap-2">
            {iconPath && (
              <Image
                src={iconPath}
                alt="Icône"
                width={20}
                height={20}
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

        {/* Section Associations Globales */}
        <div className="border-t pt-4 mt-4">
          <h3 className="text-sm font-medium text-gray-900 mb-3">
            Associations automatiques
          </h3>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Input
                type="checkbox"
                id="isGlobalForHostings"
                className="w-4 h-4"
                {...register("isGlobalForHostings")}
              />
              <label htmlFor="isGlobalForHostings" className="text-gray-700">
                Associer automatiquement à tous les hébergements (existants et
                futurs)
              </label>
            </div>

            <div className="flex items-center gap-2">
              <Input
                type="checkbox"
                id="isGlobalForFlights"
                className="w-4 h-4"
                {...register("isGlobalForFlights")}
              />
              <label htmlFor="isGlobalForFlights" className="text-gray-700">
                Associer automatiquement à tous les vols (existants et futurs)
              </label>
            </div>

            {(isGlobalForHostings || isGlobalForFlights) && (
              <div className="bg-blue-50 p-3 rounded-md text-sm text-blue-700 mt-2">
                <p className="font-medium">Note:</p>
                <p>
                  Les associations globales s'appliqueront automatiquement aux
                  éléments créés dans le futur.
                </p>
              </div>
            )}
          </div>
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
