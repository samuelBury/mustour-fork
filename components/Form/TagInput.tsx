"use client";

import React, { useState, KeyboardEvent, ChangeEvent, FocusEvent } from "react";

export interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  className?: string;
}

const TagInput: React.FC<TagInputProps> = ({
  value,
  onChange,
  placeholder = "Entrez un ou plusieurs éléments...",
  className = "",
}) => {
  const [inputValue, setInputValue] = useState("");

  // Ajoute un tag s'il n'est pas vide et non déjà présent
  const addTag = (tag: string) => {
    const newTag = tag.trim();
    if (newTag && !value.includes(newTag)) {
      onChange([...value, newTag]);
    }
  };

  // Gère le changement de l'input
  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;

    // Si la chaîne contient une virgule ou un espace, on découpe en plusieurs tags
    if (val.includes(",")) {
      const parts = val
        .split(/[\s,]+/) // Sépare par espace ou virgule
        .map((p) => p.trim())
        .filter((p) => p !== "");
      parts.forEach((part) => addTag(part));
      setInputValue("");
    } else {
      setInputValue(val);
    }
  };

  // Ajoute le tag si l'utilisateur appuie sur "Entrée"
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (inputValue.trim()) {
        addTag(inputValue);
        setInputValue("");
      }
    }
  };

  // Ajoute le tag quand l'utilisateur quitte l'input
  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    if (inputValue.trim()) {
      addTag(inputValue);
      setInputValue("");
    }
  };

  // Supprime un tag
  const removeTag = (index: number) => {
    const newTags = [...value];
    newTags.splice(index, 1);
    onChange(newTags);
  };

  return (
    <div className={`flex flex-wrap gap-2 p-2 border rounded ${className}`}>
      {value.map((tag, index) => (
        <div
          key={index}
          className="flex items-center bg-blue-200 text-blue-800 px-2 py-1 rounded-full"
        >
          <span>{tag}</span>
          <button
            type="button"
            onClick={() => removeTag(index)}
            className="ml-1 text-red-500 hover:text-red-700"
          >
            &times;
          </button>
        </div>
      ))}
      <input
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={placeholder}
        className="outline-none flex-grow min-w-[150px]"
      />
    </div>
  );
};

export default TagInput;
