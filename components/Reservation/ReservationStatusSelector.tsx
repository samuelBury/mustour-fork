"use client";

import { useRouter } from "next/navigation";
import { FileText, FileCheck, Search } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import { ReservationStatus } from "@/types/reservation";
import Image from "../Image/Image";
import Link from "next/link";

type StatusType = "REQUEST" | "QUOTE";

interface ReservationStatusSelectorProps {
  selectedStatus: StatusType;
  onStatusChange: (status: StatusType) => void;
  tripName?: string;
  children?: React.ReactNode;
}

const ReservationStatusSelector = ({
  selectedStatus,
  onStatusChange,
  tripName,
  children,
}: ReservationStatusSelectorProps) => {
  const statusConfig = {
    REQUEST: {
      icon: FileText,
      label: ReservationStatus.REQUEST.label,
      color: ReservationStatus.REQUEST.color,
    },
    QUOTE: {
      icon: FileCheck,
      label: ReservationStatus.QUOTE.label,
      color: ReservationStatus.QUOTE.color,
    },
  };

  return (
    <BlockTitle
      title={tripName || "Statut de la réservation"}
      icon={<FileText className="w-5 h-5" />}
      color="#1B4965"
      defaultFolded={false}
      classNames={{
        title: "w-[25%]",
        rightElementOutside: "w-[75%] justify-end",
      }}
      rightElementOutside={
        <div className="flex items-stretch justify-end gap-3">
          {(Object.keys(statusConfig) as StatusType[]).map((status) => {
            const config = statusConfig[status];
            const isSelected = selectedStatus === status;

            return (
              <div key={status} className="flex items-stretch gap-2">
                <Button
                  variant={isSelected ? "primary" : "outline"}
                  onClick={() => onStatusChange(status)}
                  className="flex items-center gap-2"
                >
                  <config.icon className="w-4 h-4" />
                  {config.label}
                </Button>
                <Link
                  href={`/dashboard/reservation/list?status=${status}`}
                  target="_blank"
                  title={`Voir la liste des ${config.label.toLowerCase()}`}
                  className="flex items-center"
                >
                  <Image
                    src="/svgs/icons/search.svg"
                    alt={config.label}
                    width={20}
                    height={20}
                  />
                </Link>
              </div>
            );
          })}
        </div>
      }
    >
      {children}
    </BlockTitle>
  );
};

export default ReservationStatusSelector;
