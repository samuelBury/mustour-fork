import { isEmpty } from "@/utils/checker";
import { Trash } from "lucide-react";
import Image from "next/image";
import InputFilePhoto from "./InputFilePhoto";
import { twMerge } from "tailwind-merge";
const Photo = ({
  photo,
  handleDeletePhoto,
  setPhoto,
  classNames,
  label,
}: {
  photo: File | string | null;
  handleDeletePhoto: () => void;
  setPhoto: (photo: File | string | null) => void;
  classNames?: {
    container?: string;
    label?: string;
    div?: string;
    button?: string;
  };
  label?: string;
}) => {
  const photoUrl =
    photo instanceof File
      ? URL.createObjectURL(photo)
      : isEmpty(photo)
      ? "/images/addImg.png"
      : photo;

  return (
    <div className={twMerge("flex flex-col gap-4", classNames?.container)}>
      <div className="relative">
        <Image
          src={photoUrl}
          alt="Client"
          width={400}
          height={100}
          className="h-40 w-40 object-cover"
        />
        {!isEmpty(photo) && (
          <button
            type="button"
            onClick={handleDeletePhoto}
            className={twMerge(
              "absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 transition-colors",
              classNames?.button
            )}
            title="Supprimer la photo"
          >
            <Trash size={16} />
          </button>
        )}
      </div>
      <div className="max-w-[80%] flex justify-center">
        <InputFilePhoto
          label={label}
          classNames={{ label: "w-full", div: "w-[30%]" }}
          onChange={(e) => setPhoto(e.target.files?.[0])}
        />
      </div>
    </div>
  );
};

export default Photo;
