import { OrganigrammeSection } from "@/types/trip";

export interface ProductSubType {
  value: string;
  label: string;
}

export interface ProductSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (section: OrganigrammeSection, subType?: string) => void;
}