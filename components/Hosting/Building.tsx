import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import Floor from "./Floor";
const formColor = "bg-secondary after:bg-secondary";
const inputColor = "bg-secondary/50";

const inputs = [
  {
    label: "Type",
    type: "text",
    placeholder: "Building",
  },
  {
    label: "Nom",
    type: "text",
    placeholder: "Batiment 1",
  },
  {
    label: "Numéro du batiment",
    type: "number",
    placeholder: "101",
  },
  {
    label: "Nombre total de chambres",
    type: "number",
    placeholder: "10",
  },
  {
    label: "Nombre d'étages",
    type: "number",
    placeholder: "5",
  },
];

const Building = () => {
  return (
    <BlockTitle
      rightElement={inputs.map((input) => (
        <LabelBlock
          key={input.label}
          label={input.label}
          className={{
            label: `${formColor} text-sm`,
            content: "bg-lightGray2 text-sm",
          }}
        >
          <input
            type={input.type}
            className="bg-lightGray2 text-sm max-w-[100px] p-2 outline-none"
            placeholder={input.placeholder}
          />
        </LabelBlock>
      ))}
      color="#D8D7C3"
      classNames={{
        hr: "border-[#C7B198]",
        rightElement: "flex flex-wrap justify-between w-full gap-4",
        title: "w-full",
      }}
      title="Batiments"
    >
      <Floor />
    </BlockTitle>
  );
};

export default Building;
