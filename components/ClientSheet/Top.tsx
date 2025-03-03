import { ClientAndDBData } from "@/types/client";
import Autocomplete from "@/components/Form/Autocomplete";

interface TopProps {
  client: ClientAndDBData;
}

const Top = ({ client }: TopProps) => {
  const refClient = client
    ? `${client.prefix || ""} ${client.fetishNumber || ""} ${
        client.year || ""
      } ${client.startNumber || ""} `
    : null;
  const creationDate = client
    ? client.createdAt?.toLocaleDateString("fr-FR")
    : null;

  const suggestions = [
    { value: "John Doe", label: "John Doe" },
    { value: "Jane Doe", label: "Jane Doe" },
    { value: "John Smith", label: "John Smith" },
  ];

  return (
    <div className="bg-teal-800 text-white p-4 flex flex-wrap items-center justify-between w-full">
      <div className="flex items-center gap-10">
        <div className="p-2 bg-teal-700 rounded-full">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            />
          </svg>
        </div>
        <h1 className="text-2xl text-white font-bold">
          FICHE CLIENT INDIVIDUEL
        </h1>
        <span className="text-white font-bold text-[1.3rem]">
          Ref.client : {refClient}{" "}
          <span className="text-[1.2rem]">{client?.familyNumber || ""}</span>{" "}
        </span>
        <div className="text-white font-bold text-[1.3rem]">
          Création le : {creationDate}
        </div>
      </div>

      <div className="flex items-center gap-8">
        <div className="flex items-center gap-2">
          <Autocomplete
            suggestions={[]}
            renderItem={(item) => <div>{item}</div>}
            onSelect={(item) => {
              console.log(item);
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default Top;
