import React from "react";
import { Trash2, Plus, Search } from "lucide-react";
import { UseFieldArrayReturn, UseFormRegister } from "react-hook-form";
import { twMerge } from "tailwind-merge";
import LabelBlock from "./LabelBlock";
import { HostingFormData } from "@/types/hosting";
import { AddressData } from "@/components/GoogleAddressAutocomplete";
import { useHostingContext } from "@/contexts/hostingContext";
import GoogleAutocompletCustom from "../GoogleAutocompletCustom";
import { calculateDistanceAndTime } from "@/utils/distance";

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
      lat: address.lat,
      lng: address.lng,
    });

    calculateDistanceAndTimeForField(address, index);
  };

  const handleSetAsMainLocation = (index: number) => {
    const field = fields[index];

    if (field.lat && field.lng) {
      setLatitude(field.lat);
      setLongitude(field.lng);
    } else {
    }
  };

  const calculateDistanceAndTimeForField = (
    address: AddressData,
    index: number
  ) => {
    if (values?.latitude && values?.longitude) {
      calculateDistanceAndTime(
        values.latitude,
        values.longitude,
        address.lat,
        address.lng,
        (distance, hours, minutes) => {
          update(index, {
            ...fields[index],
            place: address.fullAddress,
            distance: distance,
            hours: hours,
            minutes: minutes,
            lat: address.lat,
            lng: address.lng,
          });
        }
      );
    }
  };

  const hoursOptions = Array.from({ length: 24 }, (_, i) =>
    i.toString().padStart(2, "0")
  );

  const minutesOptions = Array.from({ length: 60 }, (_, i) =>
    i.toString().padStart(2, "0")
  );

  return (
    <div className={twMerge("w-full space-y-4", className?.container)}>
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

      <div className="flex flex-wrap gap-4">
        {fields.map((field, index) => {
          if (field.toDelete) {
            return null;
          }
          return (
            <div
              key={field.id}
              className={twMerge(
                "w-[calc(50%-0.5rem)] bg-gray-50 p-4 rounded-lg",
                className?.content
              )}
            >
              <div className="w-full space-y-3">
                <LabelBlock
                  error={errors?.[name]?.[index]?.place?.message}
                  label="Lieu"
                  className={{
                    container: "w-full",
                    containerOuter: "w-full max-w-none",
                  }}
                >
                  <div className="w-full flex items-center space-x-2">
                    <GoogleAutocompletCustom
                      onAddressSelected={(address) =>
                        handleAddressSelected(address, index)
                      }
                      className="flex-1 min-w-0 p-2 border rounded"
                      placeholder="Rechercher un lieu"
                      defaultValue={field.place}
                      selectedCountry={selectedCountry}
                    />
                    <button
                      type="button"
                      onClick={() => handleSetAsMainLocation(index)}
                      className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 flex-shrink-0"
                      title="Utiliser comme localisation principale"
                    >
                      <Search size={16} />
                    </button>
                  </div>
                </LabelBlock>

                <div className="flex items-center justify-between space-x-3">
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      className="w-20 p-3 border rounded font-bold text-base"
                      placeholder="Dist"
                      {...register(`${name}.${index}.distance`)}
                    />
                    <span className="text-gray-500 text-sm font-bold">KM</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <select
                      className="p-3 border rounded text-base font-bold"
                      {...register(`${name}.${index}.hours`)}
                    >
                      {hoursOptions.map((hour) => (
                        <option key={hour} value={hour}>
                          {hour}
                        </option>
                      ))}
                    </select>
                    <span className="text-gray-500 text-sm font-bold">H</span>
                    <select
                      className="p-3 border rounded text-base font-bold"
                      {...register(`${name}.${index}.minutes`)}
                    >
                      {minutesOptions.map((minute) => (
                        <option key={minute} value={minute}>
                          {minute}
                        </option>
                      ))}
                    </select>
                    <span className="text-gray-500 text-sm font-bold">MIN</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveField(index)}
                    className="text-red-500 hover:text-red-700 flex-shrink-0 p-1"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                <input
                  type="hidden"
                  {...register(`${name}.${index}.lat`, { valueAsNumber: true })}
                  value={field.lat || ""}
                />
                <input
                  type="hidden"
                  {...register(`${name}.${index}.lng`, { valueAsNumber: true })}
                  value={field.lng || ""}
                />
              </div>
            </div>
          );
        })}
      </div>

      {errors?.[name] && (
        <p className="text-red-500 text-sm mt-1">{errors[name].message}</p>
      )}
    </div>
  );
}

export default DistanceTimeField;
