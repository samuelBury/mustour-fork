import React from "react";
import Image from "next/image";
import { OrganigrammeItem } from "@/types/trip";

interface CategoryImageProps {
  section: string;
  item: OrganigrammeItem;
}

const CategoryImage: React.FC<CategoryImageProps> = ({ section, item }) => {
  const isRetour =
    section === "transport" ? !item.direction?.aller : item.direction?.retour;

  switch (section) {
    case "transport":
      return (
        <div className="flex justify-center items-center">
          <Image
            src="/svgs/plane.svg"
            alt="Transport"
            width={80}
            height={80}
            className={`mx-auto ${isRetour ? "transform scale-x-[-1]" : ""}`}
          />
        </div>
      );
    case "transfert":
      return (
        <div className="flex justify-center items-center">
          <Image
            src="/svgs/bus-outbound.svg"
            alt="Transfert"
            width={80}
            height={80}
            className={`mx-auto ${isRetour ? "transform scale-x-[-1]" : ""}`}
          />
        </div>
      );
    case "hebergement":
      return (
        <div className="flex justify-center items-center">
          <Image
            src="/svgs/hotel.svg"
            alt="Hébergement"
            width={50}
            height={50}
            className="mx-auto bg-[#166678] rounded-md p-1"
          />
        </div>
      );
    default:
      return null;
  }
};

export default CategoryImage;
