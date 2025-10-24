"use client";

import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EntitySheetConfig } from "../configs/types";
import {
  errors as clientErrors,
  ErrorCode,
  TO_DELETE,
} from "@/app/constants/client";
import { logger } from "@/utils/logger";
import { DocumentData } from "@/types";
import { LinkedClientFormData } from "@/types/client";

type BaseEntityFormData = {
  id?: string;
  documents?: DocumentData[];
  secondaryAddresses?: Array<Record<string, unknown>>;
  linkedClients?: LinkedClientFormData[];
  contactPersons?: Array<Record<string, unknown>>;
  employeeCompanies?: Array<Record<string, unknown>>;
  certifications?: Array<Record<string, unknown>>;
};

interface UseEntityFormProps {
  config: EntitySheetConfig;
  entityData?: Record<string, unknown>;
}

export const useEntityForm = ({ config, entityData }: UseEntityFormProps) => {
  const [photo, setPhoto] = useState<File | string | null>(
    (entityData?.photo as File | string | null) ||
      (entityData?.logo as File | string | null) ||
      null
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [documentsToDelete, setDocumentsToDelete] = useState<string[]>([]);
  const [secondaryAddressesToDelete, setSecondaryAddressesToDelete] = useState<
    string[]
  >([]);

  // Initialize form with react-hook-form and zod
  const {
    register,
    control,
    handleSubmit,
    watch,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<BaseEntityFormData>({
    resolver: zodResolver(config.schema),
    defaultValues: {
      ...config.defaultValues,
      ...entityData,
      // Handle specific entity type defaults
      ...(config.entityType === "client" &&
        entityData?.linkedClients && {
          linkedClients: (
            entityData.linkedClients as LinkedClientFormData[]
          ).map((client) => ({
            ...client,
            dbId: client.id,
          })),
        }),
      ...((config.entityType === "company" ||
        config.entityType === "supplier") &&
        entityData?.employeeCompanies && {
          employeeCompanies: (
            entityData.employeeCompanies as Array<Record<string, unknown>>
          )
            .filter((employee) => !employee.isResponsable)
            .map((employee) => ({
              ...employee,
              dbId: employee.id,
            })),
          // Extraire le responsable s'il existe
          responsible:
            (
              entityData.employeeCompanies as Array<Record<string, unknown>>
            ).find((employee) => employee.isResponsable) || undefined,
        }),
      ...(entityData?.secondaryAddresses && {
        secondaryAddresses: (
          entityData.secondaryAddresses as Array<Record<string, unknown>>
        ).map((addr) => ({
          ...addr,
          dbId: addr.id,
        })),
      }),
    },
  });

  // Field arrays for dynamic sections
  const secondaryAddresses = useFieldArray({
    control,
    name: "secondaryAddresses",
  });

  const contactPersons = useFieldArray({
    control,
    name: "contactPersons",
  });

  const certifications = useFieldArray({
    control,
    name: "certifications",
  });

  // Handle document deletion
  const onDeleteDocument = (id: string) => {
    if (id) {
      setDocumentsToDelete((prev) => [...prev, id]);
    }
  };

  // Handle secondary address deletion
  const onDeleteSecondaryAddress = (id: string) => {
    if (id) {
      setSecondaryAddressesToDelete((prev) => [...prev, id]);
    }
  };

  // Handle photo operations
  const handleDeletePhoto = () => {
    setPhoto(TO_DELETE);
  };

  const handlePhotoChange = (file: File | null) => {
    setPhoto(file);
  };

  /**
   * Process linked entities (clients or employees) photos and documents
   * @param entities Array of linked entities
   * @param formData FormData to append files to
   * @param photoPrefix Prefix for photo field names (e.g., "linkedClientPhoto", "employeePhoto")
   * @param filesFieldName Field name for files array (e.g., "linkedClientsFiles", "employeesFiles")
   */
  const processLinkedEntitiesFiles = async (
    entities: Array<Record<string, unknown>>,
    formData: FormData,
    photoPrefix: string,
    filesFieldName: string
  ) => {
    await Promise.all(
      entities.flatMap(async (entity) => {
        const entityDocs = (entity.documents as DocumentData[]) || [];
        const entityPhoto = entity.photo as File | string | undefined;

        // Handle photo
        if (entityPhoto instanceof File) {
          formData.append(`${photoPrefix}_${entity.id}`, entityPhoto);
        }

        // Handle documents
        return Promise.all(
          entityDocs.map(async (doc: DocumentData) => {
            if (doc.url.startsWith("blob:")) {
              const response = await fetch(doc.url);
              const blob = await response.blob();
              const file = new File([blob], doc.name, { type: doc.type });
              formData.append(filesFieldName, file);
            }
          })
        );
      })
    );
  };

  // Form submission handler
  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      // Apply data transformation if provided
      const transformedData = config.transformData
        ? config.transformData(data)
        : data;

      const formattedData: any = {
        ...transformedData,
        secondaryAddressesToDelete,
        documentsToDelete,
      };

      const formData = new FormData();

      // Handle photo/logo
      if (photo instanceof File || photo === TO_DELETE) {
        const photoField =
          config.entityType === "supplier" || config.entityType === "company"
            ? "logo"
            : "photo";
        formData.append(photoField, photo);
      }

      // Handle documents
      const documents = (data.documents as DocumentData[]) || [];
      await Promise.all(
        documents.map(async (doc: DocumentData) => {
          if (doc.url.startsWith("blob:")) {
            const response = await fetch(doc.url);
            const blob = await response.blob();
            const file = new File([blob], doc.name, { type: doc.type });
            formData.append("documents", file);
          } else {
            if (!documentsToDelete.includes(doc.id)) {
              formData.append("documents", doc.url);
            }
          }
        })
      );

      // Handle linked entities documents
      if (config.entityType === "client" && data.linkedClients) {
        await processLinkedEntitiesFiles(
          data.linkedClients as Array<Record<string, unknown>>,
          formData,
          "linkedClientPhoto",
          "linkedClientsFiles"
        );
      }

      if (config.entityType === "company" || config.entityType === "supplier") {
        // Préparer le tableau des employés en incluant le responsable
        let allEmployees = (data.employeeCompanies || []) as Array<
          Record<string, unknown>
        >;

        // Si un responsable est défini, l'ajouter au tableau des employés avec isResponsable: true
        if (
          data.responsible &&
          Object.keys(data.responsible).some(
            (key) =>
              key !== "documents" &&
              data.responsible[key] !== null &&
              data.responsible[key] !== ""
          )
        ) {
          const responsible = {
            ...(data.responsible as Record<string, unknown>),
            isResponsable: true,
          };
          allEmployees = [responsible, ...allEmployees];
        }

        // Traiter les fichiers de tous les employés (y compris le responsable)
        if (allEmployees.length > 0) {
          await processLinkedEntitiesFiles(
            allEmployees,
            formData,
            "employeePhoto",
            "employeesFiles"
          );

          // Remplacer employeeCompanies par le tableau complet incluant le responsable
          formattedData.employeeCompanies = allEmployees;
        }

        // Enlever le champ responsible car il est maintenant dans employeeCompanies
        delete formattedData.responsible;
      }

      formData.append("documentsToDelete", JSON.stringify(documentsToDelete));

      // Append other data fields
      Object.entries(formattedData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && key !== "documents") {
          if (typeof value === "object") {
            formData.append(key, JSON.stringify(value));
          } else {
            formData.append(key, String(value));
          }
        }
      });

      formData.append("entityType", config.entityType);

      // Afficher le contenu de formData
      console.log("=== FormData Contents ===");
      for (const [key, value] of formData.entries()) {
        console.log(`${key}:`, value);
      }
      console.log("========================");

      // Make API request
      // const response = await fetch(
      //   `${config.apiEndpoint}${entityData ? `/${entityData.id}` : ""}`,
      //   {
      //     method: entityData ? "PUT" : "POST",
      //     body: formData,
      //   }
      // );

      // const responseData = await response.json();

      // if (response.ok && responseData.id) {
      //   setSuccess(true);
      //   if (!entityData?.id) {
      //     reset();
      //   }
      // } else {
      //   const errorCode = responseData.code as ErrorCode;
      //   setError(clientErrors[errorCode].message);
      //   return;
      // }
    } catch (error) {
      logger({
        message: `Error submitting ${config.entityType} form`,
        context: error,
      }).error();
      setError(clientErrors.SERVER_ERROR.message);
    }
  };

  return {
    // Form methods
    register,
    control,
    handleSubmit,
    watch,
    getValues,
    setValue,
    errors,
    isSubmitting,
    reset,
    onSubmit,

    // State
    photo,
    error,
    success,
    documentsToDelete,
    secondaryAddressesToDelete,

    // State setters
    setPhoto: handlePhotoChange,
    setError,
    setSuccess,

    // Field arrays
    secondaryAddresses,
    contactPersons,
    certifications,

    // Handlers
    onDeleteDocument,
    onDeleteSecondaryAddress,
    handleDeletePhoto,
  };
};
