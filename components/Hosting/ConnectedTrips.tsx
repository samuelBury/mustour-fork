"use client";

import { useState } from "react";
import useSWR from "swr";
import { Trash2, Hotel, Package } from "lucide-react";
import {
  getHostingTrips,
  unlinkHostingFromTrip,
} from "@/actions/hosting.actions";
import { toast } from "@/components/ui/use-toast";
import Button from "@/components/Button";

interface ConnectedTripHosting {
  id: string;
  tripId: string;
  tripName: string;
  tripCode?: string;
  order: number;
}

interface ConnectedTripsHostingProps {
  hostingId?: string;
  isEdit?: boolean;
}

export const ConnectedTripsHosting = ({
  hostingId,
  isEdit,
}: ConnectedTripsHostingProps) => {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data, error, isLoading, mutate } = useSWR(
    hostingId ? `hosting-trips-${hostingId}` : null,
    async () => {
      if (!hostingId) return { success: false, data: [] };
      return await getHostingTrips(hostingId);
    },
    {
      revalidateOnFocus: false,
    }
  );

  const handleUnlink = async (
    tripAccommodationId: string,
    tripName: string
  ) => {
    if (
      !confirm(
        `Voulez-vous vraiment retirer cet hébergement du voyage "${tripName}" ?`
      )
    ) {
      return;
    }

    setDeletingId(tripAccommodationId);

    try {
      const result = await unlinkHostingFromTrip(tripAccommodationId);

      if (result.success) {
        toast({
          title: "Association supprimée",
          description: `L'hébergement a été retiré du voyage "${tripName}"`,
        });

        // Refresh the list
        mutate();
      } else {
        toast({
          title: "Erreur",
          description: result.error || "Impossible de supprimer l'association",
          status: "error",
        });
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue lors de la suppression",
        status: "error",
      });
    } finally {
      setDeletingId(null);
    }
  };

  if (!hostingId || !isEdit) return null;

  const trips: ConnectedTripHosting[] = data?.data || [];

  if (!isLoading && trips.length === 0) {
    return null;
  }

  return isLoading ? (
    <div className="flex items-center justify-center py-4">
      <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
      <span className="ml-2 text-gray-500">Chargement des voyages...</span>
    </div>
  ) : error ? (
    <div className="text-red-500 py-2">
      Erreur lors du chargement des voyages
    </div>
  ) : (
    <div className="flex gap-4">
      {trips.map((trip) => (
        <div
          key={trip.id}
          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
        >
          <div className="flex items-center space-x-3">
            <Hotel className="w-5 h-5 text-blue-500" />
            <div>
              <div className="font-medium text-gray-900">{trip.tripName}</div>
              {trip.tripCode && (
                <div className="text-sm text-gray-500">
                  Code: {trip.tripCode}
                </div>
              )}
            </div>
          </div>

          <Button
            variant="transparent"
            onClick={() => handleUnlink(trip.id, trip.tripName)}
            disabled={deletingId === trip.id}
            className="p-2 hover:bg-red-50 text-red-500 hover:text-red-600 disabled:opacity-50"
            title="Retirer de ce voyage"
          >
            {deletingId === trip.id ? (
              <div className="w-4 h-4 border-2 border-red-300 border-t-red-600 rounded-full animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
          </Button>
        </div>
      ))}
    </div>
  );
};

export default ConnectedTripsHosting;
