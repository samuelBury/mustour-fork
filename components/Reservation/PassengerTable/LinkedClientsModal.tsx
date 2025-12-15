"use client";

import { useState, useMemo, useCallback } from "react";
import { X } from "lucide-react";
import { Client, PayerLink } from "@prisma/client";
import { ageByDate } from "@/utils/date";
import Checkbox from "@/components/Form/Checkbox";
import Button from "@/components/Button";

type LinkedClientWithClient = PayerLink & { client: Client };

interface PrimaryClientData {
  firstName: string;
  lastName: string;
  birthDate?: string | null;
  civility?: string | null;
}

interface LinkedClientsModalProps {
  isOpen: boolean;
  onClose: () => void;
  linkedClients: LinkedClientWithClient[];
  addedClientIds: Set<string>;
  primaryClientId?: string | null;
  primaryClientData?: PrimaryClientData | null;
  onAddClients: (clientIds: string[]) => void;
}

interface AvailableClient {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: Date | string | null;
  isPrimaryClient: boolean;
}

const LinkedClientsModal = ({
  isOpen,
  onClose,
  linkedClients,
  addedClientIds,
  primaryClientId,
  primaryClientData,
  onAddClients,
}: LinkedClientsModalProps) => {
  const [selectedClientIds, setSelectedClientIds] = useState<Set<string>>(
    new Set()
  );

  // Check if primary client is in linked clients
  const primaryClientInLinkedClients = primaryClientId
    ? linkedClients.some((lc) => lc.client.id === primaryClientId)
    : false;

  // Build list of available clients (not already added)
  const availableClients = useMemo(() => {
    const clients: AvailableClient[] = [];

    // Add primary client if not in passengers and not in linked clients
    if (
      primaryClientId &&
      primaryClientData &&
      !addedClientIds.has(primaryClientId) &&
      !primaryClientInLinkedClients
    ) {
      clients.push({
        id: primaryClientId,
        firstName: primaryClientData.firstName,
        lastName: primaryClientData.lastName,
        birthDate: primaryClientData.birthDate || null,
        isPrimaryClient: true,
      });
    }

    // Add linked clients not already in passengers
    linkedClients
      .filter((lc) => !addedClientIds.has(lc.client.id))
      .forEach((lc) => {
        clients.push({
          id: lc.client.id,
          firstName: lc.client.firstName,
          lastName: lc.client.lastName,
          birthDate: lc.client.birthDate,
          isPrimaryClient: lc.client.id === primaryClientId,
        });
      });

    return clients;
  }, [
    primaryClientId,
    primaryClientData,
    addedClientIds,
    primaryClientInLinkedClients,
    linkedClients,
  ]);

  const handleToggleClient = useCallback((clientId: string) => {
    setSelectedClientIds((prev) => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  }, []);

  const handleAddSelected = useCallback(() => {
    onAddClients(Array.from(selectedClientIds));
    setSelectedClientIds(new Set());
    onClose();
  }, [selectedClientIds, onAddClients, onClose]);

  const handleClose = useCallback(() => {
    setSelectedClientIds(new Set());
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  const hasAvailableClients = availableClients.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h3 className="text-lg font-medium text-slate-800">
            Ajouter depuis clients liés
          </h3>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 hover:bg-slate-100 rounded transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Content */}
        <div className="max-h-80 overflow-y-auto p-4">
          {hasAvailableClients ? (
            <div className="space-y-2">
              {availableClients.map((client) => {
                const age = client.birthDate
                  ? ageByDate(client.birthDate)
                  : null;
                const label = `${client.firstName} ${client.lastName}${
                  age !== null ? ` (${age} ans)` : ""
                }${client.isPrimaryClient ? " - Principal" : ""}`;

                return (
                  <div
                    key={client.id}
                    className="px-3 py-2 hover:bg-slate-50 rounded border border-slate-200"
                  >
                    <Checkbox
                      label={label}
                      checked={selectedClientIds.has(client.id)}
                      onChange={() => handleToggleClient(client.id)}
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-slate-500 py-4">
              {linkedClients.length === 0
                ? "Aucun client lié"
                : "Tous les clients ont été ajoutés"}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-4 py-3 border-t border-slate-200">
          <Button
            variant="transparent"
            onClick={handleClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded transition-colors"
          >
            Annuler
          </Button>
          {selectedClientIds.size > 0 && (
            <Button
              variant="primary"
              onClick={handleAddSelected}
              className="px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded hover:bg-teal-700 transition-colors"
            >
              Ajouter ({selectedClientIds.size})
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default LinkedClientsModal;
