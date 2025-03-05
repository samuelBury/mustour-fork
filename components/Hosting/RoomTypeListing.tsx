import Button from "@/components/Button";
import { File } from "lucide-react";
import RoomDetails from "./RoomDetails/index";
const RoomTypeListing = ({ hostingId }: { hostingId: string }) => {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex justify-between items-center gap-2">
        <h2 className="text-[2.5rem] font-bold">Types de chambres</h2>
        <Button type="button" variant="primary" className="text-white">
          <File className="w-4 h-4" />
          Ajouter un type de chambre
        </Button>
      </div>
      <RoomDetails hostingId={hostingId} />
    </div>
  );
};

export default RoomTypeListing;
