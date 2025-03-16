// Ajouter cette fonction à votre composant BuildingForm ou créer un hook personnalisé

import { useCallback, useRef } from "react";
import { useFormContext } from "react-hook-form";
import { Building } from "@/types/building";

export function useRoomNumberDuplicateChecker() {
  const { setError, clearErrors, getValues } = useFormContext<Building>();
  // Utiliser une référence pour suivre si nous avons déjà vérifié certaines valeurs
  const lastCheckedValuesRef = useRef<string>("");

  // Memoïser la fonction pour qu'elle reste stable entre les rendus
  const checkDuplicateRoomNumbers = useCallback(() => {
    const floors = getValues("floors");
    if (!floors) return;

    // Convertir les données actuelles en chaîne pour comparaison
    const currentValuesString = JSON.stringify(floors);

    // Si rien n'a changé, ne pas vérifier à nouveau
    if (currentValuesString === lastCheckedValuesRef.current) {
      return;
    }

    // Mettre à jour notre référence
    lastCheckedValuesRef.current = currentValuesString;

    const allRooms = new Map<
      number,
      {
        floorIndex: number;
        corridorIndex: number;
        sideIndex: number;
        side: string;
      }
    >();

    // Effacer TOUTES les erreurs en une seule fois, plutôt que dans une boucle
    clearErrors();

    // Collecter tous les numéros de chambres
    floors.forEach((floor, floorIndex) => {
      floor.corridors?.forEach((corridor, corridorIndex) => {
        corridor.corridorSides?.forEach((side, sideIndex) => {
          const from = side.fromRoom || 0;
          const to = side.toRoom || 0;

          // Vérifier que les valeurs sont positives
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

          // Vérifier que from est inférieur ou égal à to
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

          // 1. Vérifier la cohérence du type avec les numéros de chambres
          if (side.type === "even") {
            // Type pair: vérifier que fromRoom est pair
            if (from % 2 !== 0) {
              setError(
                `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.fromRoom`,
                {
                  type: "typeConsistency",
                  message:
                    "Le numéro de départ doit être pair pour un type 'pair'",
                }
              );
            }

            // Vérifier que toRoom est pair
            if (to % 2 !== 0) {
              setError(
                `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.toRoom`,
                {
                  type: "typeConsistency",
                  message:
                    "Le numéro de fin doit être pair pour un type 'pair'",
                }
              );
            }
          } else if (side.type === "odd") {
            // Type impair: vérifier que fromRoom est impair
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

            // Vérifier que toRoom est impair
            if (to % 2 === 0) {
              setError(
                `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.toRoom`,
                {
                  type: "typeConsistency",
                  message:
                    "Le numéro de fin doit être impair pour un type 'impair'",
                }
              );
            }
          }

          // 2. Générer les numéros selon le type
          const roomNumbers: number[] = [];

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
          }

          // 3. Vérifier les doublons
          roomNumbers.forEach((num) => {
            if (allRooms.has(num)) {
              // Doublon trouvé
              const existing = allRooms.get(num)!;

              // Définir l'erreur sur le champ actuel
              setError(
                `floors.${floorIndex}.corridors.${corridorIndex}.corridorSides.${sideIndex}.fromRoom`,
                {
                  type: "duplicate",
                  message: `La chambre ${num} est déjà utilisée à l'étage ${
                    existing.floorIndex + 1
                  }, couloir ${existing.corridorIndex + 1}, côté ${
                    existing.side === "left" ? "gauche" : "droit"
                  }`,
                }
              );
            } else {
              // Ajouter ce numéro à notre Map
              allRooms.set(num, {
                floorIndex,
                corridorIndex,
                sideIndex,
                side: side.side || (sideIndex === 0 ? "left" : "right"),
              });
            }
          });
        });
      });
    });
  }, [getValues, setError, clearErrors]);

  return { checkDuplicateRoomNumbers };
}
