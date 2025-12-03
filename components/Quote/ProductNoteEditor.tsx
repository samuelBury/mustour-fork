"use client";

import { useState, useRef, useCallback } from "react";
import Button from "@/components/Button";
import { Save, Loader2, StickyNote } from "lucide-react";
import type { PassengerInfo } from "@/types/reservation/passengerSelection";

interface ProductNoteEditorProps {
  notes: string;
  passengers: PassengerInfo[];
  onSave?: (notes: string) => Promise<void | boolean>;
  isLoading?: boolean;
  placeholder?: string;
  hideSaveButton?: boolean;
  onChange?: (notes: string) => void;
}

const PASSENGER_TYPE_LABELS: Record<string, string> = {
  adult: "Adulte",
  child: "Enfant",
  baby: "Bebe",
};

/**
 * Composant pour editer les notes d'un produit (vol/transfert)
 * Permet de taguer des passagers en cliquant sur leur nom
 */
export const ProductNoteEditor = ({
  notes: initialNotes,
  passengers,
  onSave,
  isLoading = false,
  placeholder = "Ajouter une note pour ce produit...",
  hideSaveButton = false,
  onChange,
}: ProductNoteEditorProps) => {
  const [notes, setNotes] = useState(initialNotes);
  const [isSaving, setIsSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasChanges = notes !== initialNotes;

  /**
   * Formate le nom d'un passager pour l'insertion
   * Format: "Prenom Nom (Type Index)"
   */
  const formatPassengerTag = useCallback((passenger: PassengerInfo): string => {
    const firstName = passenger.firstName || "";
    const lastName = passenger.lastName || "";
    const typeLabel = PASSENGER_TYPE_LABELS[passenger.type] || passenger.type;
    const index = passenger.index + 1;

    if (firstName || lastName) {
      return `${firstName} ${lastName} (${typeLabel} ${index})`.trim();
    }

    return `${typeLabel} ${index}`;
  }, []);

  /**
   * Insere le tag du passager a la position du curseur
   */
  const handlePassengerClick = useCallback(
    (passenger: PassengerInfo) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const tag = formatPassengerTag(passenger);
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;

      // Ajouter un espace avant si necessaire
      const before = notes.substring(0, start);
      const after = notes.substring(end);
      const needsSpaceBefore =
        before.length > 0 && !before.endsWith(" ") && !before.endsWith("\n");
      const needsSpaceAfter =
        after.length > 0 && !after.startsWith(" ") && !after.startsWith("\n");

      const newNotes =
        before +
        (needsSpaceBefore ? " " : "") +
        tag +
        (needsSpaceAfter ? " " : "") +
        after;

      setNotes(newNotes);
      onChange?.(newNotes);

      // Repositionner le curseur apres le tag
      setTimeout(() => {
        const newPosition =
          start +
          (needsSpaceBefore ? 1 : 0) +
          tag.length +
          (needsSpaceAfter ? 1 : 0);
        textarea.focus();
        textarea.setSelectionRange(newPosition, newPosition);
      }, 0);
    },
    [notes, formatPassengerTag, onChange]
  );

  const handleSave = async () => {
    if (!hasChanges || isSaving) return;

    setIsSaving(true);
    try {
      await onSave(notes);
    } finally {
      setIsSaving(false);
    }
  };

  const isDisabled = isLoading || isSaving;

  return (
    <div className="border rounded-lg p-3 bg-gray-50">
      <div className="flex items-center gap-2 mb-2 text-sm text-gray-600">
        <StickyNote className="w-4 h-4" />
        <span className="font-medium">Notes</span>
      </div>

      {/* Passenger chips */}
      {passengers.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          <span className="text-xs text-gray-500 mr-1">Passagers:</span>
          {passengers.map((passenger) => (
            <button
              key={`${passenger.type}-${passenger.index}`}
              type="button"
              onClick={() => handlePassengerClick(passenger)}
              disabled={isDisabled}
              className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {formatPassengerTag(passenger)}
            </button>
          ))}
        </div>
      )}

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value);
          onChange?.(e.target.value);
        }}
        placeholder={placeholder}
        disabled={isDisabled}
        className="w-full p-2 text-sm border rounded resize-none min-h-[80px] focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
        rows={3}
      />

      {/* Save button */}
      {hasChanges && !hideSaveButton && onSave && (
        <div className="flex justify-end mt-2">
          <Button
            type="button"
            onClick={handleSave}
            disabled={isDisabled}
            className="flex items-center gap-1.5 text-sm"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Enregistrer
          </Button>
        </div>
      )}
    </div>
  );
};

export default ProductNoteEditor;
