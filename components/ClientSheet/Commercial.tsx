"use client";
import { useState } from "react";
import LabelBlock from "./LabelBlock";
import Select from "../Form/Select";
import { ClientFormData } from "@/types/client";
import Link from "next/link";
import { removeLocalStorage, setLocalStorage } from "@/utils/localStorage";

const Commercial = (client: ClientFormData) => {
  const [demande, setDemande] = useState<string>("");
  const [actionCommerciale, setActionCommerciale] = useState<string>("");

  const handleDemande = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setDemande(e.target.value);
    if (e.target.value) {
      setLocalStorage("demande", {
        demande: e.target.value,
        client: client,
      });
    } else {
      removeLocalStorage("demande");
    }
  };

  return (
    <div className="flex justify-between gap-4">
      <LabelBlock
        className={{
          content: "bg-[#e4e4e4]",
        }}
        label="Demande"
      >
        <Select
          onChange={handleDemande}
          options={[
            { label: "Aller vers une demande", value: "" },
            {
              label: "demande de borchure pour pessah",
              value: "demande de borchure pour pessah",
            },
            {
              label: "demande de devis pour pessah",
              value: "demande de devis pour pessah",
            },
          ]}
        />
      </LabelBlock>
      {demande && (
        <Link href={"/dashboard/produits/"} target="_blank">
          <span className="text-blue-500">Aller vers une demande</span>
        </Link>
      )}
      <LabelBlock
        className={{
          content: "bg-[#e4e4e4]",
        }}
        label="Action commerciale"
      >
        <Select
          options={[{ label: "Rappel le 18/02/2025", value: "rappel" }]}
        />
      </LabelBlock>
    </div>
  );
};

export default Commercial;
