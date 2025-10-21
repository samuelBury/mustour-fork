import { buildReference } from "@/lib/reference";
import EntitySearch from "./EntitySearch";
import { EntityTopConfig } from "../configs/entityTopConfig";
import { Building2, Truck, User } from "lucide-react";

interface EntityTopProps {
  entity: Record<string, unknown>;
  config: EntityTopConfig;
}

const EntityTop = ({ entity, config }: EntityTopProps) => {
  // Construction de la référence selon la configuration
  const refEntity =
    entity && config.showReference
      ? buildReference({
          prefix: config.referenceFields.prefix
            ? (entity.prefix as string)
            : "",
          fetishNumber: config.referenceFields.fetishNumber
            ? (entity.fetishNumber as number)
            : 0,
          year: config.referenceFields.year ? (entity.year as number) : 0,
          startNumber: config.referenceFields.startNumber
            ? (entity.startNumber as number)
            : 0,
        })
      : null;

  // Date de création
  const creationDate =
    entity && config.showCreationDate && entity.createdAt
      ? new Date(entity.createdAt as string).toLocaleDateString("fr-FR")
      : null;

  // Sélection de l'icône
  const IconComponent =
    config.icon === "building"
      ? Building2
      : config.icon === "truck"
      ? Truck
      : User;

  return (
    <div className="bg-teal-800 text-white p-4 flex items-center justify-between w-full">
      <div className="flex items-center gap-10">
        <div className="p-2 bg-teal-700 rounded-full">
          <IconComponent className="h-6 w-6" />
        </div>
        <h1 className="text-2xl text-white font-bold">{config.title}</h1>
        {refEntity && (
          <span className="text-white font-bold text-[1.3rem]">
            Ref. : {refEntity}{" "}
            {config.showFamilyNumber && entity.familyNumber && (
              <span className="text-[1.2rem]">
                {entity.familyNumber as string}
              </span>
            )}
          </span>
        )}
        {creationDate && (
          <div className="text-white font-bold text-[1.3rem]">
            Création le : {creationDate}
          </div>
        )}
      </div>
      <div className="min-w-[300px]">
        <EntitySearch config={config} />
      </div>
    </div>
  );
};

export default EntityTop;
