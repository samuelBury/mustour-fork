import { OrganigrammeSection } from "@/types/trip";

export interface ProductSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (section: OrganigrammeSection) => void;
  direction: { aller: boolean; retour: boolean };
  onDirectionChange: (type: "aller" | "retour") => void;
}