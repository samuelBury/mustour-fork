"use client";

import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";
import TagInput from "@/components/Form/TagInput";
import { useState, useEffect } from "react";
import useUnsavedChangesWarning from "@/hooks/globals/useUnsaveChangeWarning";

interface SettingsManagerProps {
  initialValues: {
    bedTypes: string[];
    roomTypes: string[];
    options: string[];
    supplyEquipment: string[];
    extraBedTypes: string[];
    sectionTypes: string[];
  };
}

const SettingsManager: React.FC<SettingsManagerProps> = ({ initialValues }) => {
  const [bedTypes, setBedTypes] = useState<string[]>(initialValues.bedTypes);
  const [roomTypes, setRoomTypes] = useState<string[]>(initialValues.roomTypes);
  const [options, setOptions] = useState<string[]>(initialValues.options);
  const [supplyEquipment, setSupplyEquipment] = useState<string[]>(
    initialValues.supplyEquipment
  );
  const [extraBedTypes, setExtraBedTypes] = useState<string[]>(
    initialValues.extraBedTypes
  );
  const [sectionTypes, setSectionTypes] = useState<string[]>(
    initialValues.sectionTypes
  );

  // 🔥 Nouvelle gestion des états de chargement par type de setting
  const [isLoading, setIsLoading] = useState<Record<string, boolean>>({
    BED_TYPE: false,
    ROOM_TYPE: false,
    OPTIONS: false,
    SUPPLY_EQUIP: false,
    EXTRA_BED_TYPE: false,
    SECTION_TYPE: false,
  });

  const [isDirty, setIsDirty] = useState(false);

  // Vérifier si les données actuelles sont différentes des valeurs initiales
  useEffect(() => {
    const hasChanges =
      JSON.stringify(bedTypes) !== JSON.stringify(initialValues.bedTypes) ||
      JSON.stringify(roomTypes) !== JSON.stringify(initialValues.roomTypes) ||
      JSON.stringify(options) !== JSON.stringify(initialValues.options) ||
      JSON.stringify(supplyEquipment) !==
        JSON.stringify(initialValues.supplyEquipment) ||
      JSON.stringify(extraBedTypes) !==
        JSON.stringify(initialValues.extraBedTypes) ||
      JSON.stringify(sectionTypes) !==
        JSON.stringify(initialValues.sectionTypes);

    setIsDirty(hasChanges);
  }, [
    bedTypes,
    roomTypes,
    options,
    supplyEquipment,
    extraBedTypes,
    sectionTypes,
    initialValues,
  ]);

  // 📌 Utilisation du hook pour prévenir la fermeture accidentelle
  useUnsavedChangesWarning({ isDirty });

  const handleSave = async (type: string, values: string[]) => {
    setIsLoading((prev) => ({ ...prev, [type]: true }));

    const settingType = typeOfSettings.find(
      (setting) => setting.type === type
    )?.label;

    try {
      const response = await fetch(`/api/settings/room-type`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, items: values }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Une erreur est survenue");
      }

      toast({
        title: "Succès",
        description: `${settingType} enregistrés avec succès.`,
      });

      // ✅ Marquer comme "non modifié" après l'enregistrement
      setIsDirty(false);
    } catch (error) {
      console.error(
        `Erreur lors de l'enregistrement de ${settingType}:`,
        error
      );
      toast({
        title: "Erreur",
        description: `Impossible d'enregistrer ${settingType}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading((prev) => ({ ...prev, [type]: false }));
    }
  };

  return (
    <div className="space-y-8 p-6 border rounded-lg shadow-md">
      <h1 className="text-2xl font-bold">Gestion des paramètres</h1>

      {/* Paramètre : Types de lits */}
      <div>
        <h2 className="text-lg font-semibold">Types de lits réguliers</h2>
        <TagInput
          value={bedTypes}
          onChange={setBedTypes}
          placeholder="Ex: Lit King Size, Lit simple..."
        />
        <Button
          onClick={() => handleSave("BED_TYPE", bedTypes)}
          className="mt-2"
          disabled={isLoading.BED_TYPE}
        >
          {isLoading.BED_TYPE ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>

      <div>
        <h2 className="text-lg font-semibold">Types de lits extra</h2>
        <TagInput
          value={extraBedTypes}
          onChange={setExtraBedTypes}
          placeholder="Ex: Canapé, lit clic-clac..."
        />
        <Button
          onClick={() => handleSave("EXTRA_BED_TYPE", extraBedTypes)}
          className="mt-2"
          disabled={isLoading.EXTRA_BED_TYPE}
        >
          {isLoading.EXTRA_BED_TYPE ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>

      {/* Paramètre : Types de chambres */}
      <div>
        <h2 className="text-lg font-semibold">Types de chambres</h2>
        <TagInput
          value={roomTypes}
          onChange={setRoomTypes}
          placeholder="Ex: Suite, Chambre Standard..."
        />
        <Button
          onClick={() => handleSave("ROOM_TYPE", roomTypes)}
          className="mt-2"
          disabled={isLoading.ROOM_TYPE}
        >
          {isLoading.ROOM_TYPE ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>

      {/* Paramètre : Labels personnalisés pour les types de sections */}
      <div>
        <h2 className="text-lg font-semibold">Labels des types de sections</h2>
        <p className="text-sm text-gray-600 mb-2">
          Personnalisez les noms des types de sections (Chambre, Salon, Bureau, Cuisine, Salle de bain, Autre)
        </p>
        <TagInput
          value={sectionTypes}
          onChange={setSectionTypes}
          placeholder="Ex: Suite parentale, Living, Espace travail..."
        />
        <Button
          onClick={() => handleSave("SECTION_TYPE", sectionTypes)}
          className="mt-2"
          disabled={isLoading.SECTION_TYPE}
        >
          {isLoading.SECTION_TYPE ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>

      {/* Paramètre : Options */}
      <div>
        <h2 className="text-lg font-semibold">Options diverses</h2>
        <TagInput
          value={options}
          onChange={setOptions}
          placeholder="Ex: Balcon, terrasse..."
        />
        <Button
          onClick={() => handleSave("OPTIONS", options)}
          className="mt-2"
          disabled={isLoading.OPTIONS}
        >
          {isLoading.OPTIONS ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>

      {/* Paramètre : Équipements supplémentaires */}
      <div>
        <h2 className="text-lg font-semibold">Équipements supplémentaires</h2>
        <TagInput
          value={supplyEquipment}
          onChange={setSupplyEquipment}
          placeholder="Ex: Lit bebe, machine à café..."
        />
        <Button
          onClick={() => handleSave("SUPPLY_EQUIP", supplyEquipment)}
          className="mt-2"
          disabled={isLoading.SUPPLY_EQUIP}
        >
          {isLoading.SUPPLY_EQUIP ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>
    </div>
  );
};

export default SettingsManager;

const typeOfSettings = [
  {
    label: "Types de lits",
    type: "BED_TYPE",
    placeholder: "Ex: Lit King Size, Lit simple...",
  },
  {
    label: "Types de chambres",
    type: "ROOM_TYPE",
    placeholder: "Ex: Suite, Chambre Standard...",
  },
  {
    label: "Types de sections",
    type: "SECTION_TYPE",
    placeholder: "Ex: Chambre, Salon, Bureau...",
  },
  {
    label: "Options diverses",
    type: "OPTIONS",
    placeholder: "Ex: Climatisation, Wi-Fi, Vue sur mer...",
  },
  {
    label: "Équipements supplémentaires",
    type: "SUPPLY_EQUIP",
    placeholder: "Ex: Mini Bar, Coffre-fort...",
  },
  {
    label: "Types de lits extra",
    type: "EXTRA_BED_TYPE",
    placeholder: "Ex: Canapé, lit clic-clac...",
  },
];
