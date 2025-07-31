"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DeleteIcon } from "@/components/icons";
import Button from "@/components/Button";
import { deleteReservation } from "@/actions/reservationActions";
import { toast } from "@/components/ui/use-toast";

interface ReservationActionsProps {
  reservationId: string;
}

export default function ReservationActions({ reservationId }: ReservationActionsProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette réservation ?")) return;

    setIsDeleting(true);
    try {
      const result = await deleteReservation(reservationId);
      if (result.success) {
        toast({
          title: "Réservation supprimée",
          description: "La réservation a été supprimée avec succès",
        });
        router.push("/dashboard/reservation");
      } else {
        toast({
          title: "Erreur",
          description: result.error || "Impossible de supprimer la réservation",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue",
        variant: "destructive"
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="absolute top-6 right-6">
      <Button
        variant="secondary"
        onClick={handleDelete}
        disabled={isDeleting}
        className="bg-red-500 hover:bg-red-600 text-white"
      >
        <DeleteIcon className="w-4 h-4 mr-2" />
        {isDeleting ? "Suppression..." : "Supprimer"}
      </Button>
    </div>
  );
}