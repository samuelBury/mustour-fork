"use client";

import { useState } from "react";
import { useForm, useFieldArray, FieldValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EntitySheetConfig } from "../configs/types";
import {
  errors as clientErrors,
  ErrorCode,
  TO_DELETE,
} from "@/app/constants/client";
import { logger } from "@/utils/logger";
import { DocumentData } from "@/types";

interface UseEntityFormProps {
  config: EntitySheetConfig;
  entityData?: any;
}

export const useEntityForm = ({ config, entityData }: UseEntityFormProps) => {
  const [photo, setPhoto] = useState<File | string | null>(
    entityData?.photo || entityData?.logo || null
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
  } = useForm({
    resolver: zodResolver(config.schema),
    defaultValues: {
      ...config.defaultValues,
      ...entityData,
      // Handle specific entity type defaults
      ...(config.entityType === "client" &&
        entityData?.linkedClients && {
          linkedClients: entityData.linkedClients.map((client: any) => ({
            ...client,
            dbId: client.id,
          })),
        }),
      ...(entityData?.secondaryAddresses && {
        secondaryAddresses: entityData.secondaryAddresses.map((addr: any) => ({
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

  const linkedEntities = useFieldArray({
    control,
    name: config.entityType === "client" ? "linkedClients" : "linkedEntities",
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

  // Form submission handler
  const onSubmit = async (data) => {
    try {
      // Apply data transformation if provided
      const transformedData = config.transformData
        ? config.transformData(data)
        : data;

      const formattedData = {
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
      const documents = data.documents || [];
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

      // Handle linked entities documents (for clients)
      if (config.entityType === "client" && data.linkedClients) {
        await Promise.all(
          data.linkedClients.flatMap(async (client) => {
            const clientDocs = client.documents || [];
            const clientPhoto = client.photo;
            if (clientPhoto instanceof File) {
              formData.append(`linkedClientPhoto_${client.id}`, clientPhoto);
            }

            return Promise.all(
              clientDocs.map(async (doc: DocumentData) => {
                if (doc.url.startsWith("blob:")) {
                  const response = await fetch(doc.url);
                  const blob = await response.blob();
                  const file = new File([blob], doc.name, { type: doc.type });
                  formData.append("linkedClientsFiles", file);
                }
              })
            );
          })
        );
      }

      formData.append("documentsToDelete", JSON.stringify(documentsToDelete));

      // Append other data fields
      Object.entries(formattedData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && key !== "documents") {
          if (typeof value === "object") {
            formData.append(key, JSON.stringify(value));
          } else {
            formData.append(key, value.toString());
          }
        }
      });

      // Make API request
      const response = await fetch(
        `${config.apiEndpoint}${entityData ? `/${entityData.id}` : ""}`,
        {
          method: entityData ? "PUT" : "POST",
          body: formData,
        }
      );

      const responseData = await response.json();

      if (response.ok && responseData.id) {
        setSuccess(true);
        if (!entityData?.id) {
          reset();
        }
      } else {
        const errorCode = responseData.code as ErrorCode;
        setError(clientErrors[errorCode].message);
        return;
      }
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
    linkedEntities,
    contactPersons,
    certifications,

    // Handlers
    onDeleteDocument,
    onDeleteSecondaryAddress,
    handleDeletePhoto,
  };
};
