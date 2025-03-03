import React, { useState } from "react";

interface AutocompleteProps {
  suggestions: { label: string; link: string }[];
  renderItem: (item: { label: string; link: string }) => React.ReactNode;
  onSelect: (item: { label: string; link: string }) => void;
  onSearch: (query: string) => void;
  placeholder?: string;
}

const Autocomplete = ({
  suggestions = [],
  renderItem,
  onSelect,
  onSearch,
  placeholder = "Tapez pour chercher...",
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
    <div className="autocomplete relative w-full">
      <input
        type="text"
        value={inputValue}
        onChange={handleChange}
        placeholder={placeholder}
        className="w-full border-2 border-gray-300 rounded-md p-2 text-black-500"
      />
      {isOpen && suggestions.length > 0 && (
        <ul className="autocomplete-list z-10 absolute top-full left-0 w-full bg-white border-2 border-gray-300 rounded-md shadow-md">
          {suggestions.map((item, index) => (
            <li
              key={index}
              onClick={() => handleSelect(item)}
              className="p-2 cursor-pointer hover:bg-gray-100 text-black-500"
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
