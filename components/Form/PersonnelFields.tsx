import React, { useState } from "react";
import { Trash2, User, ChevronDown, ChevronRight } from "lucide-react";
import {
  Control,
  Controller,
  UseFormRegister,
  useFieldArray,
} from "react-hook-form";
import { twMerge } from "tailwind-merge";
import LabelBlock from "./LabelBlock";
import Input from "./Input";
import Select from "./Select";
import Button from "@/components/Button";
import { contactOptions as contactOptionsDefault } from "@/app/constants/hosting";
import Image from "next/image";
import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/utils/request";

interface PersonnelField {
  name: string;
  role: string;
  id?: string;
  dbId?: string;
  toDelete?: boolean;
}

interface PersonnelFieldsProps {
  control: Control<any>;
  register: UseFormRegister<any>;
  errors?: any;
  name: string;
  className?: {
    container?: string;
    label?: string;
    content?: string;
    addField?: string;
    inputContainer?: string;
    contentContainer?: string;
  };
}

const formColor = "bg-secondary after:bg-secondary";

function PersonnelFields({
  control,
  register,
  errors,
  name,
  className,
}: PersonnelFieldsProps) {
  const [isCollapsed, setIsCollapsed] = useState(true);

  // Charger les types de métiers avec SWR
  const { data: jobTypesData, isLoading } = useSWR(
    "/api/settings/personnel-job-types",
    fetcher,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
    }
  );

  const contactOptions = [
    ...contactOptionsDefault,
    ...(jobTypesData?.jobTypes || []).map(
      (jobType: { id: string; key: string }) => ({
        label: jobType.key,
        value: jobType.id,
      })
    ),
  ];

  const { fields, append, remove, update } = useFieldArray<{
    [key: string]: PersonnelField[];
  }>({
    control,
    name,
  });

  /**
   * visibleIndices contient les indices (dans `fields`) des entrées
   * dont `toDelete !== true`, dans l'ordre.
   */
  const visibleIndices: number[] = fields.reduce<number[]>((acc, field, i) => {
    if (!field.toDelete) {
      acc.push(i);
    }
    return acc;
  }, []);

  /**
   * Si aucun champ n'est visible, on affiche un champ "placeholder" à l'index 0
   */
  const shouldShowPlaceholder = visibleIndices.length === 0;

  const handleAddField = () => {
    append({
      name: "",
      role: contactOptions[0]?.value || "",
      toDelete: false,
    });
    setIsCollapsed(false);
  };

  const handleRemoveField = (realIndex: number) => {
    // Avant de supprimer, on regarde si c'est le dernier champ visible
    const isLastVisible =
      visibleIndices.length === 1 && visibleIndices[0] === realIndex;

    // Récupération du champ “réel” dans fields
    const field = fields[realIndex];

    if (!field.dbId) {
      // Si aucun dbId, on supprime complètement
      remove(realIndex);
    } else {
      // Sinon, on marque toDelete = true
      update(realIndex, { ...field, toDelete: true });
    }

    // S’il s’agissait du dernier champ visible, on ajoute un champ vide
    if (isLastVisible) {
      append({
        name: "",
        role: contactOptions[0]?.value || "",
        toDelete: false,
      });
    }
  };

  const toggleCollapse = () => setIsCollapsed((prev) => !prev);

  return (
    <div className={twMerge("space-y-2", className?.container)}>
      {/* ─────────────── PREMIER CHAMP (ou placeholder) ─────────────── */}
      {shouldShowPlaceholder ? (
        // Si aucun champ visible, on affiche un “placeholder” toujours à l’index 0
        <div
          key="initial"
          className={twMerge("flex items-center gap-2", className?.content)}
        >
          {/* Si plus d’un champ (auparavant), on pourra dérouler/plier */}
          {visibleIndices.length > 1 && (
            <Button
              onClick={toggleCollapse}
              variant="transparent"
              size="sm"
              className="p-1 hover:bg-gray-100 rounded self-center"
              icon={isCollapsed ? ChevronRight : ChevronDown}
            />
          )}

          <div className="flex w-full">
            <LabelBlock
              className={{
                label: formColor,
                containerOuter: "w-full",
              }}
              label="Personnels"
              error={
                errors?.[name]?.[0]?.name?.message ||
                errors?.[name]?.[0]?.role?.message
              }
              icon={User}
            >
              <div className="flex gap-2">
                {/* Note : on se “branche” toujours sur le .0, même si ce champ n’existe
                     pas encore dans fields (c’est un “placeholder”). */}
                <Controller
                  control={control}
                  name={`${name}.0.role`}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={contactOptions}
                      className="w-1/2 p-3 outline-none"
                      disabled={isLoading}
                    />
                  )}
                />
                <Input
                  {...register(`${name}.0.name`)}
                  type="text"
                  className="w-1/2 outline-none"
                  placeholder="Nom complet"
                />
              </div>
            </LabelBlock>
          </div>

          <input type="hidden" {...register(`${name}.0.dbId`)} />
          <input type="hidden" {...register(`${name}.0.toDelete`)} />

          <Button
            type="button"
            onClick={() => handleRemoveField(0)}
            variant="transparent"
            size="sm"
            className="text-red-500 hover:text-red-700 p-2"
            icon={Trash2}
          />

          <Image
            src="/svgs/icons/plus.svg"
            alt="Ajouter personnel"
            width={20}
            height={20}
            className="cursor-pointer"
            onClick={handleAddField}
          />
        </div>
      ) : (
        // Un champ visible existe : on l'affiche
        (() => {
          const realIndex = visibleIndices[0];
          const field = fields[realIndex];

          return (
            <div
              key={field.id ?? `field-${realIndex}`}
              className={twMerge("flex items-center gap-2", className?.content)}
            >
              {visibleIndices.length > 1 && (
                <Button
                  onClick={toggleCollapse}
                  variant="transparent"
                  size="sm"
                  className="p-1 hover:bg-gray-100 rounded self-center"
                  icon={isCollapsed ? ChevronRight : ChevronDown}
                />
              )}

              <div className="flex w-full">
                <LabelBlock
                  className={{
                    label: formColor,
                    containerOuter: "w-full",
                  }}
                  label="Personnels"
                  error={
                    errors?.[name]?.[realIndex]?.name?.message ||
                    errors?.[name]?.[realIndex]?.role?.message
                  }
                  icon={User}
                >
                  <div className="flex gap-2">
                    <Controller
                      control={control}
                      name={`${name}.${realIndex}.role`}
                      render={({ field: controllerField }) => (
                        <Select
                          {...controllerField}
                          options={contactOptions}
                          className="w-1/2 p-3 outline-none"
                          disabled={isLoading}
                        />
                      )}
                    />
                    <Input
                      {...register(`${name}.${realIndex}.name`)}
                      type="text"
                      className="w-1/2 outline-none"
                      placeholder="Nom complet"
                      defaultValue={field.name}
                    />
                  </div>
                </LabelBlock>
              </div>

              <input type="hidden" {...register(`${name}.${realIndex}.dbId`)} />
              <input
                type="hidden"
                {...register(`${name}.${realIndex}.toDelete`)}
              />

              <Button
                type="button"
                onClick={() => handleRemoveField(realIndex)}
                variant="transparent"
                size="sm"
                className="text-red-500 hover:text-red-700 p-2"
                icon={Trash2}
              />

              <Image
                src="/svgs/icons/plus.svg"
                alt="Ajouter personnel"
                width={20}
                height={20}
                className="cursor-pointer"
                onClick={handleAddField}
              />

              <Link
                href="/admin/personnel-job-types"
                target="_blank"
                className="flex-shrink-0 p-1 hover:bg-gray-100 rounded transition-colors"
                title="Gérer les types de métiers"
              >
                <Image
                  src="/svgs/icons/creation2.svg"
                  alt="Gérer les types de métiers"
                  width={20}
                  height={20}
                  className="w-5 h-5"
                />
              </Link>
            </div>
          );
        })()
      )}

      {/* ─────────────── CHAMPS SUIVANTS (si déplié) ─────────────── */}
      {!isCollapsed &&
        visibleIndices.slice(1).map((realIndex) => {
          const field = fields[realIndex];

          return (
            <div
              key={field.id ?? `field-${realIndex}`}
              className={twMerge(
                "flex items-center gap-2 pl-8",
                className?.content
              )}
            >
              <div className="flex w-full">
                <LabelBlock
                  className={{
                    label: formColor,
                    containerOuter: "w-full",
                  }}
                  label="Personnels"
                  error={
                    errors?.[name]?.[realIndex]?.name?.message ||
                    errors?.[name]?.[realIndex]?.role?.message
                  }
                  icon={User}
                >
                  <div className="flex gap-2">
                    <Controller
                      control={control}
                      name={`${name}.${realIndex}.role`}
                      render={({ field: controllerField }) => (
                        <Select
                          {...controllerField}
                          options={contactOptions}
                          className="w-1/2 p-3 outline-none"
                          disabled={isLoading}
                        />
                      )}
                    />
                    <Input
                      {...register(`${name}.${realIndex}.name`)}
                      type="text"
                      className="w-1/2 outline-none"
                      placeholder="Nom complet"
                      defaultValue={field.name}
                    />
                  </div>
                </LabelBlock>
              </div>

              <input type="hidden" {...register(`${name}.${realIndex}.dbId`)} />
              <input
                type="hidden"
                {...register(`${name}.${realIndex}.toDelete`)}
              />

              <Button
                type="button"
                onClick={() => handleRemoveField(realIndex)}
                variant="transparent"
                size="sm"
                className="text-red-500 hover:text-red-700 p-2"
                icon={Trash2}
              />

              <Image
                src="/svgs/icons/plus.svg"
                alt="Ajouter personnel"
                width={20}
                height={20}
                className="cursor-pointer"
                onClick={handleAddField}
              />
            </div>
          );
        })}

      {errors?.[name]?.message && (
        <span className="text-red-500 text-sm">{errors[name].message}</span>
      )}
    </div>
  );
}

export default PersonnelFields;
