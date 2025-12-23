import {
  Tv,
  Wifi,
  Wine,
  Snowflake,
  WashingMachine,
  ShowerHead,
  Bath,
  WavesLadder,
  Building,
  UtensilsCrossed,
  PawPrint,
  Accessibility,
  Lock,
} from "lucide-react";
import { Icon } from "@iconify/react";

const OptionsIcon = ({ value }: { value: string }) => {
  return getOptionIcon(value);
};

export default OptionsIcon;

const getOptionIcon = (value: string) => {
  const iconProps = { className: "w-8 h-8" };

  switch (value) {
    case "tv":
      return <Tv {...iconProps} />;
    case "wifi":
      return <Wifi {...iconProps} />;
    case "mini-bar":
      return <Wine {...iconProps} />;
    case "climatisation":
      return <Snowflake {...iconProps} />;
    case "parking":
      return <Icon icon="mdi:parking" width="26" height="26" />;
    case "lave-linge":
      return <WashingMachine {...iconProps} />;
    case "lave-vaisselle":
      return <Icon icon="material-symbols:dishwasher" width="26" height="26" />;
    case "baignoire":
      return <Bath {...iconProps} />;
    case "douche":
      return <ShowerHead {...iconProps} />;
    case "jacuzzi":
      return <Icon icon="mdi:hot-tub" width="26" height="26" />;
    case "piscine":
      return <WavesLadder {...iconProps} />;
    case "terasse":
      return <Icon icon="mdi:table-chair" width="26" height="26" />;
    case "balcony":
      return <Icon icon="mdi:balcony" width="26" height="26" />;
    case "balcony":
      return <Building {...iconProps} />;
    case "babyBed":
      return <Icon icon="mdi:baby-room-outline" width="26" height="26" />;
    case "coffre-fort":
      return <Lock {...iconProps} />;
    case "restaurant":
      return <UtensilsCrossed {...iconProps} />;
    case "animaux":
      return <PawPrint {...iconProps} />;
    case "pmr":
      return <Accessibility {...iconProps} />;
    default:
      return null;
  }
};
