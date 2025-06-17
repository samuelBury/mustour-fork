import React, { useState } from "react";
import { Plus, Minus, Info } from "lucide-react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";

interface WeightControlProps {
  weight: number;
  onIncrease: () => void;
  onDecrease: () => void;
  disabled?: boolean;
  unit?: string;
}

export const WeightControl: React.FC<WeightControlProps> = ({
  weight,
  onIncrease,
  onDecrease,
  disabled = false,
  unit = "kg",
}) => (
  <div className="flex items-center justify-center gap-1">
    <Button
      icon={Minus}
      size="sm"
      variant="primary"
      onClick={onDecrease}
      disabled={disabled}
      className="w-6 h-6 flex items-center justify-center bg-red-500 hover:bg-red-600 text-white p-0"
      iconClassName="w-3 h-3"
    />
    <div className="px-3 py-1 bg-gray-100 rounded text-sm font-medium min-w-[50px]">
      {weight} {unit}
    </div>
    <Button
      icon={Plus}
      size="sm"
      variant="primary"
      onClick={onIncrease}
      disabled={disabled}
      className="w-6 h-6 flex items-center justify-center bg-green-500 hover:bg-green-600 text-white p-0"
      iconClassName="w-3 h-3"
    />
  </div>
);

interface InclusionStatusProps {
  isIncluded: boolean;
  info?: string;
  onToggle: () => void;
  onInfoChange?: (info: string) => void;
  disabled?: boolean;
}

export const InclusionStatus: React.FC<InclusionStatusProps> = ({
  isIncluded,
  info = "",
  onToggle,
  onInfoChange,
  disabled = false,
}) => {
  const [showInfoPopup, setShowInfoPopup] = useState(false);
  const [tempInfo, setTempInfo] = useState(info);

  const handleSaveInfo = () => {
    onInfoChange?.(tempInfo);
    setShowInfoPopup(false);
  };

  const handleCancel = () => {
    setTempInfo(info);
    setShowInfoPopup(false);
  };

  return (
    <div className="relative">
      <div className="flex items-center justify-center gap-2">
        <Input
          type="checkbox"
          checked={isIncluded}
          onChange={onToggle}
          disabled={disabled}
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
        />
        <span className="text-xs font-medium">Inclus</span>
        <Button
          icon={Info}
          onClick={() => setShowInfoPopup(true)}
          disabled={disabled}
          variant="transparent"
          size="sm"
          className="p-0 text-blue-500 hover:text-blue-700 disabled:opacity-50"
          iconClassName="w-4 h-4"
          title="Informations"
        />
      </div>

      {showInfoPopup && (
        <div className="absolute top-full left-0 z-50 mt-2 p-3 bg-white border border-gray-300 rounded-lg shadow-lg min-w-[200px]">
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-700">
              Informations :
            </label>
            <textarea
              value={tempInfo}
              onChange={(e) => setTempInfo(e.target.value)}
              placeholder="Ajoutez des informations..."
              className="w-full text-xs px-2 py-1 border rounded resize-none"
              rows={3}
            />
            <div className="flex gap-2 justify-end">
              <Button
                onClick={handleCancel}
                variant="secondary"
                size="sm"
                className="px-2 py-1 text-xs"
              >
                Annuler
              </Button>
              <Button
                onClick={handleSaveInfo}
                variant="primary"
                size="sm"
                className="px-2 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white"
              >
                Sauver
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface InfoButtonProps {
  info?: string;
  onInfoChange?: (info: string) => void;
  disabled?: boolean;
}

export const InfoButton: React.FC<InfoButtonProps> = ({
  info = "",
  onInfoChange,
  disabled = false,
}) => {
  const [showInfoPopup, setShowInfoPopup] = useState(false);
  const [tempInfo, setTempInfo] = useState(info);

  const handleSaveInfo = () => {
    onInfoChange?.(tempInfo);
    setShowInfoPopup(false);
  };

  const handleCancel = () => {
    setTempInfo(info);
    setShowInfoPopup(false);
  };

  return (
    <div className="relative flex justify-center">
      <Button
        icon={Info}
        onClick={() => setShowInfoPopup(true)}
        disabled={disabled}
        variant="transparent"
        size="sm"
        className="p-1 text-blue-500 hover:text-blue-700 disabled:opacity-50"
        iconClassName="w-4 h-4"
        title="Informations"
      />

      {showInfoPopup && (
        <div className="absolute top-full left-1/2 transform -translate-x-1/2 z-50 mt-2 p-3 bg-white border border-gray-300 rounded-lg shadow-lg min-w-[200px]">
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-700">
              Informations :
            </label>
            <textarea
              value={tempInfo}
              onChange={(e) => setTempInfo(e.target.value)}
              placeholder="Ajoutez des informations..."
              className="w-full text-xs px-2 py-1 border rounded resize-none"
              rows={3}
            />
            <div className="flex gap-2 justify-end">
              <Button
                onClick={handleCancel}
                variant="secondary"
                size="sm"
                className="px-2 py-1 text-xs"
              >
                Annuler
              </Button>
              <Button
                onClick={handleSaveInfo}
                variant="primary"
                size="sm"
                className="px-2 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white"
              >
                Sauver
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
