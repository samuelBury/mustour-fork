"use client";

import React, { ComponentType, ReactElement } from "react";
import {
  Control,
  FieldErrors,
  UseFormRegister,
  Controller,
  FieldValues,
} from "react-hook-form";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { FieldConfig } from "../configs/types";
import { nationalities } from "@/app/constants/country";
import Flag from "@/components/Flag";
import Rating from "@/components/Form/Rating";
import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface DynamicFieldRendererProps<
  TFormData extends FieldValues = FieldValues
> {
  field: FieldConfig;
  register: UseFormRegister<TFormData>;
  control: Control<TFormData>;
  errors: FieldErrors<TFormData>;
  values: TFormData;
  setValue?: (name: string, value: unknown) => void;
  prefix?: string;
  index?: number;
  labelClasses?: { label: string };
}

/**
 * Merge className avec max-w-none pour containerOuter (ancienne fonction, gardée pour compatibilité)
 */
const mergeClassNameWithMaxWidth = (
  className?: FieldConfig["className"]
): FieldConfig["className"] => {
  return {
    ...className,
    containerOuter: className?.containerOuter || "max-w-none",
  };
};

/**
 * Merge les classes du thème avec les classes custom du field
 * Le thème est prioritaire mais les autres propriétés (content, containerOuter) sont préservées
 */
const mergeWithTheme = (
  labelClasses?: { label: string },
  fieldClassName?: FieldConfig["className"]
): FieldConfig["className"] => {
  return {
    ...fieldClassName,
    ...labelClasses, // Thème en priorité
    containerOuter: fieldClassName?.containerOuter || "max-w-none",
  };
};

/**
 * Composant qui rend un champ dynamiquement selon sa configuration
 * Respecte les bonnes pratiques : utilise les composants Form existants
 */
const DynamicFieldRenderer = <TFormData extends FieldValues = FieldValues>({
  field,
  register,
  control,
  errors,
  values,
  prefix,
  index,
  labelClasses,
}: DynamicFieldRendererProps<TFormData>) => {
  // Construction du nom complet du champ avec préfixe si nécessaire
  const fieldName =
    prefix && index !== undefined
      ? `${prefix}.${index}.${field.name}`
      : field.name;

  // Fetch des catégories fournisseurs depuis la base
  const { data: supplierCategoriesData } = useSWR(
    field.name === "category" ? "/api/admin/supplier-categories" : null,
    fetcher
  );

  // Récupération de l'erreur pour ce champ
  const getFieldError = () => {
    if (prefix && index !== undefined) {
      const prefixErrors = errors[prefix as keyof TFormData];
      if (Array.isArray(prefixErrors) && prefixErrors[index]) {
        return prefixErrors[index][field.name];
      }
    }
    return errors[field.name as keyof TFormData];
  };

  const fieldError = getFieldError();

  // Vérification de la condition d'affichage
  if (field.showWhen && field.dependsOn) {
    const dependsValue = values[field.dependsOn as keyof TFormData];
    if (!field.showWhen(dependsValue)) {
      return null;
    }
  }

  // Si le champ est caché
  if (field.hidden) {
    return null;
  }

  // Conversion de l'icône en format accepté par LabelBlock
  const getIcon = ():
    | ComponentType<{ className?: string }>
    | ReactElement
    | undefined => {
    if (!field.icon) return undefined;

    // Si c'est déjà un ReactElement valide
    if (React.isValidElement(field.icon)) {
      return field.icon as ReactElement;
    }

    // Si c'est un composant
    if (typeof field.icon === "function") {
      return field.icon as ComponentType<{ className?: string }>;
    }

    return undefined;
  };

  // Gestion des types de champs spéciaux
  switch (field.type) {
    case "select":
      // Gestion spéciale pour les pays et nationalités
      let options = field.options || [];

      if (field.name === "country" || field.name === "nationality") {
        options = nationalities(
          field.name === "country"
            ? "Sélectionner un pays"
            : "Sélectionner une nationalité",
          field.name === "country"
        ).map((nat) => ({
          label: nat.label,
          value: nat.value,
        }));
      }

      // Gestion spéciale pour les catégories fournisseurs (merge hardcodé + base)
      if (field.name === "category" && supplierCategoriesData?.categories) {
        const hardcodedOptions = field.options || [];
        const dbOptions = supplierCategoriesData.categories as Array<{
          label: string;
          value: string;
        }>;

        // Fusionner en évitant les doublons (basé sur value)
        const existingValues = new Set(hardcodedOptions.map((o) => o.value));
        const mergedOptions = [
          ...hardcodedOptions,
          ...dbOptions.filter((o) => !existingValues.has(o.value)),
        ];
        options = mergedOptions;
      }

      return (
        <LabelBlock
          label={field.label}
          error={fieldError?.message}
          icon={getIcon()}
          className={mergeWithTheme(
            labelClasses,
            field.className || { content: "bg-[#e4e4e4]" }
          )}
        >
          <Controller
            name={fieldName as never}
            control={control}
            render={({ field: controllerField }) => (
              <>
                <Select
                  value={controllerField.value || ""}
                  onChange={controllerField.onChange}
                  options={options}
                  className={
                    field.name === "country" || field.name === "nationality"
                      ? `max-w-[65%] mr-1 ${field.className?.select || ""}`
                      : field.className?.select
                  }
                />
                {(field.name === "country" || field.name === "nationality") &&
                  controllerField.value && (
                    <Flag country={controllerField.value} />
                  )}
              </>
            )}
          />
        </LabelBlock>
      );

    case "textarea":
      return (
        <div className="relative border border-gray-200 rounded flex flex-col h-full">
          <LabelBlock
            label={field.label}
            error={fieldError?.message}
            icon={getIcon()}
          />
          <textarea
            {...register(fieldName as never)}
            className="w-full bg-[#E4E4E4] min-h-[50px] resize-none focus:outline-none flex-1"
          />
        </div>
      );

    case "number":
      // Gestion spéciale pour le rating
      if (field.name === "rating") {
        return (
          <LabelBlock
            label={field.label}
            error={fieldError?.message}
            className={mergeWithTheme(labelClasses)}
          >
            <Rating<TFormData>
              name={fieldName}
              value={(values[field.name as keyof TFormData] as number) || 0}
              register={register}
            />
          </LabelBlock>
        );
      }

      return (
        <LabelBlock
          label={field.label}
          error={fieldError?.message}
          icon={getIcon()}
          className={mergeWithTheme(labelClasses, field.className)}
        >
          <Input
            type="number"
            placeholder={field.placeholder}
            {...register(fieldName as never, { valueAsNumber: true })}
          />
        </LabelBlock>
      );

    case "date":
      return (
        <LabelBlock
          label={field.label}
          error={fieldError?.message}
          icon={getIcon()}
          className={mergeWithTheme(labelClasses, field.className)}
        >
          <Input
            type="date"
            placeholder={field.placeholder}
            {...register(fieldName as never)}
          />
        </LabelBlock>
      );

    case "email":
      return (
        <LabelBlock
          label={field.label}
          error={fieldError?.message}
          icon={getIcon()}
          className={mergeWithTheme(labelClasses, field.className)}
        >
          <Input
            type="email"
            placeholder={field.placeholder}
            {...register(fieldName as never)}
          />
        </LabelBlock>
      );

    case "phone":
      return (
        <LabelBlock
          label={field.label}
          error={fieldError?.message}
          icon={getIcon()}
          className={mergeWithTheme(labelClasses, field.className)}
        >
          <Input
            type="phone"
            placeholder={field.placeholder}
            {...register(fieldName as never)}
          />
        </LabelBlock>
      );

    case "file":
      // À implémenter selon les besoins
      return null;

    case "text":
    default:
      return (
        <LabelBlock
          label={field.label}
          error={fieldError?.message}
          icon={getIcon()}
          className={mergeWithTheme(labelClasses, field.className)}
        >
          <Input
            type="text"
            placeholder={field.placeholder}
            style={
              ["firstName", "lastName", "birthPlace"].includes(field.name)
                ? { textTransform: "capitalize" }
                : undefined
            }
            {...register(fieldName as never)}
          />
        </LabelBlock>
      );
  }
};

export default DynamicFieldRenderer;
