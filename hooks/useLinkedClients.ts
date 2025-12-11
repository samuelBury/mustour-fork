"use client";

import useSWR from "swr";
import { Client, PayerLink } from "@prisma/client";
import { fetcher } from "@/utils/request";

export type LinkedClientWithClient = PayerLink & { client: Client };

export const useLinkedClients = (clientId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR<LinkedClientWithClient[]>(
    clientId ? `/api/client/${clientId}/linked` : null,
    fetcher,
    {
      revalidateOnFocus: false,
    }
  );

  return {
    linkedClients: data || [],
    isLoading,
    error,
    mutate,
  };
};
