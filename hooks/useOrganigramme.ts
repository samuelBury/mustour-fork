import { TripFormData } from "@/types/trip";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { TripFormSchema } from "@/types/trip";
import { useState } from "react";

type OrganigrammeSection = "transport" | "transfert" | "hebergement";
type Direction = "aller" | "retour";

export function useOrganigramme() {
  const [transport, setTransport] = useState<string>("avion");
  const [transfert, setTransfert] = useState<string>("autocar");
  const [hebergement, setHebergement] = useState<string>("Dubrovnik");
  const [direction, setDirection] = useState<Record<Direction, boolean>>({
    aller: true,
    retour: false,
  });

  const methods = useForm<TripFormData>({
    resolver: zodResolver(TripFormSchema),
    defaultValues: {
      trip: {
        information: "",
      },
    },
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [currentSection, setCurrentSection] =
    useState<OrganigrammeSection | null>(null);

  const handleSectionClick = (section: OrganigrammeSection) => {
    setCurrentSection(section);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setCurrentSection(null);
  };

  const toggleDirection = (dir: Direction) => {
    setDirection((prev) => ({
      ...prev,
      aller: dir === "aller" ? !prev.aller : false,
      retour: dir === "retour" ? !prev.retour : false,
    }));
  };

  return {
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
    methods,
  };
}
