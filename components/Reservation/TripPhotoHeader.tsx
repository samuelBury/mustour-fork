"use client";

import Image from "next/image";

interface TripPhotoHeaderProps {
  photo?: string | null;
  tripName: string;
}

export default function TripPhotoHeader({
  photo,
  tripName,
}: TripPhotoHeaderProps) {
  return (
    <div className="relative w-full h-96 rounded-lg overflow-hidden mb-6">
      {photo ? (
        <Image
          src={photo}
          alt={tripName}
          fill
          className="object-cover"
          priority
        />
      ) : (
        <Image
          src="/images/voyage.jpg"
          alt={tripName}
          fill
          className="object-cover"
          priority
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex items-center justify-center p-6">
        <h1 className="text-white text-3xl font-bold text-center">
          {tripName.toUpperCase()}
        </h1>
      </div>
    </div>
  );
}
