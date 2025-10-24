"use client";

import { useState } from "react";
import {
  useFieldArray,
  useForm,
  UseFormRegister,
  UseFormWatch,
  UseFormSetValue,
  Control,
  FieldErrors,
  Controller,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { linkedClientSchema } from "@/types/client";
import { Modal } from "@/components/ui/Modal";
import EntityPersonalInformation from "./EntityPersonalInformation";
import EntityContactInformation from "./EntityContactInformation";
import Select from "@/components/Form/Select";
import LabelBlock from "@/components/Form/LabelBlock";
import { logger } from "@/utils/logger";
import { TO_DELETE } from "@/app/constants/client";
import { Settings } from "lucide-react";
import Link from "next/link";
import { buildReference } from "@/lib/reference";
import Image from "next/image";
import { LinkedEntity, LinkedEntitiesListProps } from "../configs/commonTypes";
import { useClientRelationTypes } from "@/hooks/clients/useClientRelationTypes";
import { getEntityFieldConfig } from "../configs/entityFieldsConfig";
import { EntityType } from "@/components/EntitySheet/configs/types";
import { getEntityTheme, getSectionLabelClasses } from "../configs/themes";

/**
 * Composant générique pour gérer une liste d'entités liées (clients adjoints, contacts, etc.)
 * Suit les principes SOLID:
 * - Single Responsibility: Gère uniquement la liste d'entités liées
 * - Open/Closed: Configurable via props, pas besoin de modification pour nouvelle entité
 * - Liskov Substitution: Peut remplacer LinkedClients sans casser le code
 * - Interface Segregation: Props minimales et ciblées
 * - Dependency Inversion: Dépend des abstractions (config) pas des implémentations
 */
export function LinkedEntitiesList<TFormData extends Record<string, unknown>>({
  removeEntity,
  control,
  setValue,
  config,
  currentEntityId,
  onDeleteDocument,
  userRole,
  isModalOpen,
  setIsModalOpen,
  companies = [],
}: LinkedEntitiesListProps<TFormData>) {
  const [existingEntity, setExistingEntity] = useState<LinkedEntity | null>(
    null
  );
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [photo, setPhoto] = useState<File | typeof TO_DELETE | string | null>(
    existingEntity?.photo || null
  );

  // useFieldArray pour gérer la liste dynamique d'entités
  const { fields, append, remove, update } = useFieldArray({
    control,
    name: config.fieldArrayName as never,
  });

  // Form pour l'entité en cours d'édition/ajout
  const {
    register: registerEntity,
    handleSubmit: handleSubmitEntity,
    reset: resetEntity,
    watch,
    setValue: setValueEntity,
    control: controlEntity,
    formState: { errors: entityErrors },
  } = useForm<LinkedEntity>({
    resolver: zodResolver(config.validationSchema),
  });

  const values = watch();

  // Hook pour récupérer les types de relation (configurable)
  const { relationTypes } = useClientRelationTypes();

  // Récupération de la configuration des champs selon le type d'entité
  const entityFieldConfig = getEntityFieldConfig(
    config.entityType as EntityType
  );

  // Récupérer le thème et les classes pour LabelBlock basés sur l'entityType et la section
  const theme = getEntityTheme(config.entityType as EntityType);
  // Déterminer le sectionId basé sur le type d'entité liée
  const fieldArrayNameStr = String(config.fieldArrayName);
  const sectionId = fieldArrayNameStr.includes("linkedClients")
    ? "linkedClients"
    : fieldArrayNameStr.includes("employeeCompanies")
    ? "linkedEmployees"
    : fieldArrayNameStr;
  const labelClasses = getSectionLabelClasses(theme, sectionId);
  /**
   * Vérifie les doublons dans la liste locale
   * Utilise les champs configurés dans duplicateCheckFields
   */
  const checkDuplicateInFields = (data: LinkedEntity): boolean => {
    return fields.some((fieldItem) => {
      const entity = fieldItem as unknown as LinkedEntity;

      // Exclure l'entité en cours d'édition
      if (
        isEditing &&
        editingIndex !== null &&
        entity.id === fields[editingIndex].id
      ) {
        return false;
      }

      // Vérifier les champs configurés pour la détection de doublons
      return config.duplicateCheckFields.every((field) => {
        const entityValue = entity[field as string];
        const dataValue = data[field as string];

        if (typeof entityValue === "string" && typeof dataValue === "string") {
          return entityValue.toLowerCase() === dataValue.toLowerCase();
        }
        return entityValue === dataValue;
      });
    });
  };

  /**
   * Vérifie l'existence d'une entité via l'API (si configuré)
   */
  const checkExistingEntity = async (data: LinkedEntity) => {
    // Vérifier d'abord les doublons locaux
    if (checkDuplicateInFields(data)) {
      setIsDuplicate(true);
      setShowConfirmation(true);
      return;
    }

    // Si pas d'endpoint configuré, passer directement à l'ajout
    if (!config.duplicateCheckEndpoint) {
      if (isEditing) {
        updateExistingEntity(data);
      } else {
        proceedWithAdd(data);
      }
      return;
    }

    // Appel API pour vérifier les doublons
    setIsChecking(true);
    try {
      const requestBody: Record<string, unknown> = {};

      // Ajouter les champs de vérification au body
      config.duplicateCheckFields.forEach((field) => {
        requestBody[field as string] = data[field];
      });

      // Exclure l'entité en cours d'édition
      if (isEditing && editingIndex !== null) {
        const entity = fields[editingIndex] as unknown as LinkedEntity;
        if (entity.dbId) {
          requestBody.excludeId = entity.dbId;
        }
      }

      const response = await fetch(config.duplicateCheckEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      // Vérifier si c'est l'entité principale
      if (
        result[config.entityType] &&
        currentEntityId === result[config.entityType].id
      ) {
        setIsDuplicate(true);
        setShowConfirmation(true);
      } else if (result[config.entityType]) {
        setIsDuplicate(false);
        setExistingEntity(result[config.entityType]);
        setShowConfirmation(true);
      } else {
        if (isEditing) {
          updateExistingEntity(data);
        } else {
          proceedWithAdd(data);
        }
      }
    } catch (error) {
      logger({
        message: `Error checking ${config.entityType}`,
        context: error,
      }).error();
    } finally {
      setIsChecking(false);
    }
  };

  /**
   * Ajoute une nouvelle entité à la liste
   */
  const proceedWithAdd = (data: LinkedEntity) => {
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    append({
      ...data,
      isActive: true,
      photo: photo,
      id: data.id || tempId,
    } as never);

    resetEntity();
    setIsModalOpen(false);
    setShowConfirmation(false);
    setExistingEntity(null);
  };

  /**
   * Met à jour une entité existante
   */
  const updateExistingEntity = (data: LinkedEntity) => {
    if (editingIndex !== null) {
      const entity = fields[editingIndex] as unknown as LinkedEntity;
      update(editingIndex, {
        ...data,
        isActive: true,
        photo: photo,
        id: fields[editingIndex].id,
        dbId: entity.dbId,
      } as never);

      setEditingIndex(null);
      setIsEditing(false);
      resetEntity();
      setIsModalOpen(false);
    }
  };

  /**
   * Ouvre le modal d'édition pour une entité
   */
  const handleEntityClick = (entity: LinkedEntity, index: number) => {
    (Object.keys(entity) as Array<keyof LinkedEntity>).forEach((key) => {
      setValueEntity(key as never, entity[key] as never);
    });
    setPhoto(entity.photo || null);
    setEditingIndex(index);
    setIsModalOpen(true);
    setIsEditing(true);
  };

  /**
   * Soumission du formulaire
   */
  const onSubmitEntity = async (data: LinkedEntity) => {
    await checkExistingEntity(data);
  };

  /**
   * Fermeture du modal
   */
  const handleCloseModal = () => {
    setIsModalOpen(false);
    resetEntity();
    setIsEditing(false);
    setEditingIndex(null);
  };

  return (
    <div className="mt-8">
      {/* Liste des entités liées */}
      <div className="grid text-black grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {fields.map((entity: LinkedEntity, index: number) => (
          <div
            key={entity.id}
            className={`p-4 bg-white rounded-lg shadow flex items-start gap-4 ${
              entity.isActive ? "" : "opacity-50"
            }`}
          >
            {config.showPhoto && (
              <Image
                src={
                  typeof entity.photo === "string" &&
                  entity.photo &&
                  entity.photo !== TO_DELETE
                    ? entity.photo
                    : entity.photo instanceof File
                    ? URL.createObjectURL(entity.photo)
                    : "/images/profil.jpg"
                }
                alt={`${entity.firstName || ""} ${entity.lastName || ""}`}
                className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                width={48}
                height={48}
              />
            )}
            <div className="flex-grow">
              <h3
                className="font-semibold cursor-pointer"
                onClick={() => handleEntityClick(entity, index)}
              >
                {entity.civility} {entity.firstName} {entity.lastName}
              </h3>
              {entity.startNumber && (
                <p className="text-xs text-blue-600 font-mono mb-1">
                  Réf:{" "}
                  {buildReference({
                    prefix: entity.prefix || "",
                    fetishNumber: entity.fetishNumber || 0,
                    year: entity.year || 0,
                    startNumber: entity.startNumber || 0,
                  })}
                  <span className="text-xs text-gray-500">
                    {entity.familyNumber}
                  </span>
                </p>
              )}
              {config.showRelationship && entity.relationship && (
                <p className="text-sm text-gray-600">{entity.relationship}</p>
              )}
              <p className="text-sm text-gray-500">
                {entity.address}, {entity.postalCode} {entity.city}
              </p>
              {entity.phone && (
                <p className="text-sm text-gray-500">Tél: {entity.phone}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                if (entity.dbId) {
                  removeEntity(entity.dbId, index);
                } else {
                  remove(index);
                }
              }}
              className="text-red-500 hover:text-red-700"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Modal de confirmation - Doublon détecté */}
      <Modal
        isOpen={showConfirmation}
        onClose={() => {
          setShowConfirmation(false);
          setExistingEntity(null);
          setIsDuplicate(false);
        }}
        title={
          isDuplicate
            ? `${config.entityLabel} déjà présent`
            : `${config.entityLabel} existant détecté`
        }
      >
        <div className="p-4">
          {isDuplicate ? (
            <>
              <p className="text-lg mb-4 text-red-600">
                Ce {config.entityLabel} est déjà présent dans la liste des{" "}
                {config.entityLabelPlural}.
              </p>
              <p className="mb-4">
                Veuillez modifier la fiche existante dans la liste ci-dessus
                plutôt que d'ajouter un doublon.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowConfirmation(false);
                    setIsDuplicate(false);
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                >
                  Compris
                </button>
              </div>
            </>
          ) : (
            existingEntity && (
              <>
                <p className="text-lg mb-4">
                  Un {config.entityLabel} avec des informations similaires
                  existe déjà :
                </p>
                <div className="bg-gray-100 p-4 rounded-lg mb-4">
                  <p>
                    {existingEntity.civility} {existingEntity.firstName}{" "}
                    {existingEntity.lastName}
                  </p>
                  <p className="text-sm text-gray-600">
                    {existingEntity.address}, {existingEntity.postalCode}{" "}
                    {existingEntity.city}
                  </p>
                  {existingEntity.phone && (
                    <p className="text-sm text-gray-600">
                      Tél: {existingEntity.phone}
                    </p>
                  )}
                </div>
                <p className="mb-4">
                  Voulez-vous ajouter ce {config.entityLabel} ?
                </p>
                <div className="flex justify-end gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowConfirmation(false);
                      setExistingEntity(null);
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-100"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={() => proceedWithAdd(watch())}
                    className="px-4 py-2 bg-[rgb(22,102,120)] text-white rounded-md hover:bg-[rgb(22,102,120)]/90"
                  >
                    Confirmer
                  </button>
                </div>
              </>
            )
          )}
        </div>
      </Modal>

      {/* Modal d'ajout/édition d'entité */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        classNames={{
          content: "max-w-[120rem]",
        }}
        title={
          existingEntity
            ? `Modifier un ${config.entityLabel}`
            : `Ajouter un ${config.entityLabel}`
        }
      >
        {/* Réutilisation de EntityPersonalInformation si configuré */}
        {config.showPersonalInfo && (
          <EntityPersonalInformation
            register={registerEntity}
            errors={entityErrors}
            control={controlEntity}
            photo={photo}
            watch={watch}
            onDeleteDocument={onDeleteDocument}
            setValue={setValueEntity}
            setPhoto={setPhoto}
            companies={companies}
            values={values}
            nationality={values.nationality as string | undefined}
            config={entityFieldConfig}
            theme={theme}
            sectionId={sectionId}
          />
        )}

        {/* Réutilisation de EntityContactInformation si configuré */}
        {config.showContactInfo && (
          <div className="mt-20 flex flex-col gap-4">
            <EntityContactInformation
              values={values}
              prefix={config.fieldArrayName as string}
              control={controlEntity}
              register={registerEntity}
              errors={entityErrors}
              watch={watch}
              config={entityFieldConfig}
            />
          </div>
        )}

        {/* Champ de relation si configuré */}
        {config.showRelationship && (
          <div className="flex-1 w-fit mt-4 min-w-[250px]">
            <div className="flex items-start gap-2">
              <div className="flex-1">
                <LabelBlock
                  label={config.relationshipLabel}
                  error={entityErrors.relationship?.message}
                  className={{
                    ...labelClasses,
                    content: "bg-[#e4e4e4]",
                  }}
                >
                  <Controller
                    name="relationship"
                    control={controlEntity}
                    render={({ field }) => (
                      <Select
                        value={field.value as string}
                        onChange={field.onChange}
                        options={relationTypes.map((type) => ({
                          value: type.value,
                          label: type.label,
                        }))}
                      />
                    )}
                  />
                </LabelBlock>
              </div>
              {config.showAdminSettings &&
                userRole === "ADMIN" &&
                config.adminSettingsUrl && (
                  <Link
                    href={config.adminSettingsUrl}
                    target="_blank"
                    className="p-2 text-gray-500 hover:text-gray-700 transition-colors rounded-md hover:bg-gray-100"
                    title="Configurer les types de relation"
                  >
                    <Settings className="h-4 w-4" />
                  </Link>
                )}
            </div>
          </div>
        )}

        {/* Champs personnalisés via callback (extensibilité) */}
        {config.renderCustomFields &&
          config.renderCustomFields({
            register: registerEntity as unknown as UseFormRegister<TFormData>,
            control: controlEntity as unknown as Control<TFormData>,
            errors: entityErrors as unknown as FieldErrors<TFormData>,
            watch: watch as unknown as UseFormWatch<TFormData>,
            setValue: setValueEntity as unknown as UseFormSetValue<TFormData>,
            index: editingIndex || 0,
            entity: values,
          })}

        {/* Boutons d'action */}
        <div className="flex justify-end gap-4 mt-4">
          <button
            type="button"
            onClick={handleCloseModal}
            className="px-4 py-2 border border-[rgb(22,102,120)] text-[rgb(22,102,120)] rounded-md hover:bg-[rgb(22,102,120)] hover:text-white transition-colors"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={isChecking}
            onClick={handleSubmitEntity(onSubmitEntity, (data) => {
              console.log("data", data);
            })}
            className="px-4 py-2 bg-[rgb(22,102,120)] text-white rounded-md hover:bg-[rgb(22,102,120)]/90 transition-colors disabled:opacity-50"
          >
            {isChecking ? "Vérification..." : "Enregistrer"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
