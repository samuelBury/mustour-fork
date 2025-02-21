"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { toast } from "@/components/ui/use-toast";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import Button from "@/components/Button";

const referenceSchema = z.object({
  prefix: z.string().min(1, "Le préfixe est requis"),
  fetishNumber: z.number().min(0, "Le numéro fétiche doit être positif"),
  startNumber: z.number().min(0, "Le numéro de départ doit être positif"),
  currentYear: z.boolean(),
});

type ReferenceFormData = z.infer<typeof referenceSchema>;

const ReferenceForm = ({ reference }: { reference: ReferenceFormData }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReferenceFormData>({
    resolver: zodResolver(referenceSchema),
    defaultValues: {
      prefix: reference?.prefix,
      fetishNumber: reference?.fetishNumber,
      startNumber: reference?.startNumber,
      currentYear: reference?.currentYear,
    },
  });

  const onSubmit = async (data: ReferenceFormData) => {
    try {
      const response = await fetch("/api/settings/reference", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Une erreur est survenue");
      }

      toast({ title: result.message, status: "success" });
    } catch (error) {
      toast({
        title:
          error instanceof Error ? error.message : "Une erreur est survenue",
        status: "error",
      });
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4 max-w-4xl mx-auto p-4"
    >
      <div className="flex gap-4 flex-wrap">
        <LabelBlock label="Préfixe" error={errors.prefix?.message}>
          <Input
            type="text"
            placeholder="Entrez le préfixe"
            {...register("prefix")}
          />
        </LabelBlock>

        <LabelBlock label="Numéro fétiche" error={errors.fetishNumber?.message}>
          <Input
            type="number"
            placeholder="Entrez le numéro fétiche"
            {...register("fetishNumber", { valueAsNumber: true })}
          />
        </LabelBlock>

        <LabelBlock
          label="Numéro de départ"
          error={errors.startNumber?.message}
        >
          <Input
            type="number"
            placeholder="Entrez le numéro de départ"
            {...register("startNumber", { valueAsNumber: true })}
          />
        </LabelBlock>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          {...register("currentYear")}
          className="w-4 h-4"
        />
        <label>Utiliser l'année en cours</label>
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="bg-teal-700 text-white px-4 py-2 rounded-md hover:bg-teal-800 disabled:opacity-50 transition-colors"
      >
        {isSubmitting ? "Enregistrement en cours..." : "Enregistrer"}
      </Button>
    </form>
  );
};

export default ReferenceForm;
