"use client";

import { useOrganigramme } from "@/contexts/OrganigrammeContext";
import { Modal } from "@/components/ui/Modal";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";
import {
  Plane,
  Bus,
  Hotel,
  Pencil,
  ForkKnife,
  Activity,
  Plus,
} from "lucide-react";
import InfoBlock from "@/components/Form/InfoBlock";
import Input from "@/components/Form/Input";
import { useFormContext } from "react-hook-form";
import { TripFormData, OrganigrammeSection } from "@/types/trip";
import { ChangeEvent } from "react";
import Button from "@/components/Button";
import OrganigrammeModal from "./OrganigrammeModal";

interface TripSubmitResult {
  success: boolean;
  error?: string;
  data?: { id: string };
}

interface TripOrganigrammeProps {
  tripId?: string | null;
  isEditing?: boolean;
  onSubmitTrip?: () => Promise<TripSubmitResult>;
}

export default function TripOrganigramme({
  tripId,
  isEditing,
  onSubmitTrip,
}: TripOrganigrammeProps) {
  const {
    transport,
    setTransport,
    transfert,
    setTransfert,
    hebergement,
    setHebergement,
    restauration,
    setRestauration,
    activites,
    setActivites,
    other,
    setOther,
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
  const {
    register,
    formState: { errors },
  } = useFormContext<TripFormData>();

  const transportOptions = [{ value: "flight", label: "Vol" }];

  const transfertOptions = [{ value: "autocar", label: "Autocar" }];

  const hebergementOptions = [{ value: "hotel", label: "Hotel" }];

  const restaurationOptions = [
    { value: "standard", label: "Standard" },
    { value: "premium", label: "Premium" },
  ];

  const activitesOptions = [
    { value: "visite", label: "Visite" },
    { value: "shopping", label: "Shopping" },
    { value: "sport", label: "Sport" },
  ];

  const autresOptions = [{ value: "excursion", label: "Excursion" }];

  const fileds: {
    label: string;
    icon: React.ReactElement;
    options: { value: string; label: string }[];
    value: string;
    onChange: (e: ChangeEvent<HTMLSelectElement>) => void;
    clickLabel: OrganigrammeSection;
  }[] = [
    {
      label: "Transports",
      icon: <Plane className="w-4 h-4" />,
      options: transportOptions,
      value: transport,
      onChange: (e) => setTransport(e.target.value),
      clickLabel: "transport",
    },
    {
      label: "Transfert",
      icon: <Bus className="w-4 h-4" />,
      options: transfertOptions,
      value: transfert,
      onChange: (e) => setTransfert(e.target.value),
      clickLabel: "transfert",
    },
    {
      label: "Hébergement",
      icon: <Hotel className="w-4 h-4" />,
      options: hebergementOptions,
      value: hebergement,
      onChange: (e) => setHebergement(e.target.value),
      clickLabel: "hebergement",
    },
    {
      label: "Restauration",
      icon: <ForkKnife className="w-4 h-4" />,
      options: restaurationOptions,
      value: restauration,
      onChange: (e) => setRestauration(e.target.value),
      clickLabel: "restaurations",
    },
    {
      label: "Activités",
      icon: <Activity className="w-4 h-4" />,
      options: activitesOptions,
      value: activites,
      onChange: (e) => setActivites(e.target.value),
      clickLabel: "activites",
    },
    {
      label: "Autres",
      icon: <Plus className="w-4 h-4" />,
      options: autresOptions,
      value: other,
      onChange: (e) => setOther(e.target.value),
      clickLabel: "other",
    },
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
          rightElementOutside:
            "flex-1 flex items-center ml-12 gap-48 justify-start",
        }}
        defaultFolded={false}
      >
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-9">
            <div className="grid grid-cols-3 gap-4 mb-4">
              {fileds.slice(0, 3).map((field) => (
                <LabelBlock
                  label={field.label}
                  icon={field.icon}
                  key={field.label}
                  className={{
                    label: "bg-primary after:bg-primary",
                  }}
                >
                  <div className="flex items-center w-full">
                    <Select
                      options={field.options}
                      value={field.value}
                      onChange={field.onChange}
                      className="w-full"
                    />
                    <Button
                      variant="primary"
                      className="ml-2 p-1 rounded"
                      onClick={() => handleSectionClick(field.clickLabel)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </div>
                </LabelBlock>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-4">
              {fileds.slice(3).map((field) => (
                <LabelBlock
                  label={field.label}
                  icon={field.icon}
                  key={field.label}
                  className={{
                    label: "bg-primary after:bg-primary",
                  }}
                >
                  <div className="flex items-center w-full">
                    <Select
                      options={field.options}
                      value={field.value}
                      onChange={field.onChange}
                      className="w-full"
                    />
                    <Button
                      variant="primary"
                      className="ml-2 p-1 rounded"
                      onClick={() => handleSectionClick(field.clickLabel)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </div>
                </LabelBlock>
              ))}
            </div>
          </div>
          <div className="col-span-3">
            <InfoBlock
              {...register("trip.information")}
              className={{ label: "bg-[#F97316] after:bg-[#F97316]" }}
            />
          </div>
        </div>
        <span>{errors.trip?.information?.message}</span>
      </BlockTitle>

      <OrganigrammeModal
        isOpen={modalOpen}
        onClose={closeModal}
        currentSection={currentSection}
        selectedItems={selectedItems}
        addItem={addItem}
        removeItem={removeItem}
        selectedTransportType={transport}
        tripId={tripId}
        isEditing={isEditing}
        onSubmitTrip={onSubmitTrip}
      />
    </div>
  );
}
