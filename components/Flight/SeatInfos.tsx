import { twMerge } from "tailwind-merge";
import Image from "@/components/Image/Image";
import Button from "@/components/Button";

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
    <div className="bg-[#D2C0AE] p-4 flex flex-wrap gap-4 justify-around items-center relative">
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

      <div className="right-4 flex flex-col gap-2">
        <Button
          href="?flightTab=seatManagement&seatTab=sale"
          className="w-full border border-black-500 border-2 text-black bg-white"
        >
          <Image
            src="/icons/black-sheet.png"
            alt="Ventes"
            width={20}
            height={20}
            className="w-5 h-5"
          />
          <span className="text-sm font-medium">Création tableau ventes</span>
        </Button>

        <Button
          href="?flightTab=seatManagement&seatTab=allotment"
          variant="primary"
          className="w-full"
        >
          <Image
            src="/icons/blanc-sheet.png"
            alt="Allotements"
            width={20}
            height={20}
            className="w-5 h-5"
          />
          <span className="text-sm font-medium">
            Création tableau allotements
          </span>
        </Button>
      </div>
    </div>
  );
}
