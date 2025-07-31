"use client";

import { UseFormRegister, FieldErrors } from "react-hook-form";
import { Mail, Phone, User, X } from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";
import Button from "@/components/Button";
import { ReservationFormData } from "@/types/reservation";

interface TemporaryClientFormProps {
  register: UseFormRegister<ReservationFormData>;
  errors: FieldErrors<ReservationFormData>;
  onCancel: () => void;
}

export const TemporaryClientForm = ({ 
  register, 
  errors, 
  onCancel 
}: TemporaryClientFormProps) => {
  return (
    <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Client temporaire</h3>
        <Button
          type="button"
          variant="transparent"
          size="sm"
          onClick={onCancel}
          className="text-gray-500 hover:text-gray-700"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <LabelBlock
          label="Prénom"
          icon={<User />}
          error={errors.temporaryClient?.firstName?.message}
          className={{ container: "w-full" }}
        >
          <input
            type="text"
            {...register("temporaryClient.firstName")}
            placeholder="Prénom du client"
            className="w-full px-3 py-2 outline-none"
          />
        </LabelBlock>

        <LabelBlock
          label="Nom"
          icon={<User />}
          error={errors.temporaryClient?.lastName?.message}
          className={{ container: "w-full" }}
        >
          <input
            type="text"
            {...register("temporaryClient.lastName")}
            placeholder="Nom du client"
            className="w-full px-3 py-2 outline-none"
          />
        </LabelBlock>

        <LabelBlock
          label="Email"
          icon={<Mail />}
          error={errors.temporaryClient?.email?.message}
          className={{ container: "w-full" }}
        >
          <input
            type="email"
            {...register("temporaryClient.email")}
            placeholder="email@exemple.com (optionnel)"
            className="w-full px-3 py-2 outline-none"
          />
        </LabelBlock>

        <LabelBlock
          label="Téléphone"
          icon={<Phone />}
          error={errors.temporaryClient?.phone?.message}
          className={{ container: "w-full" }}
        >
          <input
            type="tel"
            {...register("temporaryClient.phone")}
            placeholder="+33 6 12 34 56 78 (optionnel)"
            className="w-full px-3 py-2 outline-none"
          />
        </LabelBlock>
      </div>

      <div className="mt-4 p-3 bg-blue-50 rounded-md">
        <p className="text-sm text-blue-700">
          <strong>Note:</strong> Les clients temporaires sont créés uniquement pour cette réservation. 
          Pour une gestion complète du client, utilisez la fiche client.
        </p>
      </div>
    </div>
  );
};