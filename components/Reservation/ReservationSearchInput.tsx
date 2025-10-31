"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";

interface ReservationSearchInputProps {
  initialValue?: string;
}

export default function ReservationSearchInput({
  initialValue = "",
}: ReservationSearchInputProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState(initialValue);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    const params = new URLSearchParams(window.location.search);
    if (value) {
      params.set("search", value);
    } else {
      params.delete("search");
    }
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="flex-1">
      <LabelBlock
        label="Recherche"
        icon={<Search />}
        className={{ container: "w-full" }}
      >
        <Input
          placeholder="Rechercher par client ou voyage..."
          value={searchTerm}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full px-3 py-2 outline-none"
        />
      </LabelBlock>
    </div>
  );
}
