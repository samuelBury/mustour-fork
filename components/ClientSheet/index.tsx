"use client";

import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { v4 as uuidv4 } from "uuid";

// Composants externes (à adapter selon votre projet)
import Top from "./Top";
import Button from "@/components/Button";
import PersonalInformation from "./PersonalInformation";
import BlockTitle from "./BlockTitle";
import ContactInformation from "./ContactInformation";
import { SecondaryAddresses } from "./SecondaryAddresses";
import { LinkedClients } from "./LinkedClients";

/** Schéma pour une adresse secondaire */
const secondaryAddressSchema = z.object({
  address: z.string().min(1, "L'adresse est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  city: z.string().min(1, "La ville est requise"),
  country: z.string().min(1, "Le pays est requis"),
  phone: z.string().optional(),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  fax: z.string().optional(),
});

/** Schéma pour un client adjoint */
export const linkedClientSchema = z.object({
  id: z.string().optional().default(uuidv4()),
  civility: z.enum(["Madame", "Monsieur"]),
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  birthDate: z.string().min(1, "La date de naissance est requise"),
  birthPlace: z.string().min(1, "Le lieu de naissance est requis"),
  nationality: z.string().min(1, "La nationalité est requise"),
  profession: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  address: z.string().min(1, "L'adresse est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  city: z.string().min(1, "La ville est requise"),
  country: z.string().min(1, "Le pays est requis"),
  phone: z.string().optional(),
  homePhone: z.string().optional(),
  officePhone: z.string().optional(),
  email: z.string().email("Email invalide").optional(),
  relationship: z.string().min(1, "Le type de relation est requis"),
});

export type LinkedClientFormData = z.infer<typeof linkedClientSchema>;

/** Schéma pour le formulaire global client */
export const clientSchema = z.object({
  civility: z.enum(["Madame", "Monsieur"]),
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  birthDate: z.string().min(1, "La date de naissance est requise"),
  birthPlace: z.string().min(1, "Le lieu de naissance est requis"),
  nationality: z.string().min(1, "La nationalité est requise"),
  profession: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  info: z.string().optional(),
  company: z.string().optional(),
  age: z.string().optional(),
  address: z.string().min(1, "L'adresse est requise"),
  postalCode: z.string().min(1, "Le code postal est requis"),
  city: z.string().min(1, "La ville est requise"),
  country: z.string().min(1, "Le pays est requis"),
  phone: z.string().optional(),
  homePhone: z.string().optional(),
  officePhone: z.string().optional(),
  email: z.string().email("Email invalide").optional(),
  fax: z.string().optional(),
  secondaryAddresses: z.array(secondaryAddressSchema).optional().default([]),
  linkedClients: z.array(linkedClientSchema).optional().default([]),
});

export type SecondaryAddress = z.infer<typeof secondaryAddressSchema>;
export type ClientFormData = z.infer<typeof clientSchema>;

const ClientSheet = ({
  onDeleteSecondaryAddress,
}: {
  onDeleteSecondaryAddress?: (id: string) => Promise<void>;
}) => {
  const [photo, setPhoto] = useState<File | null>(null);

  // Initialisation du formulaire global avec zodResolver et des valeurs par défaut
  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      civility: "Monsieur",
      rating: 0,
      linkedClients: [],
    },
  });

  // useFieldArray pour gérer le tableau de linkedClients
  const { fields, append, remove } = useFieldArray({
    control,
    name: "linkedClients",
  });

  const nationality = watch("nationality");

  const onSubmit = (data: ClientFormData) => {
    console.log("Form data:", { ...data, photo });
    // Ici vous pouvez envoyer les données vers votre API
  };

  const values = watch();
  console.log("values", values);

  return (
    <div className="w-full flex-wrap flex gap-4">
      <Top />
      <form
        onSubmit={handleSubmit(onSubmit)}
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
            linkedClientsFields={fields}
            appendLinkedClient={append}
            removeLinkedClient={remove}
          />
        </BlockTitle>

        <Button type="submit" className="bg-black w-fit text-white">
          Enregistrer
        </Button>
      </form>
    </div>
  );
};

export default ClientSheet;
