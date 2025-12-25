import { calculateRoomPriceForPassengers } from "../roomPriceCalculator";
import { RoomPrice } from "@/services/reservation/hotelSearch.service";
import { PassengerInfo } from "@/types/reservation/passengerSelection";

const mockPrices: RoomPrice[] = [
  { ageTypeId: "adult", ageTypeName: "Adulte", minAge: 18, maxAge: 150, ageUnit: "YEARS", position: 1, pricePerNight: 100, outsideParentRoom: false },
  { ageTypeId: "adult", ageTypeName: "Adulte", minAge: 18, maxAge: 150, ageUnit: "YEARS", position: 2, pricePerNight: 100, outsideParentRoom: false },
  { ageTypeId: "child", ageTypeName: "Enfant", minAge: 3, maxAge: 12, ageUnit: "YEARS", position: 1, pricePerNight: 50, outsideParentRoom: false },
  { ageTypeId: "child", ageTypeName: "Enfant", minAge: 3, maxAge: 12, ageUnit: "YEARS", position: 1, pricePerNight: 80, outsideParentRoom: true },
];

const createPassenger = (
  type: "adult" | "child" | "baby",
  index: number,
  age?: number
): PassengerInfo => ({
  type,
  index,
  label: `${type} ${index + 1}`,
  age,
});

describe("calculateRoomPriceForPassengers", () => {
  it("retourne total 0 pour passagers vides", () => {
    const result = calculateRoomPriceForPassengers(mockPrices, []);

    expect(result.totalPerNight).toBe(0);
    expect(result.hasAllPrices).toBe(true);
    expect(result.passengers).toHaveLength(0);
  });

  it("calcule le prix pour 2 adultes (pricing normal)", () => {
    const passengers = [
      createPassenger("adult", 0),
      createPassenger("adult", 1),
    ];

    const result = calculateRoomPriceForPassengers(mockPrices, passengers);

    expect(result.totalPerNight).toBe(200);
    expect(result.hasAllPrices).toBe(true);
    expect(result.passengers[0].isOutsideParentRoom).toBe(false);
    expect(result.passengers[1].isOutsideParentRoom).toBe(false);
  });

  it("utilise outsideParentRoom pour enfant avec 1 seul adulte", () => {
    const passengers = [
      createPassenger("adult", 0),
      createPassenger("child", 0, 8),
    ];

    const result = calculateRoomPriceForPassengers(mockPrices, passengers);

    expect(result.totalPerNight).toBe(180); // 100 adulte + 80 enfant outsideParentRoom
    expect(result.hasAllPrices).toBe(true);
    expect(result.passengers[0].isOutsideParentRoom).toBe(false);
    expect(result.passengers[1].isOutsideParentRoom).toBe(true);
  });

  it("gere 1 adulte + 2 enfants (1er outsideParentRoom, 2eme normal)", () => {
    const passengers = [
      createPassenger("adult", 0),
      createPassenger("child", 0, 8),
      createPassenger("child", 1, 6),
    ];

    const result = calculateRoomPriceForPassengers(mockPrices, passengers);

    expect(result.totalPerNight).toBe(230); // 100 + 80 + 50
    expect(result.hasAllPrices).toBe(true);
    expect(result.passengers[1].isOutsideParentRoom).toBe(true);
    expect(result.passengers[2].isOutsideParentRoom).toBe(false);
  });

  it("retourne hasAllPrices false si prix non trouve", () => {
    const passengers = [createPassenger("adult", 0)];
    const emptyPrices: RoomPrice[] = [];

    const result = calculateRoomPriceForPassengers(emptyPrices, passengers);

    expect(result.hasAllPrices).toBe(false);
    expect(result.passengers[0].pricePerNight).toBe(0);
  });
});
