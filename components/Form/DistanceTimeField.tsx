import React from "react";
import { Trash2, Plus } from "lucide-react";
import { UseFieldArrayReturn, UseFormRegister } from "react-hook-form";
import { twMerge } from "tailwind-merge";
import LabelBlock from "./LabelBlock";
import { HostingFormData } from "@/types/hosting";
import { AddressData } from "@/components/GoogleAddressAutocomplete";
import { useHostingContext } from "@/contexts/hostingContext";
import GoogleAutocompletCustom from "../GoogleAutocompletCustom";

interface DistanceTimeFieldProps {
  register: UseFormRegister<any>;
  errors?: any;
  name: string;
  className?: {
    container?: string;
    content?: string;
    addField?: string;
    inputContainer?: string;
  };
  hideAddButton?: boolean;
  methods: UseFieldArrayReturn<HostingFormData, "distances">;
  values?: HostingFormData;
  selectedCountry?: string;
}

function DistanceTimeField({
  register,
  errors,
  name,
  hideAddButton = false,
  className,
  methods,
  values,
  selectedCountry,
}: DistanceTimeFieldProps) {
  const { fields, append, remove, update } = methods;
  const { setLatitude, setLongitude } = useHostingContext();

  const handleAddField = () => {
    append({ place: "", distance: "", hours: "00", minutes: "00" });
  };

  const handleRemoveField = (indexToRemove: number) => {
    if (fields[indexToRemove].dbId === undefined) {
      remove(indexToRemove);
    } else {
      update(indexToRemove, {
        ...fields[indexToRemove],
        toDelete: true,
      });
    }
  };

  const handleAddressSelected = (address: AddressData, index: number) => {
    update(index, {
      ...fields[index],
      place: address.fullAddress,
    });
    setLatitude(address.lat);
    setLongitude(address.lng);

    calculateDistanceAndTime(address, index);
  };

  const calculateDistanceAndTime = (address: AddressData, index: number) => {
    if (typeof google !== "undefined" && google.maps) {
      const service = new google.maps.DistanceMatrixService();

      service.getDistanceMatrix(
        {
          origins: [
            new google.maps.LatLng(values?.latitude, values?.longitude),
          ],
          destinations: [new google.maps.LatLng(address.lat, address.lng)],
          travelMode: google.maps.TravelMode.DRIVING,
          unitSystem: google.maps.UnitSystem.METRIC,
          avoidHighways: false,
          avoidTolls: false,
        },
        (response, status) => {
          if (status === google.maps.DistanceMatrixStatus.OK && response) {
            const element = response.rows[0].elements[0];

            if (element.status === "OK") {
              const distanceText = element.distance?.text;
              const durationValue = element.duration?.value;

              const distanceKm =
                distanceText?.replace(" km", "").replace(",", ".") || "";

              if (durationValue) {
                const totalMinutes = Math.round(durationValue / 60);
                const hours = Math.floor(totalMinutes / 60);
                const minutes = totalMinutes % 60;

                update(index, {
                  ...fields[index],
                  place: address.fullAddress,
                  distance: distanceKm,
                  hours: hours.toString().padStart(2, "0"),
                  minutes: minutes.toString().padStart(2, "0"),
                });
              }
            }
          } else {
            const distance = calculateStraightLineDistance(
              values?.latitude,
              values?.longitude,
              address.lat,
              address.lng
            );

            update(index, {
              ...fields[index],
              place: address.fullAddress,
              distance: distance.toFixed(1),
            });
          }
        }
      );
    }
  };

  const calculateStraightLineDistance = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const hoursOptions = Array.from({ length: 24 }, (_, i) =>
    i.toString().padStart(2, "0")
  );

  const minutesOptions = Array.from({ length: 60 }, (_, i) =>
    i.toString().padStart(2, "0")
  );

  return (
    <div className={twMerge("space-y-2", className?.container)}>
      <div
        className={twMerge(
          "flex items-center justify-end mb-4",
          className?.addField
        )}
      >
        {!hideAddButton && (
          <button
            type="button"
            onClick={handleAddField}
            className="bg-blue-500 text-white p-2 rounded flex items-center"
          >
            <Plus size={16} className="mr-1" /> Ajouter une distance
          </button>
        )}
      </div>

      {fields.map((field, index) => {
        if (field.toDelete) {
          return null;
        }
        return (
          <div
            key={field.id}
            className={twMerge(
              "flex items-center space-x-2 mb-2 bg-gray-50 p-4 rounded-lg",
              className?.content
            )}
          >
            <div className="flex-1 grid grid-cols-[2fr_1fr_2fr] gap-1 items-center">
              <LabelBlock
                error={errors?.[name]?.[index]?.place?.message}
                label="Lieu"
                className={{
                  container: "w-full",
                  containerOuter: "w-full max-w-none",
                }}
              >
                <GoogleAutocompletCustom
                  onAddressSelected={(address) =>
                    handleAddressSelected(address, index)
                  }
                  className="w-full p-2 border rounded"
                  placeholder="Rechercher un lieu"
                  defaultValue={field.place}
                  selectedCountry={selectedCountry}
                />

                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    className="w-[50px] p-2 border rounded"
                    placeholder="Distance"
                    {...register(`${name}.${index}.distance`)}
                  />
                  <span className="text-gray-500">KM</span>
                </div>

                <div className="flex items-center space-x-2">
                  <select
                    className="p-2 border rounded"
                    {...register(`${name}.${index}.hours`)}
                  >
                    {hoursOptions.map((hour) => (
                      <option key={hour} value={hour}>
                        {hour}
                      </option>
                    ))}
                  </select>
                  <span className="text-gray-500">H</span>
                  <select
                    className="p-2 border rounded"
                    {...register(`${name}.${index}.minutes`)}
                  >
                    {minutesOptions.map((minute) => (
                      <option key={minute} value={minute}>
                        {minute}
                      </option>
                    ))}
                  </select>
                </div>
              </LabelBlock>
            </div>

            <button
              type="button"
              onClick={() => handleRemoveField(index)}
              className="text-red-500 hover:text-red-700"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}

      {errors?.[name] && (
        <p className="text-red-500 text-sm mt-1">{errors[name].message}</p>
      )}
    </div>
  );
}

export default DistanceTimeField;
