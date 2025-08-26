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
import Select from "./Select";
import Button from "@/components/Button";
import { contactOptions as contactOptionsDefault } from "@/app/constants/hosting";
import Image from "next/image";
import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/utils/request";
import PersonnelContactModal from "./PersonnelContactModal";

interface PersonnelField {
  name: string;
  role: string;
  email?: string;
  phone?: string;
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
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    fieldIndex: number | null;
  }>({
    isOpen: false,
    fieldIndex: null
  });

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
      email: "",
      phone: "",
      toDelete: false,
    });
    // Ouvrir la modal pour le nouveau personnel
    const newIndex = fields.length; // Le nouvel index sera à la fin
    setTimeout(() => {
      setModalState({ isOpen: true, fieldIndex: newIndex });
    }, 100);
  };

  const handleRemoveField = (realIndex: number) => {
    const field = fields[realIndex];

    if (!field.dbId) {
      // Si aucun dbId, on supprime complètement
      remove(realIndex);
    } else {
      // Sinon, on marque toDelete = true
      update(realIndex, { ...field, toDelete: true });
    }
  };

  const toggleCollapse = () => setIsCollapsed((prev) => !prev);

  const handleOpenContactModal = (index: number) => {
    setModalState({ isOpen: true, fieldIndex: index });
  };

  const handleCloseContactModal = () => {
    setModalState({ isOpen: false, fieldIndex: null });
    console.log("Modal closed")
  };

  const handleSaveContact = (data: { name: string; email?: string; phone?: string }) => {
    if (modalState.fieldIndex !== null) {
      const field = fields[modalState.fieldIndex];
      console.log("Saving contact for field:", field, "with data:", data);
      // Mettre à jour le field avec toutes les données
      update(modalState.fieldIndex, {
        ...field,
        name: data.name,
        email: data.email || "",
        phone: data.phone || ""
      });
    }
    handleCloseContactModal();
  };

  const handleCancelContact = () => {
    handleCloseContactModal();
  };

  const renderPersonnelContent = (field: PersonnelField, realIndex: number) => {
    return (
      <div className="flex gap-2 items-center w-full">
        <Controller
          control={control}
          name={`${name}.${realIndex}.role`}
          defaultValue={field.role}
          render={({ field: controllerField }) => (
            <Select
              {...controllerField}
              options={contactOptions}
              className="p-2"
              disabled={isLoading}
            />
          )}
        />
        <div className="flex-1">
          {field.name ? (
            <div 
              className="px-3 cursor-pointer hover:bg-gray-50 rounded"
              onClick={() => handleOpenContactModal(realIndex)}
            >
              <span className="font-medium text-blue-600 hover:text-blue-800">{field.name}</span>
             
            </div>
          ) : (
            <div 
              className="px-3 text-gray-400 italic cursor-pointer hover:bg-gray-50 rounded"
              onClick={() => handleOpenContactModal(realIndex)}
            >
              Cliquez ici pour ajouter les coordonnées
            </div>
          )}
        </div>
      </div>
    );
  };



  if (shouldShowPlaceholder) {
    return (
      <div className={twMerge("space-y-2", className?.container)}>
        <div
          key="initial"
          className={twMerge("flex items-center gap-2", className?.content)}
        >
          <div className="flex w-full">
            <LabelBlock
              className={{
                label: formColor,
                containerOuter: "w-full",
              }}
              label="Personnels"
              error={errors?.[name]?.[0]?.name?.message}
              icon={User}
            >
              <div className="flex items-center justify-between w-full">
                <div className="flex-1 py-3 px-2 text-gray-400 italic">
                  Aucun personnel ajouté. Cliquez sur + pour ajouter.
                </div>
              </div>
            </LabelBlock>
          </div>

          <Image
            src="/svgs/icons/plus.svg"
            alt="Ajouter personnel"
            width={20}
            height={20}
            className="cursor-pointer"
            onClick={handleAddField}
          />
        </div>
      </div>
    );
  }

  // Déterminer les indices à afficher
  const indicesToShow = isCollapsed && visibleIndices.length > 1 
    ? [visibleIndices[0]] // Si collapsed, montrer seulement le premier
    : visibleIndices; // Sinon montrer tous

  return (
    <div className={twMerge("space-y-2", className?.container)}>
      {indicesToShow.map((realIndex,) => {
        const field = fields[realIndex];
        const actualIdx = visibleIndices.indexOf(realIndex);
        const isFirst = actualIdx === 0;

        return (
          <div
            key={field.id || `field-${realIndex}`}
            className={twMerge(
              "flex items-center gap-2",
              !isFirst && !isCollapsed && "pl-8",
              className?.content
            )}
          >
            {isFirst && visibleIndices.length > 1 && (
              <Button
                type="button"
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
                error={errors?.[name]?.[realIndex]?.role?.message}
                icon={User}
              >
                {renderPersonnelContent(field, realIndex)}
              </LabelBlock>
            </div>

            {/* Hidden inputs for form data */}
            <Controller
              control={control}
              name={`${name}.${realIndex}.name`}
              defaultValue={field.name}
              render={({ field: { value } }) => (
                <input type="hidden" value={value || ""} {...register(`${name}.${realIndex}.name`)} />
              )}
            />
            <Controller
              control={control}
              name={`${name}.${realIndex}.email`}
              defaultValue={field.email}
              render={({ field: { value } }) => (
                <input type="hidden" value={value || ""} {...register(`${name}.${realIndex}.email`)} />
              )}
            />
            <Controller
              control={control}
              name={`${name}.${realIndex}.phone`}
              defaultValue={field.phone}
              render={({ field: { value } }) => (
                <input type="hidden" value={value || ""} {...register(`${name}.${realIndex}.phone`)} />
              )}
            />
            <input type="hidden" {...register(`${name}.${realIndex}.dbId`)}  />
            <input type="hidden" {...register(`${name}.${realIndex}.toDelete`)} />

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

            {isFirst && (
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
            )}
          </div>
        );
      })}

      {errors?.[name]?.message && (
        <span className="text-red-500 text-sm">{errors[name].message}</span>
      )}

      {modalState.isOpen && modalState.fieldIndex !== null && (
        <PersonnelContactModal
          isOpen={modalState.isOpen}
          onClose={handleCancelContact}
          onSave={handleSaveContact}
          initialData={{
            name: fields[modalState.fieldIndex]?.name || "",
            email: fields[modalState.fieldIndex]?.email || "",
            phone: fields[modalState.fieldIndex]?.phone || ""
          }}
        />
      )}
    </div>
  );
}

export default PersonnelFields;