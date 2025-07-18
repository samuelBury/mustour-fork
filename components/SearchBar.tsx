import Autocomplete from "./Form/Autocomplete";
import { useCallback, useState, useRef, useEffect } from "react";
import { debounce } from "@/utils/debounce";
import { toast } from "@/components/ui/use-toast";
import Link from "next/link";
import { twMerge } from "tailwind-merge";

interface SearchResult {
  id: string;
  [key: string]: any;
}

interface SearchBarProps<T extends SearchResult> {
  searchEndpoint: string;
  placeholder?: string;
  formatLabel: (item: T) => string;
  formatLink: (item: T) => string;
  onSelect?: (item: T) => void;
  debounceTime?: number;
  classNames?: {
    container?: string;
    autocomplete?: string;
    suggestionsContainer?: string;
    suggestionItem?: string;
    suggestionLink?: string;
  };
}

function SearchBar<T extends SearchResult>({
  searchEndpoint,
  placeholder = "Rechercher...",
  formatLabel,
  formatLink,
  onSelect,
  debounceTime = 500,
  classNames,
}: SearchBarProps<T>) {
  const [suggestions, setSuggestions] = useState<
    Array<{ label: string; link: string; data: T }>
  >([]);

  // Référence au conteneur principal de la search bar
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSearch = useCallback(
    debounce((query: string) => {
      if (!query || query.length < 2) {
        setSuggestions([]);
        return;
      }

      fetch(`${searchEndpoint}?q=${encodeURIComponent(query)}`)
        .then((res) => {
          if (!res.ok) {
            throw new Error(`Erreur ${res.status}: ${res.statusText}`);
          }
          return res.json();
        })
        .then((data: T[]) => {
          const formattedSuggestions = data.map((item) => ({
            label: formatLabel(item),
            link: formatLink(item),
            data: item,
          }));
          setSuggestions(formattedSuggestions);
        })
        .catch((error) => {
          console.error("Erreur lors de la recherche:", error);
          toast({
            title: "Erreur lors de la recherche",
            description:
              error.message || "Impossible de récupérer les résultats",
            variant: "destructive",
          });
          setSuggestions([]);
        });
    }, debounceTime),
    [searchEndpoint, formatLabel, formatLink]
  );

  const handleSelectItem = (item: { label: string; link: string; data: T }) => {
    if (onSelect && item.data) {
      onSelect(item.data);
    }
    // Vous pouvez aussi vider les suggestions après sélection si souhaité
    setSuggestions([]);
  };

  // Gestion du clic en dehors du composant pour fermer les suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setSuggestions([]);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={twMerge(
        "relative w-full max-w-md z-50",
        classNames?.container
      )}
    >
      <Autocomplete
        placeholder={placeholder}
        suggestions={suggestions}
        onSearch={handleSearch}
        onSelect={handleSelectItem}
        classNames={{
          container: twMerge("w-full", classNames?.autocomplete),
        }}
        renderItem={(item: { label: string; link: string }) => (
          <Link
            href={item.link}
            className={twMerge(
              "block p-2 text-sm rounded-md transition-colors duration-150 hover:bg-gray-100 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700 last:border-b-0",
              classNames?.suggestionLink
            )}
          >
            <span
              className={twMerge(
                "text-gray-900 dark:text-gray-100 font-medium",
                classNames?.suggestionItem
              )}
            >
              {item.label}
            </span>
          </Link>
        )}
      />
    </div>
  );
}

export default SearchBar;
