"use client";

import { useState } from "react";
import {
  Control,
  useFieldArray,
  useForm,
  UseFormSetValue,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  linkedClientSchema,
  LinkedClientFormData,
  ClientFormData,
} from "@/types/client";
import { Modal } from "@/components/ui/Modal";
import PersonalInformation from "./PersonalInformation";
import ContactInformation from "./ContactInformation";
import Select from "@/components/Form/Select";
import LabelBlock from "@/components/Form/LabelBlock";
import { logger } from "@/utils/logger";
import { TO_DELETE } from "@/app/constants/client";
import { useClientRelationTypes } from "@/hooks/clients/useClientRelationTypes";
import { Settings } from "lucide-react";
import Link from "next/link";
import { buildReference } from "@/lib/reference";
import Image from "next/image";

interface LinkedClientsProps {
  control: Control<ClientFormData>;
  errors: any;
  setIsModalOpen: (isOpen: boolean) => void;
  isModalOpen: boolean;
  setValue: UseFormSetValue<ClientFormData>;
  removeLinkedClient: (id: string, index: number) => void;
  currentClientId?: string;
  onDeleteDocument: (id: string) => void;
  userRole?: string;
}

interface ExistingClientData {
  id: string;
  firstName: string;
  lastName: string;
  address: string;
  postalCode: string;
  city: string;
  country: string;
  phone?: string;
  email?: string;
  civility: string;
  photo?: string;
}

export function LinkedClients({
  removeLinkedClient,
  control,
  setIsModalOpen,
  isModalOpen,
  currentClientId,
  onDeleteDocument,
  userRole,
}: LinkedClientsProps) {
  const [existingClient, setExistingClient] =
    useState<ExistingClientData | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [photo, setPhoto] = useState<File | typeof TO_DELETE | string | null>(
    existingClient?.photo || null
  );

  const { fields, append, remove, update } = useFieldArray({
    control,
    name: "linkedClients",
  });

  const {
    register: registerLinked,
    handleSubmit: handleSubmitLinked,
    reset: resetLinked,
    watch,
    setValue: setValueLinked,
    control: controlLinked,
    formState: { errors: linkedErrors },
  } = useForm<LinkedClientFormData>({
    resolver: zodResolver(linkedClientSchema),
  });

  const values = watch();

  const { relationTypes } = useClientRelationTypes();

  const checkDuplicateInFields = (data: LinkedClientFormData) => {
    return fields.some(
      (linkedClient) =>
        linkedClient.id !==
          (isEditing && editingIndex !== null
            ? fields[editingIndex].id
            : null) &&
        linkedClient.firstName.toLowerCase() === data.firstName.toLowerCase() &&
        linkedClient.lastName.toLowerCase() === data.lastName.toLowerCase() &&
        linkedClient.address.toLowerCase() === data.address.toLowerCase() &&
        linkedClient.postalCode === data.postalCode &&
        linkedClient.city.toLowerCase() === data.city.toLowerCase()
    );
  };

  const checkExistingClient = async (data: LinkedClientFormData) => {
    if (checkDuplicateInFields(data)) {
      setIsDuplicate(true);
      setShowConfirmation(true);
      return;
    }

    setIsChecking(true);
    try {
      const requestBody: any = {
        firstName: data.firstName,
        lastName: data.lastName,
        address: data.address,
        postalCode: data.postalCode,
        city: data.city,
        country: data.country,
      };

      if (isEditing && editingIndex !== null && fields[editingIndex].dbId) {
        requestBody.excludeId = fields[editingIndex].dbId;
      }

      const response = await fetch("/api/client/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      if (result.client && currentClientId === result.client.id) {
        setIsDuplicate(true);
        setShowConfirmation(true);
      } else if (result.client) {
        setIsDuplicate(false);
        setExistingClient(result.client);
        setShowConfirmation(true);
      } else {
        if (isEditing) {
          updateExistingClient(data);
        } else {
          proceedWithAdd(data);
        }
      }
    } catch (error) {
      logger({
        message: "Error checking client",
        context: error,
      }).error();
    } finally {
      setIsChecking(false);
    }
  };

  const proceedWithAdd = (data: LinkedClientFormData) => {
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    append({
      ...data,
      isActive: true,
      photo: photo, 
      id: data.id || tempId,
    });
    resetLinked();
    setIsModalOpen(false);
    setShowConfirmation(false);
    setExistingClient(null);
  };

  const updateExistingClient = (data: LinkedClientFormData) => {
    if (editingIndex !== null) {
      update(editingIndex, {
        ...data,
        isActive: true,
        photo: photo, 
        id: fields[editingIndex].id,
        dbId: fields[editingIndex].dbId,
      });
      setEditingIndex(null);
      setIsEditing(false);
      resetLinked();
      setIsModalOpen(false);
    }
  };

  const handleClientClick = (client: LinkedClientFormData, index: number) => {
    Object.keys(client).forEach((key) => {
      setValueLinked(key as keyof LinkedClientFormData, client[key]);
    });
    setPhoto(client.photo || null);
    setEditingIndex(index);
    setIsModalOpen(true);
    setIsEditing(true);
  };

  const onSubmitLinked = async (data: LinkedClientFormData) => {
    await checkExistingClient(data);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    resetLinked();
    setIsEditing(false);
    setEditingIndex(null);
  };

  return (
    <div className="mt-8">
      <div className="grid text-black grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {fields.map((client: LinkedClientFormData, index: number) => (
          <div
            key={client.id}
            className={`p-4 bg-white rounded-lg shadow flex items-start gap-4 ${
              client.isActive ? "" : "opacity-50"
            }`}
          >
            <Image
              src={
                typeof client.photo === "string" &&
                client.photo &&
                client.photo !== TO_DELETE
                  ? client.photo
                  : client.photo instanceof File
                  ? URL.createObjectURL(client.photo)
                  : "/images/profil.jpg"
              }
              alt={`${client.firstName} ${client.lastName}`}
              className="w-12 h-12 rounded-full object-cover flex-shrink-0"
              width={48}
              height={48}
            />
            <div className="flex-grow ">
              <h3
                className="font-semibold cursor-pointer"
                onClick={() => handleClientClick(client, index)}
              >
                {client.civility} {client.firstName} {client.lastName}
              </h3>
              {client.startNumber && (
                <p className="text-xs text-blue-600 font-mono mb-1">
                  Réf:{" "}
                  {buildReference({
                    prefix: client.prefix,
                    fetishNumber: client.fetishNumber,
                    year: client.year,
                    startNumber: client.startNumber,
                  })}
                  <span className="text-xs text-gray-500">
                    {client.familyNumber}
                  </span>
                </p>
              )}
              <p className="text-sm text-gray-600">{client.relationship}</p>
              <p className="text-sm text-gray-500">
                {client.address}, {client.postalCode} {client.city}
              </p>
              {client.phone && (
                <p className="text-sm text-gray-500">Tél: {client.phone}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                if (client.dbId) {
                  removeLinkedClient(client.dbId, index);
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

      {/* Modal de confirmation */}
      <Modal
        isOpen={showConfirmation}
        onClose={() => {
          setShowConfirmation(false);
          setExistingClient(null);
          setIsDuplicate(false);
        }}
        title={isDuplicate ? "Client déjà présent" : "Client existant détecté"}
      >
        <div className="p-4">
          {isDuplicate ? (
            <>
              <p className="text-lg mb-4 text-red-600">
                Ce client est déjà présent dans la liste des clients adjoints.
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
            existingClient && (
              <>
                <p className="text-lg mb-4">
                  Un client avec des informations similaires existe déjà :
                </p>
                <div className="bg-gray-100 p-4 rounded-lg mb-4">
                  <p>
                    {existingClient.civility} {existingClient.firstName}{" "}
                    {existingClient.lastName}
                  </p>
                  <p className="text-sm text-gray-600">
                    {existingClient.address}, {existingClient.postalCode}{" "}
                    {existingClient.city}
                  </p>
                  {existingClient.phone && (
                    <p className="text-sm text-gray-600">
                      Tél: {existingClient.phone}
                    </p>
                  )}
                </div>
                <p className="mb-4">
                  Voulez-vous ajouter ce client en tant que client adjoint ?
                </p>
                <div className="flex justify-end gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowConfirmation(false);
                      setExistingClient(null);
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

      {/* Modal d'ajout de client */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        classNames={{
          content: "max-w-[120rem]",
        }}
        title={
          existingClient
            ? "Modifier un client adjoint"
            : "Ajouter un client adjoint"
        }
      >
        <PersonalInformation
          register={registerLinked}
          errors={linkedErrors}
          control={controlLinked}
          photo={photo}
          watch={watch}
          onDeleteDocument={onDeleteDocument}
          setValue={setValueLinked}
          setPhoto={setPhoto}
          companies={[]}
          values={values}
          nationality={values.nationality}
        />
        <div className="mt-20 flex flex-col gap-4">
          <ContactInformation
            values={values}
            control={controlLinked}
            register={registerLinked}
            errors={linkedErrors}
          />
        </div>

        <div className="flex-1 w-fit mt-4 min-w-[250px]">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <LabelBlock
                label="Type de relation"
                error={linkedErrors.relationship?.message}
                className={{
                  content: "bg-[#e4e4e4]",
                }}
              >
                <Select
                  value={values.relationship}
                  {...registerLinked("relationship")}
                  options={relationTypes.map((type) => ({
                    value: type.value,
                    label: type.label,
                  }))}
                />
              </LabelBlock>
            </div>
            {userRole === "ADMIN" && (
              <Link
                href="/admin/client-relation-types"
                target="_blank"
                className="p-2 text-gray-500 hover:text-gray-700 transition-colors rounded-md hover:bg-gray-100"
                title="Configurer les types de relation"
              >
                <Settings className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-4">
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
            onClick={handleSubmitLinked(onSubmitLinked)}
            className="px-4 py-2 bg-[rgb(22,102,120)] text-white rounded-md hover:bg-[rgb(22,102,120)]/90 transition-colors disabled:opacity-50"
          >
            {isChecking ? "Vérification..." : "Enregistrer"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
