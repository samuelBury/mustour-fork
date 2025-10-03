import { OrganigrammeItem } from "@/types/trip";
import { DocumentData } from "@/types";

export interface SelectedItemsListProps {
  items: OrganigrammeItem[];
  onRemoveItem: (section: string, id: string) => void;
  onReorderItems: (newItems: OrganigrammeItem[]) => void;
}

export interface DocumentModalState {
  isOpen: boolean;
  item: OrganigrammeItem | null;
  documents: DocumentData[];
  loading: boolean;
}

export type EntityInfo =
  | { type: "flight"; id: string }
  | { type: "autocar"; id: string }
  | { type: "pricingPeriod"; id: string };

export interface TableRowProps {
  item: OrganigrammeItem;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  isExpanded: boolean;
  isFirstOfGroup: boolean;
  groupLength: number;
  groupBg: string;
  groupHasTemporary?: boolean;
  onMove: (index: number, direction: "up" | "down") => void;
  onRemove: (section: string, id: string) => void;
  onToggleExpansion: (type: string) => void;
  onToggleLinkedTransfers?: (itemKey: string) => void;
  onOpenTransfert?: (item: OrganigrammeItem) => void;
  onOpenCreate: (section: string, item: OrganigrammeItem) => void;
  onOpenDocuments: (item: OrganigrammeItem) => void;
  onOpenPeriod: (item: OrganigrammeItem) => void;
  onOpenEdit?: () => void;
  onOpenDetails?: (item: OrganigrammeItem) => void;
  documentCount: number;
  showLinkedTransfers?: boolean;
}
