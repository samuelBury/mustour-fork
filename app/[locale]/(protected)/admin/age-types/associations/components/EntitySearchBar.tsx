"use client";

import { useState } from "react";
import { MagnifyingGlassIcon as SearchIcon } from "@heroicons/react/24/outline";

interface EntitySearchBarProps {
  onSearch: (query: string) => void;
  placeholder: string;
}

export default function EntitySearchBar({
  onSearch,
  placeholder,
}: EntitySearchBarProps) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <SearchIcon className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="submit"
          className="absolute inset-y-0 right-0 px-3 bg-teal-700 text-white rounded-r-md hover:bg-teal-800 focus:outline-none"
        >
          Rechercher
        </button>
      </div>
    </form>
  );
}
