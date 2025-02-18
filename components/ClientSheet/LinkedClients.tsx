"use client";

import { useState } from "react";
import {
  Control,
  useFieldArray,
  useForm,
  UseFormRegister,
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
import Select from "../Form/Select";
import LabelBlock from "@/components/ClientSheet/LabelBlock";
import { ageByDate } from "@/utils/date";

interface LinkedClientsProps {
  register: UseFormRegister<ClientFormData>;
  control: Control<ClientFormData>;
  errors: any;
  setIsModalOpen: (isOpen: boolean) => void;
  isModalOpen: boolean;
  setValue: UseFormSetValue<ClientFormData>;
  removeLinkedClient: (id: string, index: number) => void;
}

export function LinkedClients({
  removeLinkedClient,
  control,
  setIsModalOpen,
  isModalOpen,
}: LinkedClientsProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "linkedClients",
  });

  const {
    register: registerLinked,
    handleSubmit: handleSubmitLinked,
    reset: resetLinked,
    watch,
    setValue: setValueLinked,
    formState: { errors: linkedErrors },
  } = useForm<LinkedClientFormData>({
    resolver: zodResolver(linkedClientSchema),
  });

  const values = watch();

  const onSubmitLinked = (data: LinkedClientFormData) => {
    const calculatedAge = data.birthDate
      ? ageByDate(data.birthDate)
      : undefined;
    append({
      ...data,
      age: calculatedAge,
      isActive: true,
    });
    resetLinked();
    setIsModalOpen(false);
  };

  return (
    <div className="mt-8">
      {/* Affichage de la liste des clients adjoints ajoutés */}
      <div className="grid text-black grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {fields.map((client, index) => (
          <div
            key={client.id}
            className={`p-4 bg-white rounded-lg shadow flex items-start gap-4 ${
              client.isActive ? "" : "opacity-50"
            }`}
          >
            <div className="flex-grow">
              <h3 className="font-semibold">
                {client.civility} {client.firstName} {client.lastName}
              </h3>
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

      {/* Modale pour créer un client adjoint */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Ajouter un client adjoint"
      >
        <PersonalInformation
          register={registerLinked}
          errors={linkedErrors}
          photo={null}
          setValue={setValueLinked}
          setPhoto={() => {}}
          companies={[]}
          values={values}
          nationality={null}
          ageField="age"
        />
        <div className="mt-20 flex flex-col gap-4">
          <ContactInformation
            values={values}
            register={registerLinked}
            errors={linkedErrors}
          />
        </div>

        <div className="flex-1 w-fit mt-4 min-w-[250px]">
          <LabelBlock
            label="Type de relation"
            error={linkedErrors.relationship?.message}
            className={{
              content: "bg-[#e4e4e4]",
            }}
          >
            <Select
              {...registerLinked("relationship")}
              options={[
                { value: "", label: "Type de relation" },
                { value: "famille", label: "Famille" },
                { value: "ami", label: "Ami" },
                { value: "collegue", label: "Collègue" },
                { value: "autre", label: "Autre" },
              ]}
            />
          </LabelBlock>
        </div>

        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={() => {
              resetLinked();
              setIsModalOpen(false);
            }}
            className="px-4 py-2 border border-[rgb(22,102,120)] text-[rgb(22,102,120)] rounded-md hover:bg-[rgb(22,102,120)] hover:text-white transition-colors"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSubmitLinked(onSubmitLinked)}
            className="px-4 py-2 bg-[rgb(22,102,120)] text-white rounded-md hover:bg-[rgb(22,102,120)]/90 transition-colors"
          >
            Enregistrer
          </button>
        </div>
      </Modal>
    </div>
  );
}
