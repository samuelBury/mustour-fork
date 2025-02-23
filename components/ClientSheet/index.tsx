"use client";

import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import Top from "./Top";
import Button from "@/components/Button";
import PersonalInformation from "./PersonalInformation";
import BlockTitle from "./BlockTitle";
import ContactInformation from "./ContactInformation";
import { SecondaryAddresses } from "./SecondaryAddresses";
import { LinkedClients } from "./LinkedClients";
import { ClientFormData } from "@/types/client";
import { clientSchema } from "@/types/client";
import { errors as clientErrors, type ErrorCode } from "@/app/constants/client";
import { Modal } from "../ui/Modal";

const ClientSheet = ({ client }: { client?: ClientFormData }) => {
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [secondaryAddressesToDelete, setSecondaryAddressesToDelete] = useState<
    string[]
  >([]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      ...client,
      birthDate: client?.birthDate
        ? new Date(client.birthDate).toISOString().split("T")[0]
        : "",
      linkedClients:
        client?.linkedClients?.map((client) => ({
          ...client,
          dbId: client.id,
        })) || [],
      secondaryAddresses:
        client?.secondaryAddresses?.map((addr) => ({
          ...addr,
          dbId: addr.id, // On sauvegarde l'ID de la base dans dbId
        })) || [],
    },
  });

  const { append, remove } = useFieldArray({
    control,
    name: "linkedClients",
  });

  const onDeleteSecondaryAddress = (id: string) => {
    if (id) {
      setSecondaryAddressesToDelete((prev) => [...prev, id]);
    }
  };

  const onDeleteLinkedClient = (id: string, index: number) => {
    if (id) {
      const linkedClients = getValues("linkedClients");
      linkedClients[index].isActive = false;
      setValue("linkedClients", linkedClients);
    } else {
      remove(index);
    }
  };

  const nationality = watch("nationality");

  const onSubmit = async (data: ClientFormData) => {
    const formattedData = {
      ...data,
      secondaryAddressesToDelete,
    };
    try {
      const response = await fetch(
        `/api/client${client ? `/${client.id}` : ""}`,
        {
          method: client ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formattedData),
        }
      );

      const responseData = await response.json();

      if (responseData.id) {
        setSuccess(true);
      }

      if (!response.ok) {
        const errorCode = responseData.code as ErrorCode;
        setError(clientErrors[errorCode].message);
        return;
      }
    } catch (error) {
      console.error("Error during form submission:", error);
      setError(clientErrors.SERVER_ERROR.message);
    } finally {
      console.log("reset");
      reset();
    }
  };

  const values = watch();
  console.log("values", values);
  console.log("isSubmitting", isSubmitting);

  return (
    <div className="w-full flex-wrap flex gap-4">
      <Top />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(
            (data) => {
              onSubmit(data);
            },
            () => {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          )(e);
        }}
        className="flex flex-col w-full p-6 gap-6"
      >
        <PersonalInformation
          values={watch()}
          register={register}
          errors={errors}
          photo={photo}
          setPhoto={setPhoto}
          companies={[]}
          nationality={nationality}
        />

        <BlockTitle classNames={{ title: "text-black" }} title="Coordonnées">
          <ContactInformation
            values={watch()}
            register={register}
            errors={errors}
          />
        </BlockTitle>

        <BlockTitle
          color="#d8d7c3"
          classNames={{ title: "text-black" }}
          title="Coordonnées secondaires"
        >
          <SecondaryAddresses
            register={register}
            control={control}
            errors={errors}
            onDelete={onDeleteSecondaryAddress}
          />
        </BlockTitle>

        <BlockTitle title="Clients Adjoints">
          <LinkedClients
            register={register}
            control={control}
            errors={errors}
            appendLinkedClient={append}
            removeLinkedClient={onDeleteLinkedClient}
          />
        </BlockTitle>

        <Button
          type="submit"
          className="bg-black w-fit text-white disabled:opacity-50"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Enregistrement en cours..." : "Enregistrer"}
        </Button>
      </form>
      {success && (
        <Modal isOpen={true} onClose={() => setSuccess(false)} title="Succès">
          <div className="text-green-500">Client enregistré avec succès</div>
        </Modal>
      )}
      {error && (
        <Modal isOpen={true} onClose={() => setError(null)} title="Erreur">
          <div className="text-red-500">{error}</div>
        </Modal>
      )}
    </div>
  );
};

export default ClientSheet;
