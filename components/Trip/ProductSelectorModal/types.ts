import { OrganigrammeSection } from "@/types/trip";

export interface ProductSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (section: OrganigrammeSection) => void;
}