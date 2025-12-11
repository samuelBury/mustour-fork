"use client";

import { useState, useCallback } from "react";
import useSWR from "swr";
import { Client, PayerLink } from "@prisma/client";

type SearchField = "firstName" | "lastName" | "email" | "phone" | "all";

export type LinkedClientWithClient = PayerLink & { client: Client };

export type ClientWithLinkedClients = Client & {
  paying_for: LinkedClientWithClient[];
};

interface UseClientSearchProps {
  onClientSelect?: (client: ClientWithLinkedClients) => void;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export const useClientSearch = ({ onClientSelect }: UseClientSearchProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchField, setSearchField] = useState<SearchField>("all");
  const [isSearching, setIsSearching] = useState(false);

  const {
    data: searchResults,
    error,
    isLoading,
  } = useSWR(
    isSearching && searchQuery.length >= 2
      ? `/api/client/search?q=${encodeURIComponent(
          searchQuery
        )}&field=${searchField}`
      : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 2000,
    }
  );

  const triggerSearch = useCallback((value: string, field: SearchField) => {
    setSearchQuery(value);
    setSearchField(field);
    setIsSearching(true);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQuery("");
    setIsSearching(false);
  }, []);

  const selectClient = useCallback(
    (client: ClientWithLinkedClients) => {
      if (onClientSelect) {
        onClientSelect(client);
      }
      clearSearch();
    },
    [onClientSelect, clearSearch]
  );

  return {
    searchResults: searchResults || [],
    isLoading,
    error,
    triggerSearch,
    clearSearch,
    selectClient,
    isSearching,
    searchQuery,
  };
};
