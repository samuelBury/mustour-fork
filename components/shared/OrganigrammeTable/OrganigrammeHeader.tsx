import { OrganigrammeHeaderProps } from "./types";

export const OrganigrammeHeader = ({
  showBaggage = true,
  showPeriode = true,
  showActions = true,
}: OrganigrammeHeaderProps) => (
  <thead className="bg-primary text-white">
    <tr>
      <th className="p-2 border w-24">Type</th>
      <th className="p-2 border">Catégories</th>
      <th className="p-2 border w-32">Date</th>
      <th className="p-2 border">Départ</th>
      <th className="p-2 border">Aéroport</th>
      <th className="p-2 border">Arrivée</th>
      <th className="p-2 border">Aéroport</th>
      <th className="p-2 border w-32">Date</th>
      {showBaggage && <th className="p-2 border">Bagages</th>}
      {showPeriode && <th className="p-2 border">Periode</th>}
      <th className="p-2 border">Total</th>
      <th className="p-2 border">Réservé</th>
      <th className="p-2 border">Restant</th>
      <th className="p-2 border">Options</th>
      {showActions && <th className="p-2 border">Actions</th>}
    </tr>
  </thead>
);
