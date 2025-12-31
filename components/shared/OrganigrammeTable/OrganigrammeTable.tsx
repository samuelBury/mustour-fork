import React, { useMemo } from "react";
import { OrganigrammeTableProps } from "./types";
import { OrganigrammeHeader } from "./OrganigrammeHeader";
import { OrganigrammeRow } from "./OrganigrammeRow";
import { useItemOrdering } from "./hooks";

export const OrganigrammeTable = ({
  items,
  onReorderItems,
  onRemoveItem,
  renderRowActions,
  renderPeriodCell,
  expandedGroups = {},
  onToggleExpansion,
  expandedLinkedTransfers = {},
  onToggleLinkedTransfers,
  emptyMessage = "Aucun élément",
  renderLinkedTransferRow,
  selectedItemId,
  onItemSelect,
  renderExpandedContent,
  confirmedItemIds,
  showBaggage = true,
  showPeriode = true,
  showActions = true,
}: OrganigrammeTableProps) => {
  // Calculate colspan based on visible columns (base 12 + optional columns)
  const colSpan =
    12 + (showBaggage ? 1 : 0) + (showPeriode ? 1 : 0) + (showActions ? 1 : 0);
  const { orderedItems, grouped, handleMove } = useItemOrdering(
    items,
    onReorderItems
  );

  const groupKeys = useMemo(() => Object.keys(grouped), [grouped]);

  const handleToggleExpansion = (type: string) => {
    if (onToggleExpansion) {
      onToggleExpansion(type);
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-gray-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <table className="min-w-full border-collapse">
      <OrganigrammeHeader
        showBaggage={showBaggage}
        showPeriode={showPeriode}
        showActions={showActions}
      />
      <tbody className="text-center">
        {groupKeys.map((groupType, groupIdx) => {
          const groupItems = grouped[groupType];
          const isTransferGroup = groupItems[0]?.section === "transfert";
          const hasTemporaryItem = groupItems.some((item) => item.isTemporary);

          // Check if an item in this group is selected (panel open)
          const selectedItemInGroup = selectedItemId
            ? groupItems.find(
                (item) => `${item.section}-${item.id}` === selectedItemId
              )
            : null;

          // Find first confirmed item in this group (for ordering when panel is closed)
          const confirmedItemInGroup = confirmedItemIds?.length
            ? groupItems.find((item) =>
                confirmedItemIds.includes(`${item.section}-${item.id}`)
              )
            : null;

          // Priority: selected item first, then confirmed item
          const priorityItem = selectedItemInGroup || confirmedItemInGroup;

          // If there's a priority item, put it first in the group
          const reorderedGroupItems = priorityItem
            ? [priorityItem, ...groupItems.filter((i) => i !== priorityItem)]
            : groupItems;

          // Group is closed ONLY if an item is SELECTED (panel open), not just confirmed
          const effectiveExpanded = selectedItemInGroup
            ? false
            : expandedGroups[groupType] || false;

          // Determine which items to display
          const displayItems =
            isTransferGroup && !hasTemporaryItem
              ? [reorderedGroupItems[0]]
              : effectiveExpanded
              ? reorderedGroupItems
              : [reorderedGroupItems[0]];

          // Alternate background color for each group
          const groupBg = groupIdx % 2 === 0 ? "bg-white" : "bg-[#EBE7DB]";

          return (
            <React.Fragment key={groupType}>
              {displayItems.map((item) => {
                const idx = orderedItems.findIndex(
                  (i) => `${i.section}-${i.id}` === `${item.section}-${item.id}`
                );
                const key = `${item.section}-${item.id}`;
                const showLinkedTransfers =
                  expandedLinkedTransfers[key] || false;
                const isSelected = key === selectedItemId;

                return (
                  <React.Fragment key={key}>
                    <OrganigrammeRow
                      item={item}
                      index={idx}
                      isFirst={idx === 0}
                      isLast={idx === orderedItems.length - 1}
                      isExpanded={effectiveExpanded}
                      isFirstOfGroup={displayItems[0] === item}
                      groupLength={groupItems.length}
                      groupBg={groupBg}
                      groupHasTemporary={hasTemporaryItem}
                      onMove={handleMove}
                      onRemove={onRemoveItem}
                      onToggleExpansion={handleToggleExpansion}
                      renderActions={renderRowActions}
                      renderPeriodCell={renderPeriodCell}
                      showLinkedTransfers={showLinkedTransfers}
                      onToggleLinkedTransfers={onToggleLinkedTransfers}
                      isSelected={isSelected}
                      onRowClick={
                        onItemSelect ? () => onItemSelect(item) : undefined
                      }
                      showBaggage={showBaggage}
                      showPeriode={showPeriode}
                      showActions={showActions}
                    />

                    {/* Expanded content below selected item */}
                    {isSelected && renderExpandedContent && (
                      <tr className="bg-blue-50">
                        <td colSpan={colSpan} className="p-0">
                          {renderExpandedContent(item)}
                        </td>
                      </tr>
                    )}

                    {/* Linked transfers */}
                    {showLinkedTransfers &&
                      item.linkedTransfers?.map((transfer) =>
                        renderLinkedTransferRow ? (
                          renderLinkedTransferRow(transfer)
                        ) : (
                          <OrganigrammeRow
                            key={`transfer-${transfer.id}`}
                            item={transfer}
                            index={-1}
                            isFirst={false}
                            isLast={false}
                            isExpanded={false}
                            isFirstOfGroup={false}
                            groupLength={1}
                            groupBg="bg-orange-50"
                            onMove={handleMove}
                            onRemove={onRemoveItem}
                            onToggleExpansion={() => {}}
                            renderActions={renderRowActions}
                            renderPeriodCell={renderPeriodCell}
                            showBaggage={showBaggage}
                            showPeriode={showPeriode}
                            showActions={showActions}
                          />
                        )
                      )}
                  </React.Fragment>
                );
              })}
            </React.Fragment>
          );
        })}
      </tbody>
    </table>
  );
};
