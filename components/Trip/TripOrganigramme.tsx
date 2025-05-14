"use client";

import { useOrganigramme } from "@/contexts/OrganigrammeContext";
import { Modal } from "@/components/ui/Modal";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";
import { Plane, Bus, Hotel, Pencil } from "lucide-react";
import InfoBlock from "@/components/Form/InfoBlock";
import Input from "@/components/Form/Input";
import ItemSearchPanel from "./ItemSearchPanel";

export default function TripOrganigramme() {
  const {
    transport,
    setTransport,
    transfert,
    setTransfert,
    hebergement,
    setHebergement,
    direction,
    toggleDirection,
    modalOpen,
    currentSection,
    handleSectionClick,
    closeModal,
    selectedItems,
    addItem,
    removeItem,
  } = useOrganigramme();

  const transportOptions = [
    { value: "Avion", label: "Avion" },
    { value: "Train", label: "Train" },
    { value: "Bateau", label: "Bateau" },
  ];

  const transfertOptions = [
    { value: "bus", label: "Bus" },
    { value: "taxi", label: "Taxi" },
    { value: "navette", label: "Navette" },
  ];

  const hebergementOptions = [
    { value: "Dubrovnik", label: "Dubrovnik" },
    { value: "Paris", label: "Paris" },
    { value: "Londres", label: "Londres" },
  ];

  return (
    <div className="bg-white rounded-lg shadow">
      <BlockTitle
        title="Préparation Organigramme"
        color="#F97316"
        rightElementOutside={
          <>
            <LabelBlock
              label="ALLER"
              className={{
                label: "bg-[#F97316] after:bg-[#F97316] text-white",
              }}
            >
              <Input
                type="checkbox"
                id="aller"
                checked={direction.aller}
                onChange={() => toggleDirection("aller")}
                className="form-checkbox h-5 w-5 text-blue-600 cursor-pointer"
              />
            </LabelBlock>
            <LabelBlock
              label="RETOUR"
              className={{
                label: "bg-primary after:bg-primary text-white",
              }}
            >
              <Input
                type="checkbox"
                id="retour"
                checked={direction.retour}
                onChange={() => toggleDirection("retour")}
                className="form-checkbox h-5 w-5 text-blue-600 cursor-pointer"
              />
            </LabelBlock>
          </>
        }
        classNames={{
          title: "text-white",
          content: "grid grid-cols-3 gap-4",
          rightElementOutside: "flex-1 flex items-center gap-4 justify-center",
        }}
        defaultFolded={false}
      >
        <LabelBlock
          label="Transports"
          icon={<Plane className="w-4 h-4" />}
          className={{
            label: "bg-primary after:bg-primary",
          }}
        >
          <div className="flex items-center w-full">
            <Select
              options={transportOptions}
              value={transport}
              onChange={(e) => setTransport(e.target.value)}
              className="w-full"
            />
            <button
              className="ml-2 bg-blue-100 p-1 rounded"
              onClick={() => handleSectionClick("transport")}
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
        </LabelBlock>

        <LabelBlock
          label="Transfert"
          icon={<Bus className="w-4 h-4" />}
          className={{
            label: "bg-primary after:bg-primary",
          }}
        >
          <div className="flex items-center w-full">
            <Select
              options={transfertOptions}
              value={transfert}
              onChange={(e) => setTransfert(e.target.value)}
              className="w-full"
            />
            <button
              className="ml-2 bg-blue-100 p-1 rounded"
              onClick={() => handleSectionClick("transfert")}
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
        </LabelBlock>

        <LabelBlock
          label="Hébergement"
          icon={<Hotel className="w-4 h-4" />}
          className={{
            label: "bg-primary after:bg-primary",
          }}
        >
          <div className="flex items-center w-full">
            <Select
              options={hebergementOptions}
              value={hebergement}
              onChange={(e) => setHebergement(e.target.value)}
              className="w-full"
            />
            <button
              className="ml-2 bg-blue-100 p-1 rounded"
              onClick={() => handleSectionClick("hebergement")}
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
        </LabelBlock>
        {/* <InfoBlock
          {...methods.register("trip.information")}
          className={{ label: "bg-[#F97316] after:bg-[#F97316]  " }}
        /> */}
      </BlockTitle>

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={currentSection ? `Configuration ${currentSection}` : ""}
      >
        {currentSection && (
          <ItemSearchPanel
            type={currentSection}
            selectedItems={selectedItems[currentSection]}
            onAddItem={(item) => addItem(currentSection, item)}
            onRemoveItem={(id) => removeItem(currentSection, id)}
          />
        )}
      </Modal>
    </div>
  );
}
