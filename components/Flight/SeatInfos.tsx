import { twMerge } from "tailwind-merge";
import Image from "../Image/Image";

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
      image: "/icons/seat-total.png",
      colorClass: "text-black",
    },
    {
      label: "Nombre de Places Disponibles",
      value: availableSeats,
      image: "/icons/seat-free.png",
      colorClass: "text-red-500",
    },
    {
      label: "Nombre de Places Allotées",
      value: allocatedSeats,
      image: "/icons/seat-alloted.png",
      colorClass: "text-blue-500",
    },
    {
      label: "Nombre de Places en Option",
      value: optionSeats,
      image: "/icons/options.png",
      colorClass: "text-gray-500",
    },
    {
      label: "Nombre de Places Restantes",
      value: remainingSeats,
      image: "/icons/seat-left.png",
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
          <Image
            src={item.image}
            alt={item.label}
            width={28}
            height={28}
            className="w-7 h-7"
          />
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
