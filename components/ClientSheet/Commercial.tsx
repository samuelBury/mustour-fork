"use client";
import { useState } from "react";
import LabelBlock from "./LabelBlock";
import Select from "../Form/Select";
import { ClientFormData } from "@/types/client";
import Link from "next/link";
import { removeLocalStorage, setLocalStorage } from "@/utils/localStorage";
import Button from "../Button";
import { AlarmClockCheck, ArrowBigRight, CircleX } from "lucide-react";
import { Modal } from "../ui/Modal";
import Input from "../Form/Input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import InfoBlock from "./InfoBlock";

const actionSchema = z.object({
  nom: z.string().min(1, "Le nom est requis"),
  prenom: z.string().min(1, "Le prénom est requis"),
  phone: z.string().min(1, "Le téléphone est requis"),
  email: z.string().email("Email invalide"),
  titre: z.string().min(1, "Le titre est requis"),
  observation: z.string().min(1, "L'observation est requise"),
});

type ActionFormData = z.infer<typeof actionSchema>;

const Commercial = (client: ClientFormData) => {
  const [demande, setDemande] = useState<string>("");
  const [actionCommerciale, setActionCommerciale] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ActionFormData>({
    resolver: zodResolver(actionSchema),
  });

  const handleDemande = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setDemande(e.target.value);
    if (e.target.value) {
      setLocalStorage("demande", {
        demande: e.target.value,
        client: client,
      });
    } else {
      removeLocalStorage("demande");
    }
  };

  const onSubmit = (data: ActionFormData) => {
    console.log(data);
    // setIsModalOpen(false);
    // reset();
  };

  return (
    <>
      <div className="flex justify-between items-center gap-4">
        <div className="flex gap-2">
          <LabelBlock
            className={{
              content: "bg-[#e4e4e4]",
            }}
            label="Demande"
          >
            <Select
              onChange={handleDemande}
              options={[
                { label: "Aller vers une demande", value: "" },
                {
                  label: "demande de borchure pour pessah",
                  value: "demande de borchure pour pessah",
                },
                {
                  label: "demande de devis pour pessah",
                  value: "demande de devis pour pessah",
                },
              ]}
            />
          </LabelBlock>
          {demande && (
            <Link href={"/dashboard/produits/"} target="_blank">
              <Button type="button" icon={ArrowBigRight} variant="primary">
                Aller vers la demande
              </Button>
            </Link>
          )}
        </div>

        <div className="flex gap-2">
          <LabelBlock
            className={{
              content: "bg-[#e4e4e4]",
            }}
            label="Action commerciale"
          >
            <Select
              options={[{ label: "Rappel le 18/02/2025", value: "rappel" }]}
            />
          </LabelBlock>
          <Button
            type="button"
            className="bg-[#3da76a]"
            icon={AlarmClockCheck}
            variant="transparent"
            onClick={() => setIsModalOpen(true)}
          />
          <Button type="button" icon={CircleX} variant="primary" />
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Nouvelle action commerciale"
        classNames={{
          modal: "flex items-center justify-center",
          content: "max-w-3xl mx-auto",
        }}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <LabelBlock label="Nom">
              <Input
                type="text"
                placeholder="Entrez le nom"
                {...register("nom")}
                className={`px-4 py-2 w-full ${
                  errors.nom ? "border-red-500" : ""
                }`}
              />
              {errors.nom && (
                <span className="text-red-500 text-sm mt-1">
                  {errors.nom.message}
                </span>
              )}
            </LabelBlock>

            <LabelBlock label="Prénom">
              <Input
                type="text"
                placeholder="Entrez le prénom"
                {...register("prenom")}
                className={`px-4 py-2 w-full ${
                  errors.prenom ? "border-red-500" : ""
                }`}
              />
              {errors.prenom && (
                <span className="text-red-500 text-sm mt-1">
                  {errors.prenom.message}
                </span>
              )}
            </LabelBlock>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <LabelBlock label="Téléphone">
              <Input
                type="tel"
                placeholder="Entrez le téléphone"
                {...register("phone")}
                className={`px-4 py-2 w-full ${
                  errors.phone ? "border-red-500" : ""
                }`}
              />
              {errors.phone && (
                <span className="text-red-500 text-sm mt-1">
                  {errors.phone.message}
                </span>
              )}
            </LabelBlock>

            <LabelBlock label="Email">
              <Input
                type="email"
                placeholder="Entrez l'email"
                {...register("email")}
                className={`px-4 py-2 w-full ${
                  errors.email ? "border-red-500" : ""
                }`}
              />
              {errors.email && (
                <span className="text-red-500 text-sm mt-1">
                  {errors.email.message}
                </span>
              )}
            </LabelBlock>
          </div>

          <LabelBlock label="Titre de l'action">
            <Input
              type="text"
              placeholder="Entrez le titre"
              {...register("titre")}
              className={`px-4 py-2 w-full ${
                errors.titre ? "border-red-500" : ""
              }`}
            />
            {errors.titre && (
              <span className="text-red-500 text-sm mt-1">
                {errors.titre.message}
              </span>
            )}
          </LabelBlock>

          <div className="w-full">
            <InfoBlock {...register("observation")} />
            {errors.observation && (
              <span className="text-red-500 text-sm mt-1">
                {errors.observation.message}
              </span>
            )}
          </div>

          <div className="flex justify-end gap-4 pt-4">
            <Button
              type="button"
              variant="transparent"
              className="bg-red-500 hover:bg-red-600 text-white px-6"
              onClick={() => setIsModalOpen(false)}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="bg-[#0D7D4C] hover:bg-[#0a6b41] text-white px-6"
            >
              Sauvegarder
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export default Commercial;
