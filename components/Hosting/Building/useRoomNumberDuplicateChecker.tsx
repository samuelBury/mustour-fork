import { useCallback, useRef } from "react";
import { useFormContext } from "react-hook-form";
import { Building } from "@/types/building";

type RoomInfo = {
  floorIndex: number;
  corridorIndex: number;
  sideIndex: number;
  side: string;
};

export function useRoomNumberDuplicateChecker() {
  const { setError, clearErrors, getValues } = useFormContext<Building>();
  const lastCheckedValuesRef = useRef<string>("");

  /**
   * Valide un côté de couloir et vérifie les doublons.
   */
  const validateRoomSide = (
    floorIndex: number,
    corridorIndex: number,
    sideIndex: number,
    side: any, // adapter le type selon votre schéma
    allRooms: Map<number, RoomInfo>
  ) => {
    const from = side.fromRoom ?? 0;
    const to = side.toRoom ?? 0;

    // Vérifier que les numéros sont positifs
    if (from <= 0) {
      setError(
        `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.fromRoom`,
        {
          type: "minimum",
          message: "Le numéro doit être supérieur à 0",
        }
      );
      return;
    }
    if (to <= 0) {
      setError(
        `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.toRoom`,
        {
          type: "minimum",
          message: "Le numéro doit être supérieur à 0",
        }
      );
      return;
    }
    if (from > to) {
      setError(
        `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.fromRoom`,
        {
          type: "range",
          message:
            "Le numéro de départ doit être inférieur ou égal au numéro de fin",
        }
      );
      return;
    }

    // Vérifier la cohérence du type (pair/impair)
    if (side.type === "even") {
      if (from % 2 !== 0) {
        setError(
          `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.fromRoom`,
          {
            type: "typeConsistency",
            message: "Le numéro de départ doit être pair pour un type 'pair'",
          }
        );
      }
      if (to % 2 !== 0) {
        setError(
          `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.toRoom`,
          {
            type: "typeConsistency",
            message: "Le numéro de fin doit être pair pour un type 'pair'",
          }
        );
      }
    } else if (side.type === "odd") {
      if (from % 2 === 0) {
        setError(
          `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.fromRoom`,
          {
            type: "typeConsistency",
            message:
              "Le numéro de départ doit être impair pour un type 'impair'",
          }
        );
      }
      if (to % 2 === 0) {
        setError(
          `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.toRoom`,
          {
            type: "typeConsistency",
            message: "Le numéro de fin doit être impair pour un type 'impair'",
          }
        );
      }
    }

    // Générer la liste des numéros de chambres selon le type
    let roomNumbers: number[] = [];
    switch (side.type) {
      case "following":
        for (let i = from; i <= to; i++) {
          roomNumbers.push(i);
        }
        break;
      case "even":
        for (let i = from; i <= to; i++) {
          if (i % 2 === 0) roomNumbers.push(i);
        }
        break;
      case "odd":
        for (let i = from; i <= to; i++) {
          if (i % 2 !== 0) roomNumbers.push(i);
        }
        break;
      default:
        break;
    }

    // Vérifier les doublons
    roomNumbers.forEach((roomNumber) => {
      if (allRooms.has(roomNumber)) {
        const existing = allRooms.get(roomNumber)!;
        setError(
          `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.fromRoom`,
          {
            type: "duplicate",
            message: `La chambre ${roomNumber} est déjà utilisée à l'étage ${
              existing.floorIndex + 1
            }, couloir ${existing.corridorIndex + 1}, côté ${
              existing.side === "left" ? "gauche" : "droit"
            }`,
          }
        );
      } else {
        allRooms.set(roomNumber, {
          floorIndex,
          corridorIndex,
          sideIndex,
          side: side.side ?? (sideIndex === 0 ? "left" : "right"),
        });
      }
    });
  };

  const checkDuplicateRoomNumbers = useCallback(() => {
    const floors = getValues("floors");
    if (!floors) return;

    // Vérifier si les valeurs ont changé depuis le dernier contrôle
    const currentValuesString = JSON.stringify(floors);
    if (currentValuesString === lastCheckedValuesRef.current) {
      return;
    }
    lastCheckedValuesRef.current = currentValuesString;

    // Réinitialiser toutes les erreurs avant la validation
    clearErrors();
    const allRooms = new Map<number, RoomInfo>();

    floors.forEach((floor, floorIndex) => {
      floor.corridors?.forEach((corridor, corridorIndex) => {
        corridor.corridorSides?.forEach((side, sideIndex) => {
          validateRoomSide(
            floorIndex,
            corridorIndex,
            sideIndex,
            side,
            allRooms
          );
        });
      });
    });
  }, [getValues, setError, clearErrors]);

  return { checkDuplicateRoomNumbers };
}
