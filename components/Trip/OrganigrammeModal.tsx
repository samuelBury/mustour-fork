import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import ItemSearchPanel from "./ItemSearchPanel";
import { OrganigrammeSection, OrganigrammeItem } from "@/types/trip";
import BlockTitle from "../BlockTitle";
import Button from "@/components/Button";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";
import { ArrowLeft } from "lucide-react";
import Image from "@/components/Image/Image";

interface TripSubmitResult {
  success: boolean;
  error?: string;
  data?: { id: string };
}

interface FlightTransferData {
  departureLocation?: string;
  arrivalLocation?: string;
  departureCity?: string;
  arrivalCity?: string;
  departureGateTime?: string;
  arrivalTime?: string;
  departureDate?: Date;
  arrivalDate?: Date;
  transportNumber?: string;
  transportCompany?: string;
  departureTerminal?: string;
  departureCountry?: string;
  arrivalCountry?: string;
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
  linkedFlightData?: FlightTransferData; // Données du vol pour pré-remplir le transfert
  selectedTransportType?: string;
  tripId?: string | null;
  isEditing?: boolean;
  onSubmitTrip?: () => Promise<TripSubmitResult>;
  onBack?: () => void; // Nouveau: callback pour retourner au sélecteur
  showBackButton?: boolean; // Nouveau: afficher le bouton retour
  temporaryItem?: OrganigrammeItem; // Nouveau: item temporaire à éditer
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
  linkedFlightData,
  selectedTransportType,
  tripId,
  isEditing,
  onSubmitTrip,
  onBack,
  showBackButton = false,
  temporaryItem,
}: OrganigrammeModalProps) {
  const [direction, setDirection] = useState({ aller: true, retour: false });
  const [localTransportType, setLocalTransportType] = useState<string>(
    selectedTransportType || "flight"
  );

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

    if (temporaryItem) {
      return `Éditer le produit temporaire - ${currentSection}`;
    }

    if (linkedItemId && linkedItemType) {
      return `Ajouter un transfert pour ${linkedItemType}`;
    }

    return `Configuration ${currentSection}`;
  };

  const transportTypeOptions = [
    {
      value: "flight",
      label: "Vol",
      icon: "/svgs/plane.svg",
    },
    {
      value: "autocar",
      label: "Autocar",
      icon: "/svgs/bus-outbound.svg",
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      classNames={{
        content: "max-w-[70rem]",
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
                <div className="flex ml-8 items-center justify-between w-full gap-8">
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
                      className="h-6 w-6 cursor-pointer accent-red-500 checked:bg-red-500 checked:border-red-500 focus:ring-red-500"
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
                      className="h-6 w-6 cursor-pointer accent-red-500 checked:bg-red-500 checked:border-red-500 focus:ring-red-500"
                    />
                  </LabelBlock>
                </div>
              ) : null
            }
          />
        </div>
      }
    >
      {/* Message for temporary product editing */}
      {temporaryItem && (
        <div className="mb-4 p-4 bg-orange-100 border-l-4 border-orange-500 rounded">
          <p className="text-orange-700">
            <strong>Produit temporaire</strong> : Les champs sont pré-remplis
            avec vos données. Cliquez sur "Créer" pour finaliser ce produit.
          </p>
        </div>
      )}

      {/* Select for transport type when section is transport */}
      {currentSection === "transport" && (
        <div className="mb-4">
          <LabelBlock label="Type de transport">
            <div className="flex gap-3">
              {transportTypeOptions.map((option) => (
                <Button
                  key={option.value}
                  onClick={() => setLocalTransportType(option.value)}
                  variant="transparent"
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 transition-colors ${
                    localTransportType === option.value
                      ? "border-[#EF6D00] bg-[#EF6D00]/10"
                      : "border-gray-300 hover:border-gray-400"
                  }`}
                >
                  <Image
                    src={option.icon}
                    alt={option.label}
                    width={24}
                    height={24}
                  />
                  <span className="font-medium">{option.label}</span>
                </Button>
              ))}
            </div>
          </LabelBlock>
        </div>
      )}
      {currentSection && (
        <ItemSearchPanel
          type={currentSection}
          selectedItems={selectedItems[currentSection]}
          onAddItem={(item) => {
            // Pour les transferts, mapper correctement les IDs
            // L'API retourne un Flight avec son id, mais pour TripTransfer on a besoin de:
            // - transfertId: l'ID du Flight
            // - id: undefined (nouveau transfert) ou l'ID du TripTransfer (transfert existant)
            const baseItem = currentSection === "transfert"
              ? {
                  ...item,
                  transfertId: item.transfertId || item.id, // Si transfertId n'existe pas, utiliser id (cas d'un nouveau transfert depuis la recherche)
                  id: item.dbId || undefined, // Utiliser dbId si disponible (transfert existant), sinon undefined (nouveau transfert)
                }
              : item;

            // Si linkedItemId est fourni, ajouter cette information à l'élément
            const enrichedItem = linkedItemId
              ? {
                  ...baseItem,
                  linkedItemId,
                  linkedItemType,
                  linkedItemSection,
                  // Ajouter les données du vol pour pré-remplir le transfert
                  ...(linkedFlightData || {}),
                  // Pour les transferts liés à un vol, ajouter linkedFlightId
                  ...(currentSection === "transfert" &&
                    linkedItemSection === "transport" && {
                      linkedFlightId: linkedItemId,
                    }),
                  // Déterminer si c'est un transfert aller ou retour en fonction de l'élément lié
                  direction: {
                    aller: linkedItemType?.includes("ALLER") || false,
                    retour: linkedItemType?.includes("RETOUR") || false,
                  },
                }
              : {
                  ...baseItem,
                  // Ajouter la direction pour les transports et transferts
                  ...(showDirectionControls && { direction }),
                };
            addItem(currentSection, enrichedItem);
          }}
          selectedTransportType={
            currentSection === "transport"
              ? localTransportType
              : selectedTransportType
          }
          onRemoveItem={(id) => removeItem(currentSection, id)}
          tripId={tripId}
          isEditing={isEditing}
          onSubmitTrip={onSubmitTrip}
          defaultValues={
            temporaryItem?.temporaryData
              ? (temporaryItem.temporaryData as FlightTransferData)
              : linkedFlightData
          } // Passer les données temporaires ou du vol
          temporaryProductId={temporaryItem?.id}
        />
      )}
    </Modal>
  );
}
