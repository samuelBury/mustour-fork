import LabelBlock from "@/components/Form/LabelBlock";
import Select from "@/components/Form/Select";

const Floor = () => {
  return (
    <div className="w-full flex justify-around border border-lightGray2 p-2 rounded-md gap-2">
      <div className="bg-lightGray2 flex justify-between gap-2 p-2 rounded-lg">
        Etage
        <Select
          className="w-24 bg-white border border-black-500 rounded-md"
          options={[
            {
              label: "1",
              value: "1",
            },
            {
              label: "2",
              value: "2",
            },
          ]}
        />
      </div>
      <div className="bg-lightGray2 flex justify-between gap-2 p-2 rounded-lg">
        Alle
        <Select
          className="w-24 bg-white border border-black-500 rounded-md"
          options={[
            {
              label: "Gauche",
              value: "left",
            },
            {
              label: "Droite",
              value: "right",
            },
          ]}
        />
      </div>
      <LabelBlock label="Nombre de chambre par étage">
        <input className="w-24" type="number" />
      </LabelBlock>

      <LabelBlock
        className={{
          content: "bg-lightGray2 flex gap-2 justify-around",
        }}
        label="Nombre de "
      >
        <Select
          className="w-24  bg-white border border-black-500 rounded-md"
          options={[
            {
              label: "Couloir",
              value: "corridor",
            },
          ]}
        />
        <input
          className="w-24  h-full text-center border border-black-500 bg-white rounded-md"
          type="number"
          placeholder="2"
        />
      </LabelBlock>
    </div>
  );
};

export default Floor;
