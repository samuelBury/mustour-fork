import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import ItemSearchPanel from "./ItemSearchPanel";
import { OrganigrammeSection, OrganigrammeItem } from "@/types/trip";
import BlockTitle from "../BlockTitle";
import Button from "@/components/Button";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import { ArrowLeft } from "lucide-react";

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
  onBack?: () => void; // Nouveau: callback pour retourner au sélecteur
  showBackButton?: boolean; // Nouveau: afficher le bouton retour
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
  onBack,
  showBackButton = false,
}: OrganigrammeModalProps) {
  const [direction, setDirection] = useState({ aller: true, retour: false });

  const selectDirection = (type: "aller" | "retour") => {
    // Sélection exclusive : quand on sélectionne un, l'autre se désélectionne
    setDirection({
      aller: type === "aller",
      retour: type === "retour",
    });
  };

  const showDirectionControls =
    currentSection === "transport" || currentSection === "transfert";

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
      classNames={{
        content: "max-w-[55rem]",
      }}
      title={
        <div className="flex items-center gap-3 w-full">
          {showBackButton && onBack && (
            <Button
              type="button"
              variant="secondary"
              onClick={onBack}
              className="p-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          )}
          <BlockTitle
            color="#EF6D00"
            classNames={{
              title: "text-white",
              container: "pb-0 flex-1",
              content: "p-0",
            }}
            title={getModalTitle()}
            rightElementOutside={
              showDirectionControls ? (
                <div className="flex ml-8 items-center gap-8">
                  <LabelBlock
                    label="ALLER"
                    className={{
                      label: "bg-[#F97316] after:bg-[#F97316] text-white",
                    }}
                  >
                    <Input
                      type="radio"
                      id="modal-aller"
                      name="direction"
                      checked={direction.aller}
                      onChange={() => selectDirection("aller")}
                      className="form-radio h-5 w-5 text-blue-600 cursor-pointer"
                    />
                  </LabelBlock>
                  <LabelBlock
                    label="RETOUR"
                    className={{
                      label: "bg-primary after:bg-primary text-white",
                    }}
                  >
                    <Input
                      type="radio"
                      id="modal-retour"
                      name="direction"
                      checked={direction.retour}
                      onChange={() => selectDirection("retour")}
                      className="form-radio h-5 w-5 text-blue-600 cursor-pointer"
                    />
                  </LabelBlock>
                </div>
              ) : null
            }
          />
        </div>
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
                  // Pour les transferts liés à un vol, ajouter linkedFlightId
                  ...(currentSection === "transfert" && linkedItemSection === "transport" && {
                    linkedFlightId: linkedItemId,
                  }),
                  // Déterminer si c'est un transfert aller ou retour en fonction de l'élément lié
                  direction: {
                    aller: linkedItemType?.includes("ALLER") || false,
                    retour: linkedItemType?.includes("RETOUR") || false,
                  },
                }
              : {
                  ...item,
                  // Ajouter la direction pour les transports et transferts
                  ...(showDirectionControls && { direction }),
                };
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
