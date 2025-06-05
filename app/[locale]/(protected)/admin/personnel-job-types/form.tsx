"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import LabelBlock from "@/components/Form/LabelBlock";
import { Briefcase, Trash2, Pencil, Check, X, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";
import {
  getPersonnelJobTypes,
  createPersonnelJobType,
  updatePersonnelJobType,
  deletePersonnelJobType,
} from "@/actions/personnelJobTypes";
import { logger } from "@/utils/logger";
import Input from "@/components/Form/Input";
import { SettingValue_personnelJobTypes } from "@prisma/client";

const personnelJobTypeSchema = z.object({
  key: z.string().min(1, "Le nom du métier est requis"),
});

type PersonnelJobTypeFormData = z.infer<typeof personnelJobTypeSchema>;

interface PersonnelJobTypesFormProps {
  initialJobTypes?: SettingValue_personnelJobTypes[];
}

const PersonnelJobTypesForm = ({
  initialJobTypes = [],
}: PersonnelJobTypesFormProps) => {
  const [jobTypes, setJobTypes] =
    useState<SettingValue_personnelJobTypes[]>(initialJobTypes);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [actionInProgress, setActionInProgress] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<PersonnelJobTypeFormData>({
    resolver: zodResolver(personnelJobTypeSchema),
  });

  const loadJobTypes = async () => {
    try {
      const types = await getPersonnelJobTypes();
      setJobTypes(types);
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de charger les types de métiers",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    loadJobTypes();
  }, []);

  const onSubmit = async (data: PersonnelJobTypeFormData) => {
    try {
      setActionInProgress(true);

      const newJobType = await createPersonnelJobType(data.key);
      setJobTypes((prev) => [...prev, newJobType]);
      reset();
      toast({
        title: "Succès",
        description: "Le type de métier a été ajouté avec succès",
      });
    } catch (error) {
      logger({
        message: "Failed to add personnel job type",
        context: error,
      }).error();
      toast({
        title: "Erreur",
        description:
          error instanceof Error
            ? error.message
            : "Impossible d'ajouter le type de métier",
        variant: "destructive",
      });
    } finally {
      setActionInProgress(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setActionInProgress(true);

      await deletePersonnelJobType(id);
      setJobTypes((prev) => prev.filter((jobType) => jobType.id !== id));
      toast({
        title: "Succès",
        description: "Le type de métier a été supprimé avec succès",
      });
    } catch (error) {
      logger({
        message: "Failed to delete personnel job type",
        context: error,
      }).error();
      toast({
        title: "Erreur",
        description:
          error instanceof Error
            ? error.message
            : "Impossible de supprimer le type de métier",
        variant: "destructive",
      });
    } finally {
      setActionInProgress(false);
    }
  };

  const startEdit = (jobType: { id: string; key: string }) => {
    setEditingId(jobType.id);
    setEditValue(jobType.key);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue("");
  };

  const handleEdit = async (id: string) => {
    if (!editValue.trim()) {
      toast({
        title: "Erreur",
        description: "Le nom du métier ne peut pas être vide",
        variant: "destructive",
      });
      return;
    }

    try {
      setActionInProgress(true);

      await updatePersonnelJobType(id, editValue);
      setJobTypes((prev) =>
        prev.map((jobType) =>
          jobType.id === id ? { ...jobType, key: editValue } : jobType
        )
      );

      setEditingId(null);
      setEditValue("");

      toast({
        title: "Succès",
        description: "Le type de métier a été modifié avec succès",
      });
    } catch (error) {
      logger({
        message: "Failed to update personnel job type",
        context: error,
      }).error();
      toast({
        title: "Erreur",
        description:
          error instanceof Error
            ? error.message
            : "Impossible de modifier le type de métier",
        variant: "destructive",
      });
    } finally {
      setActionInProgress(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <LabelBlock
          label="Nouveau type de métier"
          icon={Briefcase}
          error={errors.key?.message}
          className={{
            label: "bg-secondary after:bg-secondary",
          }}
        >
          <Input
            {...register("key")}
            className="w-full p-2 outline-none"
            placeholder="Ex: Réceptionniste, Chef de cuisine..."
            disabled={actionInProgress}
          />
        </LabelBlock>
        <Button
          type="submit"
          className="btn-primary"
          disabled={actionInProgress}
        >
          Ajouter
        </Button>
      </form>

      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">Types de métiers existants</h2>
        <div className="grid gap-2">
          {jobTypes.map((jobType) => (
            <div
              key={jobType.id}
              className="flex items-center justify-between p-4 bg-gray-100 rounded-md"
            >
              {editingId === jobType.id ? (
                <>
                  <Input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="w-full p-2 outline-none"
                    disabled={actionInProgress}
                  />
                  <div className="flex gap-2">
                    {actionInProgress ? (
                      <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
                    ) : (
                      <>
                        <button
                          onClick={() => handleEdit(jobType.id)}
                          className="text-green-500 hover:text-green-700 transition-colors"
                        >
                          <Check className="w-5 h-5" />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="text-gray-500 hover:text-gray-700 transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <span className="font-medium">{jobType.key}</span>
                  <div className="flex gap-2">
                    {actionInProgress ? (
                      <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
                    ) : (
                      <>
                        <button
                          onClick={() => startEdit(jobType)}
                          className="text-blue-500 hover:text-blue-700 transition-colors"
                          title="Modifier"
                        >
                          <Pencil className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(jobType.id)}
                          className="text-red-500 hover:text-red-700 transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PersonnelJobTypesForm;
