import { Users, Baby } from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";

interface PassengerSelectorProps {
  adults: number;
  childrens: number;
  childrenAges: number[];
  onAdultsChange: (value: number) => void;
  onChildrenChange: (value: number) => void;
  onChildAgeChange: (index: number, age: number) => void;
  errors?: {
    adults?: string;
    childrens?: string;
    childrenAges?: string[];
  };
  maxChildAge?: number;
}

const PassengerSelector = ({
  adults,
  childrens,
  childrenAges,
  onAdultsChange,
  onChildrenChange,
  onChildAgeChange,
  errors,
  maxChildAge = 18,
}: PassengerSelectorProps) => {
  const handleAdultsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    onAdultsChange(Math.max(1, value));
  };

  const handleChildrenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    onChildrenChange(Math.max(0, value));
  };

  const handleChildAgeChange =
    (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const age = parseInt(e.target.value) || 0;
      onChildAgeChange(index, Math.min(maxChildAge, Math.max(0, age)));
    };

  return (
    <>
      <div className="flex gap-3">
        <LabelBlock label="Adultes" icon={Users} error={errors?.adults}>
          <Input
            type="number"
            min={1}
            value={adults}
            onChange={handleAdultsChange}
            className="w-full"
          />
        </LabelBlock>

        <LabelBlock label="Enfants" icon={Baby} error={errors?.childrens}>
          <Input
            type="number"
            min={0}
            value={childrens}
            onChange={handleChildrenChange}
            className="w-full"
          />
        </LabelBlock>
      </div>
      {childrens > 0 && (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: childrens }).map((_, index) => (
            <LabelBlock
              key={index}
              label={`Enfant ${index + 1}`}
              error={errors?.childrenAges?.[index]}
              className={{
                containerOuter: "w-full",
              }}
            >
              <Input
                type="number"
                min={0}
                max={maxChildAge}
                value={childrenAges[index] ?? 0}
                onChange={handleChildAgeChange(index)}
                className="w-full px-4 py-2"
                placeholder="Âge"
              />
            </LabelBlock>
          ))}
        </div>
      )}
    </>
  );
};

export default PassengerSelector;
