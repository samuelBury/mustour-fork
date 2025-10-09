"use client";

import EntitySheet from "@/components/EntitySheet";
import { clientConfig } from "@/components/EntitySheet/configs/clientConfig";
import { ClientAndDBData } from "@/types/client";

/**
 * ClientSheet maintenant utilise le nouveau système EntitySheet
 * tout en gardant la même interface pour la compatibilité
 */
const ClientSheet = ({
  client,
  userRole,
}: {
  client?: ClientAndDBData;
  userRole?: string;
}) => {
  return (
    <EntitySheet
      config={clientConfig}
      entityData={client}
      userRole={userRole}
    />
  );
};

export default ClientSheet;

// ===============================================
// Code original conservé en commentaire pour référence
// Il peut être supprimé une fois la migration validée
// ===============================================

/*
"use client";

import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";

import Top from "./Top";
import Button from "@/components/Button";
import PersonalInformation from "./PersonalInformation";
import BlockTitle from "@/components/BlockTitle";
import ContactInformation from "./ContactInformation";
import { SecondaryAddresses } from "./SecondaryAddresses";
import { LinkedClients } from "./LinkedClients";
import {
  ClientAndDBData,
  ClientFormData,
  LinkedClientFormData,
  SecondaryAddress,
} from "@/types/client";
import { clientSchema } from "@/types/client";
import {
  errors as clientErrors,
  type ErrorCode,
  TO_DELETE,
} from "@/app/constants/client";
import { Modal } from "@/components/ui/Modal";
import Commercial from "./Commercial";
import Family from "@/assets/Family";

const ClientSheet_OLD = ({
  client,
  userRole,
}: {
  client?: ClientAndDBData;
  userRole?: string;
}) => {
  const [photo, setPhoto] = useState<File | string | null>(
    client?.photo || null
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [secondaryAddressesToDelete, setSecondaryAddressesToDelete] = useState<
    string[]
  >([]);
  const [documentsToDelete, setDocumentsToDelete] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSecondaryAddressModalOpen, setIsSecondaryAddressModalOpen] =
    useState(false);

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
      linkedClients:
        client?.linkedClients?.map((client: LinkedClientFormData) => ({
          ...client,
          dbId: client.id,
        })) || [],
      secondaryAddresses:
        client?.secondaryAddresses?.map((addr: SecondaryAddress) => ({
          ...addr,
          dbId: addr.id,
        })) || [],
    },
  });

  const { remove: removeLinkedClient } = useFieldArray({
    control,
    name: "linkedClients",
  });

  const {
    fields: secondaryAddresses,
    append: appendSecondaryAddress,
    remove: removeSecondaryAddress,
  } = useFieldArray({
    control,
    name: "secondaryAddresses",
  });

  const onDeleteSecondaryAddress = (id: string) => {
    if (id) {
      setSecondaryAddressesToDelete((prev) => [...prev, id]);
    }
    setIsSecondaryAddressModalOpen(false);
  };

  const onDeleteLinkedClient = (id: string, index: number) => {
    if (id) {
      const linkedClients = getValues("linkedClients");
      linkedClients[index].isActive = false;
      setValue("linkedClients", linkedClients);
    } else {
      removeLinkedClient(index);
    }
  };

  const nationality = watch("nationality");

  const onSubmit = async (data: ClientFormData) => {
    const parsedData = clientSchema.parse(data);
    const formattedData = {
      ...parsedData,
      secondaryAddressesToDelete,
      documentsToDelete,
    };
    try {
      const formData = new FormData();
      if (photo instanceof File || photo === TO_DELETE) {
        formData.append("photo", photo);
      }

      const documents = data.documents || [];

      await Promise.all(
        documents.map(async (doc) => {
          if (doc.url.startsWith("blob:")) {
            const response = await fetch(doc.url);
            const blob = await response.blob();
            const file = new File([blob], doc.name, { type: doc.type });
            formData.append(`documents`, file);
          } else {
            if (!documentsToDelete.includes(doc.id)) {
              formData.append(`documents`, doc.url);
            }
          }
        })
      );

      const linkedClients = data.linkedClients || [];
      await Promise.all(
        linkedClients.flatMap(async (client) => {
          const clientDocs = client.documents || [];
          const clientPhoto = client.photo;
          if (clientPhoto instanceof File) {
            formData.append(`linkedClientPhoto_${client.id}`, clientPhoto);
          }

          return Promise.all(
            clientDocs.map(async (doc) => {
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

      formData.append("documentsToDelete", JSON.stringify(documentsToDelete));

      Object.entries(formattedData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && key !== "documents") {
          if (typeof value === "object") {
            formData.append(key, JSON.stringify(value));
          } else {
            formData.append(key, value.toString());
          }
        }
      });

      const response = await fetch(
        `/api/client${client ? `/${client.id}` : ""}`,
        {
          method: client ? "PUT" : "POST",
          body: formData,
        }
      );

      const responseData = await response.json();

      if (responseData.id) {
        setSuccess(true);
        if (!client?.id) {
          reset();
        }
      }

      if (!response.ok) {
        const errorCode = responseData.code as ErrorCode;
        setError(clientErrors[errorCode].message);
        return;
      }
    } catch (error) {
      setError(clientErrors.SERVER_ERROR.message);
    }
  };

  const appendSecondaryAddressHandle = () => {
    appendSecondaryAddress({
      address: "",
      postalCode: "",
      city: "",
      country: "",
      phone: "",
      email: "",
      fax: "",
    });
    setIsSecondaryAddressModalOpen(true);
  };

  const values = watch();

  return (
    <div className="w-full flex-wrap flex gap-4">
      <Top client={client} />
      <form
        onSubmit={handleSubmit(onSubmit, (errors) => {
          console.log(errors);
        })}
        className="flex flex-col justify-end w-full p-6 gap-6"
      >
        <PersonalInformation
          errors={errors}
          register={register}
          photo={photo}
          control={control}
          setPhoto={setPhoto}
          setValue={setValue}
          companies={[]}
          nationality={nationality}
          values={values}
          watch={watch}
          onDeleteDocument={(id) =>
            setDocumentsToDelete((prev) => [...prev, id])
          }
        />

        <BlockTitle
          color="#166678"
          classNames={{ title: "text-white" }}
          title="Coordonnées"
        >
          <ContactInformation
            control={control}
            values={watch()}
            register={register}
            errors={errors}
          />
        </BlockTitle>

        {!isSecondaryAddressModalOpen && (
          <Button
            type="submit"
            variant="primary"
            size="md"
            className={`ml-auto bg-[#0D7D4C] hover:bg-[#0a6b41] text-white px-6 ${
              isSubmitting ? "opacity-50" : ""
            }`}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Enregistrement en cours..." : "Enregistrer"}
          </Button>
        )}

        <BlockTitle
          color="#d8d7c3"
          classNames={{ title: "text-black" }}
          title="Coordonnées secondaires"
          defaultFolded={!isSecondaryAddressModalOpen}
          forceCanBeFolded={secondaryAddresses.length > 0}
          actionButton={
            <Button
              type="button"
              variant="transparent"
              size="md"
              icon={Plus}
              className="w-fit"
              onClick={appendSecondaryAddressHandle}
            />
          }
        >
          <SecondaryAddresses
            register={register}
            errors={errors}
            control={control}
            getValues={getValues}
            secondaryAddresses={secondaryAddresses}
            removeSecondaryAddress={removeSecondaryAddress}
            onDelete={onDeleteSecondaryAddress}
          />
        </BlockTitle>
        {isSecondaryAddressModalOpen && (
          <Button
            type="submit"
            variant="primary"
            size="md"
            className={`ml-auto bg-[#0D7D4C] hover:bg-[#0a6b41] text-white px-6 ${
              isSubmitting ? "opacity-50" : ""
            }`}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Enregistrement en cours..." : "Enregistrer"}
          </Button>
        )}

        <BlockTitle
          color="#166678"
          classNames={{ title: "text-white" }}
          title="Suivi commercial"
        >
          <Commercial {...client} />
        </BlockTitle>

        <BlockTitle
          actionButton={
            <Button
              type="button"
              variant="transparent"
              size="md"
              icon={Plus}
              className="w-fit"
              onClick={() => setIsModalOpen(true)}
            />
          }
          classNames={{
            title: "text-black",
          }}
          icon={<Family fill="black" width={30} height={30} />}
          color="#d8d7c3"
          title="Clients Adjoints"
        >
          <LinkedClients
            onDeleteDocument={(id) =>
              setDocumentsToDelete((prev) => [...prev, id])
            }
            control={control}
            setValue={setValue}
            errors={errors}
            setIsModalOpen={setIsModalOpen}
            isModalOpen={isModalOpen}
            removeLinkedClient={onDeleteLinkedClient}
            currentClientId={client?.id}
            userRole={userRole}
          />
        </BlockTitle>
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
*/
