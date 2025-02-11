"use client";
import { useForm } from "react-hook-form";

import Top from "./Top";
import LabelBlock from "./LabelBlock";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { nationalities } from "@/app/constants/client";
import { useState } from "react";
import Rating from "@/components/Form/Rating";
import Image from "next/image";
import InputFilePhoto from "@/components/Form/InputFilePhoto";
import InfoBlock from "./InfoBlock";
const ClientSheet = () => {
  const [civilite, setCivilite] = useState<string>("");
  const [nationality, setNationality] = useState<string>("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [info, setInfo] = useState<string>("");

  const { register, handleSubmit } = useForm();

  const onSubmit = (data: any) => {
    console.log(data);
  };

  console.log("nationality", nationality);

  return (
    <div className="w-full flex-wrap flex gap-4 ">
      <Top />
      <form onSubmit={handleSubmit(onSubmit)} className="flex p-6 gap-4">
        <div className="flex gap-4 items-center flex-col">
          {photo && (
            <Image
              src={URL.createObjectURL(photo)}
              alt="Client"
              width={300}
              height={100}
            />
          )}
          <InputFilePhoto onChange={(e) => setPhoto(e.target.files?.[0])} />
        </div>
        <div className="flex gap-4 items-start flex-wrap">
          <LabelBlock label="Civilité">
            <Select
              value={civilite}
              onChange={(value) => setCivilite(value)}
              options={[
                {
                  label: "Monsieur",
                  value: "MR",
                },
                {
                  label: "Madame",
                  value: "MME",
                },
              ]}
            />
          </LabelBlock>
          <LabelBlock label="Nom">
            <Input type="text" placeholder="Nom" />
          </LabelBlock>
          <LabelBlock label="Prénom">
            <Input type="text" placeholder="Prénom" />
          </LabelBlock>

          <LabelBlock label="Né à">
            <Input type="text" placeholder="Paris" />
          </LabelBlock>
        </div>

        <div className="flex gap-4 items-start flex-wrap">
          <LabelBlock label="Age">
            <Input type="number" placeholder="Age" />
          </LabelBlock>

          <LabelBlock label="Né le">
            <Input type="date" placeholder="Date de naissance" />
          </LabelBlock>

          <LabelBlock label="Nationalité">
            <Select
              value={nationality}
              onChange={(value) => setNationality(value)}
              options={nationalities.map((nationality) => ({
                label: nationality.label,
                value: nationality.value,
              }))}
            />

            {nationality && (
              <span className="text-xl">
                {nationalities.find((n) => n.value === nationality)?.flag}
              </span>
            )}
          </LabelBlock>

          <LabelBlock label="Note">
            <Rating handleChange={() => {}} />
          </LabelBlock>

          <LabelBlock label="Profession">
            <Input type="text" placeholder="Profession" />
          </LabelBlock>
        </div>
        <InfoBlock value={info} onChange={setInfo} />
      </form>
    </div>
  );
};

export default ClientSheet;
