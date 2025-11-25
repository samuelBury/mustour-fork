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
}: OrganigrammeTableProps) => {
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
      <OrganigrammeHeader />
      <tbody className="text-center">
        {groupKeys.map((groupType, groupIdx) => {
          const isExpanded = expandedGroups[groupType] || false;
          const groupItems = grouped[groupType];
          const isTransferGroup = groupItems[0]?.section === "transfert";
          const hasTemporaryItem = groupItems.some((item) => item.isTemporary);

          // Determine which items to display
          const displayItems =
            isTransferGroup && !hasTemporaryItem
              ? [groupItems[0]]
              : isExpanded
              ? groupItems
              : [groupItems[0]];

          // Alternate background color for each group
          const groupBg = groupIdx % 2 === 0 ? "bg-white" : "bg-[#EBE7DB]";

          return (
            <React.Fragment key={groupType}>
              {displayItems.map((item) => {
                const idx = orderedItems.findIndex(
                  (i) =>
                    `${i.section}-${i.id}` === `${item.section}-${item.id}`
                );
                const key = `${item.section}-${item.id}`;
                const showLinkedTransfers =
                  expandedLinkedTransfers[key] || false;

                return (
                  <React.Fragment key={key}>
                    <OrganigrammeRow
                      item={item}
                      index={idx}
                      isFirst={idx === 0}
                      isLast={idx === orderedItems.length - 1}
                      isExpanded={isExpanded}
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
                    />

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
