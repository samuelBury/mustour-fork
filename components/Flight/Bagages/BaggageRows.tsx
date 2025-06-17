import React from "react";
import { Plus, Edit2, Trash2, Luggage } from "lucide-react";
import Button from "@/components/Button";
import Select from "@/components/Form/Select";
import Input from "@/components/Form/Input";
import ImageIcon from "@/components/ImageIcon";
import {
  WeightControl,
  InclusionStatus,
  InfoButton,
} from "./BaggageComponents";
import {
  BaggagePolicyLine,
  otherBaggageOptions,
  handLuggageIconOptions,
} from "@/hooks/useBaggagePolicy";
import { IconSelector } from "./IconSelector";

interface StandardBaggageRowProps {
  line: BaggagePolicyLine;
  index: number;
  isEditing: boolean;
  onWeightChange: (
    type: "handLuggage" | "holdLuggage",
    increment: number
  ) => void;
  onPriceChange: (type: "handLuggage" | "holdLuggage", value: number) => void;
  onToggleIncluded: (type: "handLuggage" | "holdLuggage") => void;
  onInfoChange: (type: "handLuggage" | "holdLuggage", info: string) => void;
  onIconChange: (iconValue: string) => void;
  onToggleEdit: () => void;
  onAdd: () => void;
  onRemove: () => void;
  canRemove: boolean;
}

export const StandardBaggageRow: React.FC<StandardBaggageRowProps> = ({
  line,
  isEditing,
  onWeightChange,
  onPriceChange,
  onToggleIncluded,
  onInfoChange,
  onIconChange,
  onToggleEdit,
  onAdd,
  onRemove,
  canRemove,
}) => {
  const selectedIconOption = handLuggageIconOptions.find(
    (option) => option.value === (line.handLuggageIcon || "handLuggae")
  );

  return (
    <tr className="border-b bg-white hover:bg-gray-50">
      {/* Bagages à main */}
      <td className="p-3 border-r text-center">
        <div className="flex items-center justify-around">
          <div className="space-y-2">
            <WeightControl
              weight={line.handLuggage.weight}
              onIncrease={() => onWeightChange("handLuggage", 1)}
              onDecrease={() => onWeightChange("handLuggage", -1)}
              disabled={!isEditing}
            />
            <InclusionStatus
              isIncluded={line.handLuggage.isIncluded}
              info={line.handLuggage.info}
              onToggle={() => onToggleIncluded("handLuggage")}
              onInfoChange={(info) => onInfoChange("handLuggage", info)}
              disabled={!isEditing}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-center">
              {selectedIconOption ? (
                <ImageIcon
                  src={selectedIconOption.icon}
                  alt={selectedIconOption.label}
                  className="w-5 h-5"
                />
              ) : (
                <Luggage size={20} className="text-gray-400" />
              )}
            </div>
            {isEditing && (
              <IconSelector
                selectedIcon={line.handLuggageIcon}
                onIconChange={onIconChange}
                disabled={!isEditing}
              />
            )}
          </div>
        </div>
      </td>

      {/* Prix bagages à main */}
      <td className="p-3 border-r text-center">
        <div className="flex items-center justify-center gap-1">
          <Input
            type="number"
            value={line.handLuggage.price}
            onChange={(e) =>
              onPriceChange("handLuggage", parseFloat(e.target.value) || 0)
            }
            disabled={!isEditing || line.handLuggage.isIncluded}
            className="w-16 px-2 py-1 border rounded text-sm text-center disabled:bg-gray-100"
          />
          <span className="text-sm font-medium">€</span>
        </div>
      </td>

      {/* Bagages en soute */}
      <td className="p-3 border-r text-center">
        <div className="space-y-2">
          <WeightControl
            weight={line.holdLuggage.weight}
            onIncrease={() => onWeightChange("holdLuggage", 1)}
            onDecrease={() => onWeightChange("holdLuggage", -1)}
            disabled={!isEditing}
          />
          <div className="flex items-center justify-center">
            <ImageIcon
              src="/svgs/icons/holdLuggage.svg"
              alt="Bagage en soute"
            />
          </div>
          <InclusionStatus
            isIncluded={line.holdLuggage.isIncluded}
            info={line.holdLuggage.info}
            onToggle={() => onToggleIncluded("holdLuggage")}
            onInfoChange={(info) => onInfoChange("holdLuggage", info)}
            disabled={!isEditing}
          />
        </div>
      </td>

      {/* Prix bagages en soute */}
      <td className="p-3 border-r text-center">
        <div className="flex items-center justify-center gap-1">
          <Input
            type="number"
            value={line.holdLuggage.price}
            onChange={(e) =>
              onPriceChange("holdLuggage", parseFloat(e.target.value) || 0)
            }
            disabled={!isEditing || line.holdLuggage.isIncluded}
            className="w-16 px-2 py-1 border rounded text-sm text-center disabled:bg-gray-100"
          />
          <span className="text-sm font-medium">€</span>
        </div>
      </td>

      {/* Actions */}
      <td className="p-3 text-center">
        <div className="flex items-center justify-center gap-1">
          <Button
            icon={Plus}
            onClick={onAdd}
            variant="secondary"
            size="sm"
            className="p-1 bg-green-100 hover:bg-green-200"
            iconClassName="text-green-600"
            title="Ajouter une ligne"
          />
          <Button
            icon={Edit2}
            onClick={onToggleEdit}
            variant={isEditing ? "primary" : "secondary"}
            size="sm"
            className={`p-1 ${
              isEditing ? "bg-blue-500 text-white" : "bg-gray-200"
            }`}
            title="Éditer"
          />
          <Button
            icon={Trash2}
            onClick={onRemove}
            variant="secondary"
            size="sm"
            disabled={!canRemove}
            className="p-1 bg-red-100 hover:bg-red-200 disabled:opacity-50"
            iconClassName="text-red-600"
            title="Supprimer"
          />
        </div>
      </td>
    </tr>
  );
};

interface OtherBaggageRowProps {
  line: BaggagePolicyLine;
  index: number;
  isEditing: boolean;
  onTypeChange: (value: string) => void;
  onWeightChange: (increment: number) => void;
  onPriceChange: (value: number) => void;
  onInfoChange: (info: string) => void;
  onToggleEdit: () => void;
  onAdd: () => void;
  onRemove: () => void;
  canRemove: boolean;
}

export const OtherBaggageRow: React.FC<OtherBaggageRowProps> = ({
  line,
  isEditing,
  onTypeChange,
  onWeightChange,
  onPriceChange,
  onInfoChange,
  onToggleEdit,
  onAdd,
  onRemove,
  canRemove,
}) => (
  <tr className="border-b bg-white hover:bg-gray-50">
    <td className="p-3 border-r text-center">
      <div className="space-y-2">
        <Select
          value={line.baggageType}
          onChange={(e) => onTypeChange(e.target.value)}
          options={otherBaggageOptions}
          disabled={!isEditing}
          className="w-full text-sm"
        />
        <WeightControl
          weight={line.otherBaggage?.weight || 0}
          onIncrease={() => onWeightChange(1)}
          onDecrease={() => onWeightChange(-1)}
          disabled={!isEditing}
        />
        <InfoButton
          info={line.otherBaggage?.info}
          onInfoChange={onInfoChange}
          disabled={!isEditing}
        />
      </div>
    </td>

    <td className="p-3 border-r text-center">
      <div className="flex items-center justify-center gap-1">
        <Input
          type="number"
          value={line.otherBaggage?.price || 0}
          onChange={(e) => onPriceChange(parseFloat(e.target.value) || 0)}
          disabled={!isEditing}
          className="w-16 px-2 py-1 border rounded text-sm text-center disabled:bg-gray-100"
        />
        <span className="text-sm font-medium">€</span>
      </div>
    </td>

    <td className="p-3 text-center">
      <div className="flex items-center justify-center gap-1">
        <Button
          icon={Plus}
          onClick={onAdd}
          variant="secondary"
          size="sm"
          className="p-1 bg-green-100 hover:bg-green-200"
          iconClassName="text-green-600"
          title="Ajouter une ligne"
        />
        <Button
          icon={Edit2}
          onClick={onToggleEdit}
          variant={isEditing ? "primary" : "secondary"}
          size="sm"
          className={`p-1 ${
            isEditing ? "bg-blue-500 text-white" : "bg-gray-200"
          }`}
          title="Éditer"
        />
        <Button
          icon={Trash2}
          onClick={onRemove}
          variant="secondary"
          size="sm"
          disabled={!canRemove}
          className="p-1 bg-red-100 hover:bg-red-200 disabled:opacity-50"
          iconClassName="text-red-600"
          title="Supprimer"
        />
      </div>
    </td>
  </tr>
);
