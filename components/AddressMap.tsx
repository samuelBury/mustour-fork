"use client";

import { useEffect, useRef, useState, useCallback } from "react";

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
  const [isGoogleReady, setIsGoogleReady] = useState(false);

  // Vérifier si Google Maps est prêt
  useEffect(() => {
    const checkGoogleMaps = () => {
      if (
        window.google &&
        window.google.maps &&
        window.google.maps.Map &&
        window.google.maps.marker?.AdvancedMarkerElement
      ) {
        setIsGoogleReady(true);
        return true;
      }
      return false;
    };

    if (checkGoogleMaps()) return;

    // Attendre que Google Maps soit chargé
    const interval = setInterval(() => {
      if (checkGoogleMaps()) {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, []);

  const initMap = useCallback(() => {
    if (!mapRef.current || !isGoogleReady) return;

    // Cleanup avant de recréer
    if (markerRef.current) {
      markerRef.current.map = null;
      markerRef.current = null;
    }
    if (mapInstanceRef.current) {
      google.maps.event.clearInstanceListeners(mapInstanceRef.current);
      mapInstanceRef.current = null;
    }

    try {
      mapInstanceRef.current = new google.maps.Map(mapRef.current, {
        center: { lat, lng },
        zoom,
        mapId: "ba6eacd5bf796c7f",
        mapTypeControl: false,
      });

      markerRef.current = new google.maps.marker.AdvancedMarkerElement({
        map: mapInstanceRef.current,
        position: { lat, lng },
      });
    } catch (error) {
      console.error("Erreur lors de l'initialisation de la map:", error);
    }
  }, [lat, lng, zoom, isGoogleReady]);

  useEffect(() => {
    if (!isGoogleReady) return;

    initMap();

    return () => {
      if (markerRef.current) {
        markerRef.current.map = null;
        markerRef.current = null;
      }
      if (mapInstanceRef.current) {
        google.maps.event.clearInstanceListeners(mapInstanceRef.current);
        mapInstanceRef.current = null;
      }
    };
  }, [isGoogleReady, initMap]);

  if (!isGoogleReady) {
    return (
      <div
        className={`w-full h-[300px] rounded-lg bg-gray-100 flex items-center justify-center ${className}`}
      >
        <span className="text-gray-500">Chargement de la carte...</span>
      </div>
    );
  }

  return (
    <div ref={mapRef} className={`w-full h-[300px] rounded-lg ${className}`} />
  );
}
