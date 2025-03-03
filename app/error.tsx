"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Erreur capturée :", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-100 text-center">
      <h1 className="text-6xl font-bold text-red-600">500</h1>
      <h2 className="text-2xl font-semibold text-gray-700 mt-2">
        Erreur interne du serveur
      </h2>
      <p className="text-gray-500 mt-2">
        Une erreur est survenue. Veuillez réessayer plus tard.
      </p>
      <button
        onClick={() => reset()} // Recharge la page
        className="mt-6 px-6 py-3 bg-blue-500 text-white rounded-lg shadow-md hover:bg-blue-600 transition"
      >
        Réessayer
      </button>
      <a href="/" className="mt-4 text-blue-500 underline">
        Retour à l'accueil
      </a>
    </div>
  );
}
