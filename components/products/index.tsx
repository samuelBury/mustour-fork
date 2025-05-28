"use client";

import { getLocalStorage } from "@/utils/localStorage";

const Products = () => {
  const { demande, client } = getLocalStorage("demande") || {};

  return (
    <div>
      <h1>Produits</h1>
      <p>Demande: {demande}</p>
      <p>
        Client: {client.lastName?.toUpperCase()}{" "}
        {client.firstName?.toUpperCase()}
      </p>
    </div>
  );
};

export default Products;
