"use client";

import React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2, Home } from "lucide-react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import LabelBlock from "@/components/Form/LabelBlock";
import {
  RoomAvailabilityFormData,
  roomAvailabilityFormSchema,
} from "@/types/hosting";
import { updateRoomAvailabilities } from "@/actions/room-availability";
import { toast } from "@/components/ui/use-toast";

interface RoomAvailabilityFormProps {
  periodId: string | null;
  subPeriodId: string | null;
  initialData: RoomAvailabilityFormData;
  onSuccess?: () => void;
  onCancel?: () => void;
  pricingDateId?: string;
  pricingDate?: string;
}

export default function RoomAvailabilityForm({
  periodId,
  subPeriodId,
  initialData,
  onSuccess,
  onCancel,
  pricingDateId,
  pricingDate,
}: RoomAvailabilityFormProps) {
  console.log("RoomAvailabilityForm", pricingDateId, pricingDate);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    setValue,
  } = useForm<RoomAvailabilityFormData>({
    resolver: zodResolver(roomAvailabilityFormSchema),
    defaultValues: initialData,
  });

  const availabilities = watch("availabilities");

  const handleSelectAll = () => {
    const allSelected = availabilities.every((a) => a.selected);
    setValue(
      "availabilities",
      availabilities.map((a) => ({ ...a, selected: !allSelected }))
    );
  };

  const onSubmit = async (data: RoomAvailabilityFormData) => {
    try {
      const result = await updateRoomAvailabilities(
        periodId,
        subPeriodId,
        data,
        pricingDateId,
        pricingDate
      );

      if (result.success) {
        toast({
          title: "Succès",
          description: result.message,
        });
        onSuccess?.();
      } else {
        toast({
          title: "Erreur",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue lors de la mise à jour",
        variant: "destructive",
      });
    }
  };

  const selectedCount = availabilities.filter((a) => a.selected).length;

  return (
    <>
      {/* Header avec compteur */}
      <div className="flex justify-between items-center">
        <div className="text-sm text-gray-600">
          {selectedCount} chambre{selectedCount > 1 ? "s" : ""} sélectionnée
          {selectedCount > 1 ? "s" : ""} sur {availabilities.length}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleSelectAll}
        >
          {availabilities.every((a) => a.selected)
            ? "Désélectionner tout"
            : "Sélectionner tout"}
        </Button>
      </div>

      {/* Liste des chambres */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {availabilities.map((availability, index) => (
            <div
              key={availability.roomTypeId}
              className={`border rounded-lg p-4 transition-all ${
                availability.selected
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 bg-white"
              }`}
            >
              <div className="flex items-center gap-4">
                {/* Checkbox */}
                <Controller
                  name={`availabilities.${index}.selected`}
                  control={control}
                  render={({ field }) => (
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                    </label>
                  )}
                />

                {/* Room info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Home className="w-4 h-4 text-gray-500" />
                    <span className="font-medium">
                      {availability.roomTypeName}
                    </span>
                  </div>
                  {availability.totalRooms && (
                    <div className="text-xs text-gray-500 mt-1">
                      Max: {availability.totalRooms} chambres
                    </div>
                  )}
                </div>

                {/* Quantity input */}
                <Controller
                  name={`availabilities.${index}.quantity`}
                  control={control}
                  render={({ field }) => (
                    <LabelBlock
                      label="Quantité"
                      error={errors.availabilities?.[index]?.quantity?.message}
                      className={{ containerOuter: "mb-0" }}
                    >
                      <Input
                        type="number"
                        min="0"
                        max={availability.totalRooms || undefined}
                        value={field.value}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 0;
                          field.onChange(value);
                          // Auto-select if quantity > 0
                          if (value > 0 && !availability.selected) {
                            setValue(`availabilities.${index}.selected`, true);
                          }
                        }}
                        disabled={!availability.selected}
                        className="text-center"
                      />
                    </LabelBlock>
                  )}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Annuler
          </Button>
        )}
        <Button
          onClick={handleSubmit(onSubmit, (errors) => {
            console.log("errors", errors);
          })}
          variant="primary"
          disabled={isSubmitting || selectedCount === 0}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Enregistrement...
            </>
          ) : (
            <>
              <Check className="w-4 h-4 mr-2" />
              Valider la sélection
            </>
          )}
        </Button>
      </div>
    </>
  );
}
