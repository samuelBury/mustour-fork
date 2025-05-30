export const calculateStraightLineDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const calculateDistanceAndTime = (
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  callback: (distance: string, hours: string, minutes: string) => void
) => {
  if (typeof google !== "undefined" && google.maps) {
    const service = new google.maps.DistanceMatrixService();

    service.getDistanceMatrix(
      {
        origins: [new google.maps.LatLng(originLat, originLng)],
        destinations: [new google.maps.LatLng(destLat, destLng)],
        travelMode: google.maps.TravelMode.DRIVING,
        unitSystem: google.maps.UnitSystem.METRIC,
        avoidHighways: false,
        avoidTolls: false,
      },
      (response, status) => {
        if (status === google.maps.DistanceMatrixStatus.OK && response) {
          const element = response.rows[0].elements[0];

          if (element.status === "OK") {
            const distanceText = element.distance?.text;
            const durationValue = element.duration?.value;

            const distanceKm =
              distanceText?.replace(" km", "").replace(",", ".") || "";

            if (durationValue) {
              const totalMinutes = Math.round(durationValue / 60);
              const hours = Math.floor(totalMinutes / 60);
              const minutes = totalMinutes % 60;

              callback(
                distanceKm,
                hours.toString().padStart(2, "0"),
                minutes.toString().padStart(2, "0")
              );
            }
          }
        } else {
          const distance = calculateStraightLineDistance(
            originLat,
            originLng,
            destLat,
            destLng
          );
          callback(distance.toFixed(1), "00", "00");
        }
      }
    );
  }
};
