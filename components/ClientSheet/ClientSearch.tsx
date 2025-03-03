import Autocomplete from "../Form/Autocomplete";
import { useCallback, useState } from "react";
import { debounce } from "@/utils/debounce";
import { toast } from "@/components/ui/use-toast";
import { ClientFormData } from "@/types/client";
import Link from "next/link";

const ClientSearch = () => {
  const [suggestions, setSuggestions] = useState([]);

  const handleSearch = useCallback(
    debounce((query: string) => {
      fetch(`/api/client/search?q=${encodeURIComponent(query)}`)
        .then((res) => res.json())
        .then((data) => {
          const suggestions = data.map((client: ClientFormData) => ({
            label: `${client.lastName} ${client.firstName} ${client.email} ${client.phone}`,
            link: `/dashboard/clients/${client.id}`,
          }));
          setSuggestions(suggestions);
        })
        .catch(() => {
          toast({
            title: "Erreur lors de la recherche",
            status: "error",
          });
        });
    }, 500),
    []
  );
  return (
    <Autocomplete
      suggestions={suggestions}
      onSearch={handleSearch}
      onSelect={(item) => console.log("Selected:", item)}
      renderItem={(item: { label: string; link: string }) => (
        <Link href={item.link || ""} className="block p-2 hover:bg-gray-100">
          {item.label}
        </Link>
      )}
    />
  );
};

export default ClientSearch;
