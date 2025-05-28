"use client";
import { useState } from "react";
import LabelBlock from "@/components/Form/LabelBlock";
import Select from "../Form/Select";
import {
  ClientAndDBData,
  CommercialActionFormData,
  commercialActionSchema,
} from "@/types/client";
import Link from "next/link";
import { removeLocalStorage, setLocalStorage } from "@/utils/localStorage";
import Button from "../Button";
import { AlarmClockCheck, ArrowBigRight, Trash2 } from "lucide-react";
import { Modal } from "../ui/Modal";
import Input from "../Form/Input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import InfoBlock from "@/components/Form/InfoBlock";
import { formatDate } from "@/utils/date";

const Commercial = (client: ClientAndDBData) => {
  const [demande, setDemande] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [actions, setActions] = useState<CommercialActionFormData[]>(
    client.commercialActions || []
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
  } = useForm<CommercialActionFormData>({
    resolver: zodResolver(commercialActionSchema),
    defaultValues: {
      firstName: client.firstName,
      lastName: client.lastName,
      phone: client.phone,
      email: client.email,
    },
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

  const handleEdit = (action: CommercialActionFormData, index: number) => {
    setEditingIndex(index);
    Object.entries(action).forEach(([key, value]) => {
      if (key === "date" && value instanceof Date) {
        const formattedDate = value.toISOString().split("T")[0];
        setValue(key as keyof CommercialActionFormData, formattedDate);
      } else {
        setValue(key as keyof CommercialActionFormData, value);
      }
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data: CommercialActionFormData) => {
    data.date = data.date ? new Date(data.date) : null;
    let response: Response;
    let newAction: CommercialActionFormData;
    try {
      if (editingIndex !== null) {
        response = await fetch(`/api/commercial-actions/`, {
          method: "PUT",
          body: JSON.stringify({ ...data }),
        });
        setActions(
          actions.map((action, index) =>
            index === editingIndex ? { ...data } : action
          )
        );
        setMessage("Action commerciale modifiée avec succès");
      } else {
        // Add new action
        response = await fetch("/api/commercial-actions", {
          method: "POST",
          body: JSON.stringify({ ...data, clientId: client.id }),
        });

        newAction = await response.json();

        setMessage("Action commerciale créée avec succès");
      }
    } catch (error) {
      console.error(
        "Erreur lors de la création ou de la modification de l'action commerciale",
        error
      );
      setError(true);
      setMessage(
        "Erreur lors de la création ou de la modification de l'action commerciale"
      );
    }

    if (response.ok) {
      setIsModalOpen(false);
      setEditingIndex(null);
      setSuccess(true);

      if (editingIndex !== null) {
        setActions(
          actions.map((action, index) =>
            index === editingIndex ? { ...data } : action
          )
        );
      } else {
        setActions([...actions, newAction]);
      }

      reset();
    } else {
      console.error("Erreur lors de la création de l'action commerciale");
      setError(true);
      setMessage(
        "Erreur lors de la création ou de la modification de l'action commerciale"
      );
    }
  };

  const handleDelete = async (index: number, e: React.MouseEvent) => {
    const confirmed = confirm("Voulez-vous vraiment supprimer cette action?");
    if (!confirmed) return;
    e.stopPropagation();
    try {
      const response = await fetch(`/api/commercial-actions/`, {
        method: "DELETE",
        body: JSON.stringify({
          id: actions[index].id,
          clientId: client.id,
        }),
      });

      if (response.ok) {
        setActions(actions.filter((_, i) => i !== index));
      }
      setMessage("Action commerciale supprimée avec succès");
      setSuccess(true);
    } catch (error) {
      console.error(
        "Erreur lors de la suppression de l'action commerciale",
        error
      );
      setMessage("Erreur lors de la suppression de l'action commerciale");
      setError(true);
    }
  };

  const handleOpenModal = () => {
    setEditingIndex(null);
    reset();
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-start gap-4">
        <div className="flex gap-2">
          <LabelBlock
            className={{
              content: "bg-[#e4e4e4]",
            }}
            label="Demande"
          >
            <Select
              onChange={handleDemande}
              value={demande}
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

        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <LabelBlock
              className={{
                content: "bg-[#e4e4e4]",
              }}
              label="Action commerciale"
            >
              Ajouter une action commerciale
            </LabelBlock>
            <Button
              type="button"
              className="bg-[#3da76a]"
              icon={AlarmClockCheck}
              variant="transparent"
              onClick={handleOpenModal}
            />
            {/* <Button type="button" icon={CircleX} variant="primary" /> */}
          </div>

          {actions.length > 0 && (
            <div className="w-full h-32 overflow-y-auto bg-gray-50 rounded-md">
              <div className="p-3 space-y-2">
                {actions.map(
                  (action: CommercialActionFormData, index: number) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-white p-2 rounded shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleEdit(action, index)}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="text-sm font-medium truncate">
                          {action.title}
                        </span>
                        <span className="text-xs text-gray-500 shrink-0">
                          {action.date && formatDate(action.date)}
                        </span>
                        <span className="text-xs text-gray-600 truncate">
                          {action.lastName} {action.firstName}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="transparent"
                        className="text-red-500 hover:bg-red-50 shrink-0"
                        icon={Trash2}
                        onClick={(e) => handleDelete(index, e)}
                      />
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingIndex(null);
          reset();
        }}
        title={
          editingIndex !== null
            ? "Modifier l'action commerciale"
            : "Nouvelle action commerciale"
        }
        classNames={{
          modal: "flex items-center justify-center",
          content: "max-w-3xl mx-auto",
        }}
      >
        <form className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <LabelBlock error={errors.lastName?.message} label="Nom">
              <Input
                type="text"
                placeholder="Entrez le nom"
                {...register("lastName")}
                className={`px-4 py-2 w-full ${
                  errors.lastName ? "border-red-500" : ""
                }`}
              />
            </LabelBlock>

            <LabelBlock error={errors.firstName?.message} label="Prénom">
              <Input
                type="text"
                placeholder="Entrez le prénom"
                {...register("firstName")}
                className={`px-4 py-2 w-full ${
                  errors.firstName ? "border-red-500" : ""
                }`}
              />
            </LabelBlock>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <LabelBlock error={errors.phone?.message} label="Téléphone">
              <Input
                type="tel"
                placeholder="Entrez le téléphone"
                {...register("phone")}
                className={`px-4 py-2 w-full ${
                  errors.phone ? "border-red-500" : ""
                }`}
              />
            </LabelBlock>

            <LabelBlock error={errors.email?.message} label="Email">
              <Input
                type="email"
                placeholder="Entrez l'email"
                {...register("email")}
                className={`px-4 py-2 w-full ${
                  errors.email ? "border-red-500" : ""
                }`}
              />
            </LabelBlock>
          </div>

          <LabelBlock error={errors.title?.message} label="Titre de l'action">
            <Input
              type="text"
              placeholder="Entrez le titre"
              {...register("title")}
              className={`px-4 py-2 w-full ${
                errors.title ? "border-red-500" : ""
              }`}
            />
          </LabelBlock>

          <LabelBlock error={errors.date?.message} label="Date de l'action">
            <Input
              type="date"
              placeholder="Entrez la date"
              {...register("date")}
              className={`px-4 py-2 w-full ${
                errors.date ? "border-red-500" : ""
              }`}
            />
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
              disabled={isSubmitting}
              onClick={handleSubmit(onSubmit, (errors) => {
                console.log("errors submit", errors);
              })}
              className="bg-[#0D7D4C] hover:bg-[#0a6b41] text-white px-6 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Sauvegarder
            </Button>
          </div>
        </form>
      </Modal>
      {success && (
        <div className="fixed bottom-4 right-4">
          <Modal
            isOpen={success}
            onClose={() => setSuccess(false)}
            title="Action commerciale"
          >
            <p>{message}</p>
          </Modal>
        </div>
      )}

      {error && (
        <div className="fixed bottom-4 right-4">
          <Modal
            isOpen={error}
            onClose={() => setError(false)}
            title="Action commerciale"
          >
            <p>{message}</p>
          </Modal>
        </div>
      )}
    </div>
  );
};

export default Commercial;
