"use client";

import { useState, useRef } from "react";
import { User, UserPlus } from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";
import Autocomplete from "@/components/Form/Autocomplete";
import Button from "@/components/Button";
import { Client } from "@prisma/client";
import { searchClients } from "@/actions/createReservation";

interface ClientSelectorProps {
  value?: string;
  onChange: (clientId: string | undefined) => void;
  onCreateTemporary: () => void;
  error?: string;
}

export const ClientSelector = ({
  value,
  onChange,
  onCreateTemporary,
  error,
}: ClientSelectorProps) => {
  const [clients, setClients] = useState<Client[]>([]);
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  const performSearch = async (searchValue: string) => {
    if (searchValue.length < 2) {
      setClients([]);
      return;
    }

    try {
      const result = await searchClients(searchValue);
      if (result.success && result.data) {
        setClients(result.data);
      }
    } catch (error) {
      setClients([]);
    }
  };

  const handleSearch = (searchValue: string) => {
    // Debounce search
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    // Reset selection if search is cleared
    if (!searchValue) {
      onChange(undefined);
    }

    searchTimeout.current = setTimeout(() => {
      performSearch(searchValue);
    }, 300);
  };

  const handleSelect = (item: { label: string; link: string }) => {
    const client = clients.find((c) => c.id === item.link);
    if (client) {
      onChange(client.id);
    }
  };

  const renderClientItem = (item: { label: string; link: string }) => {
    const client = clients.find((c) => c.id === item.link);
    if (!client) return item.label;

    return (
      <div>
        <div className="font-semibold text-gray-900">
          {client.civility} {client.firstName} {client.lastName}
        </div>
        <div className="text-sm text-gray-600 mt-1">
          {client.reference && (
            <span className="inline-block">Réf: {client.reference}</span>
          )}
          {client.email && (
            <span className="inline-block ml-3">• {client.email}</span>
          )}
          {client.phone && (
            <span className="inline-block ml-3">• {client.phone}</span>
          )}
        </div>
        <div className="text-xs text-gray-500 mt-1">
          {client.address}, {client.postalCode} {client.city}
        </div>
      </div>
    );
  };

  // Transform clients to autocomplete format
  const suggestions = clients.map((client) => ({
    label: `${client.firstName} ${client.lastName}`,
    link: client.id,
  }));

  return (
    <div className="space-y-4">
      <LabelBlock
        label="Client existant"
        icon={<User />}
        error={error}
        className={{
          container: "w-full overflow-visible",
          content: "relative",
        }}
      >
        <Autocomplete
          suggestions={suggestions}
          renderItem={renderClientItem}
          onSelect={handleSelect}
          onSearch={handleSearch}
          placeholder="Rechercher par nom, email ou référence..."
          classNames={{
            container: "w-full",
            input: "w-full px-3 py-2 outline-none border-0",
            list: "border border-slate-200 shadow-lg max-h-60 overflow-y-auto z-50",
            item: "px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors",
          }}
        />
      </LabelBlock>

      <div className="text-center">
        <span className="text-gray-500">ou</span>
      </div>

      <Button
        type="button"
        variant="secondary"
        onClick={onCreateTemporary}
        className="w-full"
      >
        <UserPlus className="w-4 h-4 mr-2" />
        Créer un client temporaire
      </Button>
    </div>
  );
};
