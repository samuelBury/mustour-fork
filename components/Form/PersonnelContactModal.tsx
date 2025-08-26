"use client";
import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal } from "@/components/ui/Modal";
import LabelBlock from "./LabelBlock";
import Input from "./Input";
import Button from "@/components/Button";
import { Mail, Phone, User } from "lucide-react";

const personnelContactSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  phone: z.string()
    .regex(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/, "Numéro de téléphone invalide")
    .optional()
    .or(z.literal(""))
});

type PersonnelContactData = z.infer<typeof personnelContactSchema>;

interface PersonnelContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: PersonnelContactData) => void;
  initialData?: PersonnelContactData;
}

const formColor = "bg-secondary after:bg-secondary";

export default function PersonnelContactModal({
  isOpen,
  onClose,
  onSave,
  initialData
}: PersonnelContactModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm<PersonnelContactData>({
    resolver: zodResolver(personnelContactSchema),
    defaultValues: initialData || {
      name: "",
      email: "",
      phone: ""
    }
  });

  const onSubmit = (data: PersonnelContactData) => {
    onSave(data);
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Coordonnées du personnel"
      classNames={{
        content: "max-w-md"
      }}
    >
       <div className="flex flex-col gap-4">
         <LabelBlock
          label="Nom"
          icon={User}
          error={errors.name?.message}
          className={{
            label: formColor,
          }}
        >
          <Input
            {...register("name")}
            type="text"
            placeholder="Nom complet"
            className="w-full outline-none"
          />
        </LabelBlock>

        <LabelBlock
          label="Email"
          icon={Mail}
          error={errors.email?.message}
          className={{
            label: formColor,
            containerOuter: "w-full"
          }}
        >
          <Input
            {...register("email")}
            type="email"
            placeholder="email@example.com"
            className="w-full outline-none"
          />
        </LabelBlock>

        <LabelBlock
          label="Téléphone"
          icon={Phone}
          error={errors.phone?.message}
          className={{
            label: formColor,
            containerOuter: "w-full"
          }}
        >
          <Input
            {...register("phone")}
            type="tel"
            placeholder="+33 6 12 34 56 78"
            className="w-full outline-none"
          />
        </LabelBlock>

       </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button
            onClick={handleClose}
          >
            Annuler
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit(onSubmit)}
          >
            Sauvegarder
          </Button>
        </div>
    </Modal>
  );
}