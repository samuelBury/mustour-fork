"use client";

import Button from "@/components/Button";
import TagInput from "@/components/Form/TagInput";
import { toast } from "@/components/ui/use-toast";
import { useState } from "react";

const ReservationClassForm = ({ initialData }: { initialData: string[] }) => {
  const [reservationClasses, setReservationClasses] = useState<string[]>(
    initialData || []
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleSave = async (values: string[]) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/settings/flight/reservationClass", {
        method: "POST",
        body: JSON.stringify({ items: values }),
      });

      if (!response.ok) {
        throw new Error("Failed to save reservation classes");
      }

      toast({
        title: "Enregistrement réussi",
        description:
          "Les classes de réservation ont été enregistrées avec succès",
      });
    } catch (error) {
      toast({
        title: "Erreur lors de l'enregistrement",
        description: "Veuillez réessayer",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }

    setIsLoading(false);
  };

  return (
    <div>
      <h2 className="text-lg font-semibold">Classes de réservation</h2>
      <TagInput
        value={reservationClasses}
        onChange={setReservationClasses}
        placeholder="Ex: J, E, B, F"
      />
      <Button
        onClick={() => handleSave(reservationClasses)}
        className="mt-2"
        disabled={isLoading}
      >
        {isLoading ? "Enregistrement..." : "Enregistrer"}
      </Button>
    </div>
  );
};

export default ReservationClassForm;
