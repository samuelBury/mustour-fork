import { OrganigrammeItem } from "@/types/trip";
import { ReactNode } from "react";

/**
 * Props for rendering custom row actions
 */
export interface RowActionProps {
  item: OrganigrammeItem;
  isTemporary: boolean;
  onRemove: (section: string, id: string) => void;
}

/**
 * Props for a single row in the organigramme table
 */
export interface OrganigrammeRowProps {
  item: OrganigrammeItem;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  isExpanded: boolean;
  isFirstOfGroup: boolean;
  groupLength: number;
  groupBg: string;
  groupHasTemporary?: boolean;

  // Core actions
  onMove: (index: number, direction: "up" | "down") => void;
  onRemove: (section: string, id: string) => void;
  onToggleExpansion: (type: string) => void;

  // Custom slots
  renderActions?: (props: RowActionProps) => ReactNode;
  renderPeriodCell?: (item: OrganigrammeItem) => ReactNode;

  // Linked transfers (optional)
  showLinkedTransfers?: boolean;
  onToggleLinkedTransfers?: (itemKey: string) => void;

  // Row selection (optional)
  isSelected?: boolean;
  onRowClick?: () => void;

  // Column visibility
  showBaggage?: boolean;
  showPeriode?: boolean;
  showActions?: boolean;
}

/**
 * Props for the main organigramme table component
 */
export interface OrganigrammeTableProps {
  items: OrganigrammeItem[];
  onReorderItems?: (items: OrganigrammeItem[]) => void;
  onRemoveItem?: (section: string, id: string) => void;

  // Custom row rendering
  renderRowActions?: (props: RowActionProps) => ReactNode;
  renderPeriodCell?: (item: OrganigrammeItem) => ReactNode;

  // Group expansion state
  expandedGroups?: Record<string, boolean>;
  onToggleExpansion?: (type: string) => void;

  // Linked transfers (optional)
  expandedLinkedTransfers?: Record<string, boolean>;
  onToggleLinkedTransfers?: (itemKey: string) => void;

  // Empty state
  emptyMessage?: string;

  // Linked transfers rendering (optional)
  renderLinkedTransferRow?: (transfer: OrganigrammeItem) => ReactNode;

  // Item selection (optional)
  selectedItemId?: string;
  onItemSelect?: (item: OrganigrammeItem) => void;
  renderExpandedContent?: (item: OrganigrammeItem) => ReactNode;

  // Confirmed items (for keeping confirmed items at top of their group)
  confirmedItemIds?: string[];

  // Column visibility
  showBaggage?: boolean;
  showPeriode?: boolean;
  showActions?: boolean;
}

/**
 * Header column configuration
 */
export interface HeaderColumn {
  key: string;
  label: string;
  className?: string;
}

/**
 * Props for the organigramme header
 */
export interface OrganigrammeHeaderProps {
  showBaggage?: boolean;
  showPeriode?: boolean;
  showActions?: boolean;
}
