import { Icon } from "@iconify/react";
import { twMerge } from "tailwind-merge";

interface SeatsInfoProps {
  totalSeats?: number;
  availableSeats?: number;
  allocatedSeats?: number;
  optionSeats?: number;
  remainingSeats?: number;
}

export default function SeatsInfo({
  totalSeats,
  availableSeats,
  allocatedSeats,
  optionSeats,
  remainingSeats,
}: SeatsInfoProps) {
  const seatData = [
    {
      label: "Nombre de Places Totales",
      value: totalSeats,
      icon: "mdi:seat", // siège "plein"
      colorClass: "text-black",
    },
    {
      label: "Nombre de Places Disponibles",
      value: availableSeats,
      icon: "mdi:seat-outline", // siège "vide"
      colorClass: "text-red-500",
    },
    {
      label: "Nombre de Places Allotées",
      value: allocatedSeats,
      icon: "mdi:seat",
      colorClass: "text-blue-500",
    },
    {
      label: "Nombre de Places en Option",
      value: optionSeats,
      icon: "mdi:seat-outline",
      colorClass: "text-gray-500",
    },
    {
      label: "Nombre de Places Restantes",
      value: remainingSeats,
      icon: "mdi:seat",
      colorClass: "text-green-500",
    },
  ];

  return (
    <div className="bg-[#D2C0AE] p-4 flex flex-wrap gap-4 justify-around items-center">
      {seatData.map((item) => (
        <div
          key={item.label}
          className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-black"
        >
          <Icon icon={item.icon} className="w-7 h-7" />
          <div>
            <div className="text-xs font-medium">{item.label}</div>
            <div
              className={twMerge(
                "text-lg font-bold text-center",
                item.colorClass
              )}
            >
              {item.value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
