"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import LabelBlock from "@/components/Form/LabelBlock";
import { Key, Trash2, Pencil, Check, X, Loader2 } from "lucide-react";
import { useState } from "react";
import Button from "@/components/ui/Button";
import { toast } from "@/components/ui/use-toast";

const variousInfosHostingSchema = z.object({
  key: z.string().min(1, "La clé est requise"),
});

type VariousInfosHostingFormData = z.infer<typeof variousInfosHostingSchema>;

interface VariousInfosHostingFormProps {
  initialKeys: Array<{ id: string; key: string }>;
}

const VariousInfosHostingForm = ({
  initialKeys,
}: VariousInfosHostingFormProps) => {
  const [keys, setKeys] =
    useState<Array<{ id: string; key: string }>>(initialKeys);
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [actionInProgress, setActionInProgress] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<VariousInfosHostingFormData>({
    resolver: zodResolver(variousInfosHostingSchema),
  });

  const onSubmit = async (data: VariousInfosHostingFormData) => {
    try {
      setIsLoading(true);
      setActionInProgress(true);

      const response = await fetch("/api/settings/various-infos-hosting", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.error) {
        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
        return;
      }

      if (!response.ok) {
        throw new Error(result.error || "Une erreur est survenue");
      }

      setKeys((prev) => [...prev, result]);
      reset();
      toast({
        title: "Succès",
        description: "La clé a été ajoutée avec succès",
      });
    } catch (error) {
      console.error("Erreur lors de l'ajout de la clé:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter la clé",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setActionInProgress(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setActionInProgress(true);

      const response = await fetch(
        `/api/settings/various-infos-hosting/${id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Une erreur est survenue");
      }

      setKeys((prev) => prev.filter((key) => key.id !== id));
      toast({
        title: "Succès",
        description: "La clé a été supprimée avec succès",
      });
    } catch (error) {
      console.error("Erreur lors de la suppression de la clé:", error);
      toast({
        title: "Erreur",
        description: "Impossible de supprimer la clé",
        variant: "destructive",
      });
    } finally {
      setActionInProgress(false);
    }
  };

  const startEdit = (key: { id: string; key: string }) => {
    setEditingId(key.id);
    setEditValue(key.key);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue("");
  };

  const handleEdit = async (id: string) => {
    if (!editValue.trim()) {
      toast({
        title: "Erreur",
        description: "La clé ne peut pas être vide",
        variant: "destructive",
      });
      return;
    }

    try {
      setActionInProgress(true);

      const response = await fetch(
        `/api/settings/various-infos-hosting/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ key: editValue }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Une erreur est survenue");
      }

      setKeys((prev) =>
        prev.map((key) => (key.id === id ? { ...key, key: editValue } : key))
      );

      setEditingId(null);
      setEditValue("");

      toast({
        title: "Succès",
        description: "La clé a été modifiée avec succès",
      });
    } catch (error) {
      console.error("Erreur lors de la modification de la clé:", error);
      toast({
        title: "Erreur",
        description: "Impossible de modifier la clé",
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
          label="Nouvelle clé"
          icon={Key}
          error={errors.key?.message}
          className={{
            label: "bg-secondary after:bg-secondary",
          }}
        >
          <input
            {...register("key")}
            className="w-full p-2 outline-none"
            placeholder="Entrez une nouvelle clé"
            disabled={actionInProgress}
          />
        </LabelBlock>
        <Button
          type="submit"
          text="Ajouter"
          className="btn-primary"
          isLoading={isLoading}
          disabled={actionInProgress}
          children={null}
          icon={null}
          link={null}
          onClick={null}
          div={false}
          loadingClass=""
          iconPosition="left"
          iconClass=""
        />
      </form>

      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">Clés existantes</h2>
        <div className="grid gap-2">
          {keys.map((key) => (
            <div
              key={key.id}
              className="flex items-center justify-between p-4 bg-gray-100 rounded-md"
            >
              {editingId === key.id ? (
                <>
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="flex-1 p-1 mr-2 border rounded"
                    disabled={actionInProgress}
                  />
                  <div className="flex gap-2">
                    {actionInProgress ? (
                      <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
                    ) : (
                      <>
                        <button
                          onClick={() => handleEdit(key.id)}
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
                  <span>{key.key}</span>
                  <div className="flex gap-2">
                    {actionInProgress ? (
                      <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
                    ) : (
                      <>
                        <button
                          onClick={() => startEdit(key)}
                          className="text-blue-500 hover:text-blue-700 transition-colors"
                        >
                          <Pencil className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(key.id)}
                          className="text-red-500 hover:text-red-700 transition-colors"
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

export default VariousInfosHostingForm;
