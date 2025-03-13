import { isEmpty } from "@/utils/checker";
import { Trash } from "lucide-react";
import Image from "next/image";
import InputFilePhoto from "./InputFilePhoto";
import { twMerge } from "tailwind-merge";
import { TO_DELETE } from "../Hosting/RoomDetails/RoomDetailsService";

const Photo = ({
  photo,
  handleDeletePhoto,
  setPhoto,
  classNames,
  label,
  maxSize,
  onSizeError,
}: {
  photo: File | string | null;
  handleDeletePhoto: () => void;
  setPhoto: (photo: File | string | null) => void;
  classNames?: {
    container?: string;
    label?: string;
    div?: string;
    button?: string;
    image?: string;
  };
  label?: string;
  maxSize?: number;
  onSizeError?: (fileSize: number, maxSize: number) => void;
}) => {
  const photoUrl =
    photo instanceof File
      ? URL.createObjectURL(photo)
      : isEmpty(photo) || photo === TO_DELETE
      ? "/images/addImg.png"
      : photo;

  const handleDelete = () => {
    handleDeletePhoto();
  };

  return (
    <div
      className={twMerge("flex flex-col w-fit gap-4", classNames?.container)}
    >
      <div className="relative">
        <Image
          src={photoUrl}
          alt="Client"
          width={400}
          height={100}
          className={twMerge("object-cover h-full", classNames?.image)}
        />
        {!isEmpty(photo) && photo !== TO_DELETE && (
          <button
            type="button"
            onClick={handleDelete}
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
      <div className="flex justify-center">
        <InputFilePhoto
          label={label}
          classNames={{ label: "w-full text-white" }}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              setPhoto(e.target.files[0]);
            }
          }}
          maxSize={maxSize}
          onSizeError={onSizeError}
        />
      </div>
    </div>
  );
};

export default Photo;
