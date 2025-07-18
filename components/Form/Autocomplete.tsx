import React, { useState } from "react";
import { twMerge } from "tailwind-merge";

interface AutocompleteProps {
  suggestions: { label: string; link: string }[];
  renderItem: (item: { label: string; link: string }) => React.ReactNode;
  onSelect: (item: { label: string; link: string }) => void;
  onSearch: (query: string) => void;
  placeholder?: string;
  classNames?: {
    container?: string;
    input?: string;
    list?: string;
    item?: string;
  };
}

const Autocomplete = ({
  suggestions = [],
  renderItem,
  onSelect,
  onSearch,
  placeholder = "Tapez pour chercher...",
  classNames,
}: AutocompleteProps) => {
  const [inputValue, setInputValue] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);
    if (value) {
      onSearch(value);
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const handleSelect = (item: { label: string; link: string }) => {
    setInputValue(item.label || "");
    setIsOpen(false);
    if (onSelect) onSelect(item);
  };

  return (
    <div
      className={twMerge("autocomplete relative w-full", classNames?.container)}
    >
      <input
        type="text"
        value={inputValue}
        onChange={handleChange}
        placeholder={placeholder}
        className={twMerge(
          "w-full border-2 border-gray-300 rounded-md p-2 text-black-500",
          classNames?.input
        )}
      />
      {isOpen && suggestions.length > 0 && (
        <ul
          className={twMerge(
            "autocomplete-list z-10 absolute top-full left-0 w-full bg-white border-2 border-gray-300 rounded-md shadow-md",
            classNames?.list
          )}
        >
          {suggestions.map((item, index) => (
            <li
              key={index}
              onClick={() => handleSelect(item)}
              className={twMerge(
                "p-2 cursor-pointer hover:bg-gray-100 text-black-500",
                classNames?.item
              )}
            >
              {renderItem ? renderItem(item) : item.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Autocomplete;
