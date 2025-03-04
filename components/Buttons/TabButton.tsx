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
  containerClassName = "flex gap-2",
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
            className="bg-lightGray hover:bg-lightGray/80 text-black-500 flex flex-col text-sm items-center gap-2 px-2 py-1 rounded-md border border-black-500"
          >
            {btn.icon}
            {btn.label}
          </Button>
        ))}
    </div>
  );
};

export default TabButtons;
