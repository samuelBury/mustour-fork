"use client";
import React from "react";
import Button from "@/components/Button";

export interface TabButtonConfig {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

interface TabButtonsProps {
  currentTab: string;
  buttons: TabButtonConfig[];
  onTabChange: (newTab: string) => void;
  containerClassName?: string;
}

const TabButtons: React.FC<TabButtonsProps> = ({
  currentTab,
  buttons,
  onTabChange,
  containerClassName = "flex gap-1",
}) => {
  return (
    <div className={containerClassName}>
      {buttons
        .filter((btn) => btn.value !== currentTab)
        .map((btn) => (
          <Button
            key={btn.value}
            type="button"
            onClick={() => onTabChange(btn.value)}
            className="bg-lightBrown hover:bg-lightBrown/80 text-black-500 flex flex-col text-xs items-center gap-1 px-1 py-0.5 rounded-md border border-black-500"
          >
            <div className="w-3 h-3">{btn.icon}</div>
            {btn.label}
          </Button>
        ))}
    </div>
  );
};

export default TabButtons;
