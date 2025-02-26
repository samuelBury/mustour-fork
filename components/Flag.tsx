import { nationalities } from "@/app/constants/country";
import { FlagComponent } from "country-flag-icons/react/3x2";

const Flag = ({ country }: { country: string }) => {
  return (
    <div className="flex items-center gap-2 pr-2">
      {(() => {
        const selectedNationality = nationalities().find(
          (n: { value: string; Flag: FlagComponent }) => n.value === country
        );
        if (selectedNationality?.Flag) {
          const Flag = selectedNationality.Flag;
          return <Flag width={24} height={18} />;
        }
        return null;
      })()}
    </div>
  );
};

export default Flag;
