import { Users, Baby } from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";
import Input from "@/components/Form/Input";

interface PassengerSelectorProps {
  adults: number;
  childrens: number;
  childrenAges: number[];
  babiesAges: number[];
  babies: number;
  onBabiesChange: (value: number) => void;
  onBabyAgeChange: (index: number, age: number) => void;
  onAdultsChange: (value: number) => void;
  onChildrenChange: (value: number) => void;
  onChildAgeChange: (index: number, age: number) => void;
  errors?: {
    adults?: string;
    childrens?: string;
    childrenAges?: string[];
    babies?: string;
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
  onBabiesChange,
  onBabyAgeChange,
  babies,
  babiesAges,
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

  const handleBabiesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    onBabiesChange(Math.max(0, value));
  };

  const handleBabyAgeChange =
    (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const age = parseInt(e.target.value) || 0;
      onBabyAgeChange(index, Math.min(maxChildAge, Math.max(0, age)));
    };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <LabelBlock label="Adultes" icon={Users} error={errors?.adults}>
          <Input
            type="number"
            min={1}
            value={adults}
            onChange={handleAdultsChange}
            className="w-full [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
          />
        </LabelBlock>{" "}
        <div>
          <LabelBlock label="Enfants" icon={Baby} error={errors?.childrens}>
            <Input
              type="number"
              min={0}
              value={childrens}
              onChange={handleChildrenChange}
              className="w-full [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
            />
          </LabelBlock>
          {childrens > 0 && (
            <div className="flex flex-col gap-2">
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
                    className="w-full px-4 py-2 [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                    placeholder="Âge"
                  />
                </LabelBlock>
              ))}
            </div>
          )}
        </div>
        <div>
          <LabelBlock label="Bébés" icon={Baby} error={errors?.babies}>
            <Input
              type="number"
              min={0}
              value={babies}
              onChange={handleBabiesChange}
              className="w-full [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
            />
          </LabelBlock>
          {babies > 0 && (
            <div className="flex flex-col gap-2">
              {Array.from({ length: babies }).map((_, index) => (
                <LabelBlock
                  key={index}
                  label={`Bébé ${index + 1}`}
                  className={{
                    containerOuter: "w-full",
                  }}
                >
                  <Input
                    type="number"
                    min={0}
                    max={maxChildAge}
                    value={babiesAges[index] ?? 0}
                    onChange={handleBabyAgeChange(index)}
                    className="w-full px-4 py-2 [&::-webkit-inner-spin-button]:opacity-100 [&::-webkit-outer-spin-button]:opacity-100"
                    placeholder="Âge"
                  />
                </LabelBlock>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default PassengerSelector;
