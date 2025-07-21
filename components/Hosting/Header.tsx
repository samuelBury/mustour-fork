import { Building2 } from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";
import SearchBar from "../SearchBar";

interface HostingSearchResult {
  id: string;
  title: string;
  city: string;
  country: string;
}

const Header = ({
  creationRef,
  creationDate,
}: {
  creationRef?: string;
  creationDate?: string;
}) => {
  return (
    <div className="flex bg-primary-950 p-4 justify-between items-center w-full">
      <div className="flex items-center gap-8">
        <div className="flex items-center gap-2">
          <Building2 className="w-6 h-6 text-white" />
          <span className="text-white text-lg font-bold">
            Fiche création hôtel
          </span>
        </div>
        <LabelBlock
          label="Ref.création"
          className={{
            label: "bg-lightBrown text-black-500 after:bg-lightBrown",
            container: "border-none rounded-none",
          }}
        >
          <span className="px-4 text-sm">
            {creationRef || "Aucune référence"}
          </span>
        </LabelBlock>

        <LabelBlock
          label="Création le"
          className={{
            label: "bg-lightBrown text-black-500 after:bg-lightBrown",
            container: "border-none rounded-none",
          }}
        >
          <span className="px-4 text-sm">{creationDate || "Aucune date"}</span>
        </LabelBlock>
      </div>

      <SearchBar<HostingSearchResult>
        searchEndpoint="/api/hosting/search"
        formatLabel={(hosting) =>
          `${hosting.title} ${hosting.city} ${hosting.country}`
        }
        classNames={{
          container: "max-h-10",
        }}
        placeholder="Rechercher un hôtel"
        formatLink={(hosting) => `/dashboard/hebergement/${hosting.id}`}
      />
    </div>
  );
};

export default Header;
