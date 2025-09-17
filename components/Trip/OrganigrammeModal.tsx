import { Modal } from "@/components/ui/Modal";
import ItemSearchPanel from "./ItemSearchPanel";
import { OrganigrammeSection, OrganigrammeItem } from "@/types/trip";
import BlockTitle from "../BlockTitle";

interface TripSubmitResult {
  success: boolean;
  error?: string;
  data?: { id: string };
}

interface OrganigrammeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSection: OrganigrammeSection | null;
  selectedItems: Record<OrganigrammeSection, OrganigrammeItem[]>;
  addItem: (section: OrganigrammeSection, item: OrganigrammeItem) => void;
  removeItem: (section: OrganigrammeSection, id: string) => void;
  linkedItemId?: string; // ID de l'élément auquel on veut lier un transfert
  linkedItemType?: string; // Type de l'élément lié (ALLER, RETOUR, etc.)
  linkedItemSection?: string; // Section de l'élément lié
  selectedTransportType?: string;
  tripId?: string | null;
  isEditing?: boolean;
  onSubmitTrip?: () => Promise<TripSubmitResult>;
}

export default function OrganigrammeModal({
  isOpen,
  onClose,
  currentSection,
  selectedItems,
  addItem,
  removeItem,
  linkedItemId,
  linkedItemType,
  linkedItemSection,
  selectedTransportType,
  tripId,
  isEditing,
  onSubmitTrip,
}: OrganigrammeModalProps) {
  const getModalTitle = () => {
    if (!currentSection) return "";

    if (linkedItemId && linkedItemType) {
      return `Ajouter un transfert pour ${linkedItemType}`;
    }

    return `Configuration ${currentSection}`;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <BlockTitle
          color="#EF6D00"
          classNames={{
            title: "text-white",
            container: "pb-0",
            content: "p-0",
          }}
          title={getModalTitle()}
        />
      }
    >
      {currentSection && (
        <ItemSearchPanel
          type={currentSection}
          selectedItems={selectedItems[currentSection]}
          onAddItem={(item) => {
            // Si linkedItemId est fourni, ajouter cette information à l'élément
            const enrichedItem = linkedItemId
              ? {
                  ...item,
                  linkedItemId,
                  linkedItemType,
                  linkedItemSection,
                  // Déterminer si c'est un transfert aller ou retour en fonction de l'élément lié
                  direction: {
                    aller: linkedItemType?.includes("ALLER") || false,
                    retour: linkedItemType?.includes("RETOUR") || false,
                  },
                }
              : item;
            addItem(currentSection, enrichedItem);
          }}
          selectedTransportType={selectedTransportType}
          onRemoveItem={(id) => removeItem(currentSection, id)}
          tripId={tripId}
          isEditing={isEditing}
          onSubmitTrip={onSubmitTrip}
        />
      )}
    </Modal>
  );
}
