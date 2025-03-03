import React, { useState } from "react";

const Autocomplete = ({
  suggestions = [],
  renderItem,
  onSelect,
  placeholder = "Tapez pour chercher...",
}) => {
  const [inputValue, setInputValue] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const filteredSuggestions = suggestions.filter((item) => {
    const value = typeof item === "string" ? item : item.value || "";
    return value.toLowerCase().includes(inputValue.toLowerCase());
  });

  const handleChange = (e) => {
    const value = e.target.value;
    setInputValue(value);
    setIsOpen(!!value);
  };

  const handleSelect = (item) => {
    const value = typeof item === "string" ? item : item.value || "";
    setInputValue(value);
    setIsOpen(false);
    if (onSelect) onSelect(item);
  };

  return (
    <div
      className="autocomplete"
      style={{ position: "relative", width: "300px" }}
    >
      <input
        type="text"
        value={inputValue}
        onChange={handleChange}
        placeholder={placeholder}
        style={{ width: "100%", boxSizing: "border-box" }}
      />
      {isOpen && filteredSuggestions.length > 0 && (
        <ul
          className="autocomplete-list"
          style={{
            listStyle: "none",
            margin: 0,
            padding: 0,
            border: "1px solid #ccc",
            position: "absolute",
            width: "100%",
            backgroundColor: "#fff",
            zIndex: 1000,
          }}
        >
          {filteredSuggestions.map((item, index) => (
            <li
              key={index}
              onClick={() => handleSelect(item)}
              style={{ padding: "8px", cursor: "pointer" }}
            >
              {renderItem
                ? renderItem(item)
                : typeof item === "string"
                ? item
                : item.value}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Autocomplete;
