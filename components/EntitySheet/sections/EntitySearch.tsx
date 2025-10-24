"use client";

import Autocomplete from "@/components/Form/Autocomplete";
import { useCallback, useState } from "react";
import { debounce } from "@/utils/debounce";
import { toast } from "@/components/ui/use-toast";
import Link from "next/link";
import { EntityTopConfig } from "../configs/entityTopConfig";
import { logger } from "@/utils/logger";

interface EntitySearchProps {
  config: EntityTopConfig;
}

const EntitySearch = ({ config }: EntitySearchProps) => {
  const [suggestions, setSuggestions] = useState<
    Array<{ label: string; link: string }>
  >([]);

  const handleSearch = useCallback(
    (query: string) => {
      const debouncedFn = debounce(() => {
        fetch(`${config.searchEndpoint}?q=${encodeURIComponent(query)}`)
          .then((res) => res.json())
          .then((data) => {
            const formattedSuggestions = data.map(
              (entity: Record<string, unknown>) => ({
                label: config.formatSearchResult(entity),
                link: `${config.detailPagePath}/${entity.id}`,
              })
            );
            setSuggestions(formattedSuggestions);
          })
          .catch((error: Error) => {
            logger({
              message: "Erreur lors de la recherche",
              context: error,
            }).error();
            toast({
              title: "Erreur lors de la recherche",
              variant: "destructive",
            });
          });
      }, 500);
      debouncedFn();
    },
    [config]
  );

  return (
    <Autocomplete
      placeholder={config.searchPlaceholder}
      suggestions={suggestions}
      onSearch={handleSearch}
      onSelect={(item) => console.log("Selected:", item)}
      renderItem={(item: { label: string; link: string }) => (
        <Link href={item.link} className="block p-2 hover:bg-gray-100">
          {item.label}
        </Link>
      )}
    />
  );
};

export default EntitySearch;
