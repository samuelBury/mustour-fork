"use client";

import { useEffect, useRef } from "react";

interface AddressMapProps {
  lat: number;
  lng: number;
  zoom?: number;
  className?: string;
}

export default function AddressMap({
  lat,
  lng,
  zoom = 15,
  className = "",
}: AddressMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(
    null
  );

  useEffect(() => {
    if (!mapRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = new google.maps.Map(mapRef.current, {
        center: { lat, lng },
        zoom,
        mapId: "ba6eacd5bf796c7f",
        mapTypeControl: false,
      });
    } else {
      mapInstanceRef.current.setCenter({ lat, lng });
    }

    if (markerRef.current) {
      markerRef.current.map = null;
    }

    markerRef.current = new google.maps.marker.AdvancedMarkerElement({
      map: mapInstanceRef.current,
      position: { lat, lng },
    });
  }, [lat, lng, zoom]);

  return (
    <div ref={mapRef} className={`w-full h-[300px] rounded-lg ${className}`} />
  );
}
