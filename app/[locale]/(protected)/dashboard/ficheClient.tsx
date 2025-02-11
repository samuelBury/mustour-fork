// pages/fiche-client.js
import React from "react";

export default function FicheClient() {
  const PhotoIdentite = () => {
    return (
      <div className="w-full flex flex-col md:flex-row border-b border-gray-300 pb-4 mb-4">
        {/* Photo + "Fiche Client Individuel" */}
        <div className="md:w-1/6 flex flex-col items-center md:items-start">
          <div className="flex items-center mb-2">
            <img
              src="/images/femme.jpg"
              alt="Photo du client"
              className="w-20 h-20 rounded-full object-cover mr-2"
            />
          </div>
          <h1 className="text-sm font-bold">FICHE CLIENT INDIVIDUEL</h1>
          <p className="text-xs">Ref.client : IND 215 656 588 01</p>
        </div>

        {/* Bloc "Création" + civilité, nom, etc. */}
        <div className="md:w-5/6 flex flex-col md:flex-row md:justify-between ml-0 md:ml-4 mt-4 md:mt-0">
          <div className="flex flex-wrap w-full md:w-2/3">
            <div className="w-full md:w-1/2 pr-2 mb-2">
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Civilité :
              </label>
              <select className="w-full border border-gray-300 rounded p-1 text-sm">
                <option>Madame</option>
                <option>Monsieur</option>
              </select>
            </div>
            <div className="w-full md:w-1/2 pr-2 mb-2">
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Nom :
              </label>
              <input
                type="text"
                className="w-full border border-gray-300 rounded p-1 text-sm"
                placeholder="Nom"
              />
            </div>
            <div className="w-full md:w-1/2 pr-2 mb-2">
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Né le :
              </label>
              <input
                type="date"
                className="w-full border border-gray-300 rounded p-1 text-sm"
                defaultValue="2020-01-21"
              />
            </div>
            <div className="w-full md:w-1/2 pr-2 mb-2">
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Nationalité :
              </label>
              <div className="flex items-center">
                <select className="w-3/4 border border-gray-300 rounded p-1 text-sm">
                  <option>France</option>
                  <option>Belgique</option>
                  <option>Suisse</option>
                </select>
                <img
                  src="/images/flag-fr.png"
                  alt="Drapeau France"
                  className="w-6 h-4 ml-2"
                />
              </div>
            </div>
            <div className="w-full md:w-1/2 pr-2 mb-2">
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Prénom :
              </label>
              <input
                type="text"
                className="w-full border border-gray-300 rounded p-1 text-sm"
                placeholder="Prénom"
              />
            </div>
            <div className="w-full md:w-1/2 pr-2 mb-2">
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Né à :
              </label>
              <input
                type="text"
                className="w-full border border-gray-300 rounded p-1 text-sm"
                placeholder="Paris (12 eme)"
              />
            </div>
            <div className="w-full md:w-1/2 pr-2 mb-2">
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Age :
              </label>
              <input
                type="text"
                className="w-full border border-gray-300 rounded p-1 text-sm"
                placeholder="..."
              />
            </div>
            <div className="w-full md:w-1/2 pr-2 mb-2">
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Profession :
              </label>
              <input
                type="text"
                className="w-full border border-gray-300 rounded p-1 text-sm"
                placeholder="Profession"
              />
            </div>
            <div className="w-full mt-2">
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Note :
              </label>
              <div className="flex items-center">
                {/* Exemple d'étoiles */}
                <span className="text-yellow-400 mr-1">★</span>
                <span className="text-yellow-400 mr-1">★</span>
                <span className="text-yellow-400 mr-1">★</span>
                <span className="text-yellow-400 mr-1">★</span>
                <span className="text-gray-400">★</span>
              </div>
            </div>
          </div>

          {/* Bloc "Informations" + date de création + société */}
          <div className="w-full md:w-1/3">
            <div className="mb-2">
              <p className="text-sm font-medium text-gray-700">
                Création le :{" "}
                <span className="font-normal">25 / 05 / 2020</span>
              </p>
            </div>
            <label className="block text-gray-600 text-sm font-medium mb-1">
              Informations :
            </label>
            <textarea
              rows={6}
              className="w-full border border-gray-300 rounded p-1 text-sm"
            ></textarea>
            <div className="mt-2">
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Société :
              </label>
              <div className="flex items-center space-x-2">
                <select className="w-2/3 border border-gray-300 rounded p-1 text-sm">
                  <option>MUST TRAVEL</option>
                  <option>Autre</option>
                </select>
                <button className="bg-blue-500 text-white px-2 py-1 rounded text-sm">
                  Création Fiche Société
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const Coordonnees = () => {
    return (
      <div className="border-b border-gray-300 pb-4 mb-4">
        <h2 className="text-lg font-bold mb-2">Coordonnées :</h2>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-2 mb-2">
          <div className="md:col-span-3">
            <label className="block text-gray-600 text-sm font-medium mb-1">
              Adresse :
            </label>
            <input
              type="text"
              className="border border-gray-300 rounded p-1 w-full text-sm"
            />
          </div>
          <div>
            <label className="block text-gray-600 text-sm font-medium mb-1">
              Code Postal :
            </label>
            <input
              type="text"
              defaultValue="93160"
              className="border border-gray-300 rounded p-1 w-full text-sm"
            />
          </div>
          <div>
            <label className="block text-gray-600 text-sm font-medium mb-1">
              Ville :
            </label>
            <select className="border border-gray-300 rounded p-1 w-full text-sm">
              <option>Paris Noisy-le-Sec</option>
            </select>
          </div>
          <div>
            <label className="block text-gray-600 text-sm font-medium mb-1">
              Pays :
            </label>
            <div className="flex items-center">
              <select className="border border-gray-300 rounded p-1 text-sm w-3/4">
                <option>FRANCE</option>
              </select>
              <img
                src="/images/flag-fr.png"
                alt="FR"
                className="w-6 h-4 ml-1"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
          <div>
            <label className="block text-gray-600 text-sm font-medium mb-1">
              Téléphone :
            </label>
            <input
              type="text"
              className="border border-gray-300 rounded p-1 w-full text-sm"
            />
          </div>
          <div>
            <label className="block text-gray-600 text-sm font-medium mb-1">
              Domicile :
            </label>
            <input
              type="text"
              className="border border-gray-300 rounded p-1 w-full text-sm"
            />
          </div>
          <div>
            <label className="block text-gray-600 text-sm font-medium mb-1">
              Bureau :
            </label>
            <input
              type="text"
              className="border border-gray-300 rounded p-1 w-full text-sm"
            />
          </div>
          <div>
            <label className="block text-gray-600 text-sm font-medium mb-1">
              Mail :
            </label>
            <input
              type="email"
              className="border border-gray-300 rounded p-1 w-full text-sm"
            />
          </div>
        </div>

        {/* Coordonnées Secondaires */}
        <div className="mt-2">
          <button className="text-sm bg-gray-200 px-2 py-1 rounded-md">
            Coordonnées Secondaires ▼
          </button>
          <div className="mt-2 p-2 border border-gray-200 rounded">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-2 mb-2">
              <div className="md:col-span-3">
                <label className="block text-gray-600 text-sm font-medium mb-1">
                  Adresse 2 :
                </label>
                <input
                  type="text"
                  className="border border-gray-300 rounded p-1 w-full text-sm"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">
                  Code Postal 2 :
                </label>
                <input
                  type="text"
                  defaultValue="93160"
                  className="border border-gray-300 rounded p-1 w-full text-sm"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">
                  Ville 2 :
                </label>
                <select className="border border-gray-300 rounded p-1 w-full text-sm">
                  <option>Paris Noisy-le-Sec</option>
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">
                  Pays 2 :
                </label>
                <div className="flex items-center">
                  <select className="border border-gray-300 rounded p-1 text-sm w-3/4">
                    <option>FRANCE</option>
                  </select>
                  <img
                    src="/images/flag-fr.png"
                    alt="FR"
                    className="w-6 h-4 ml-1"
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">
                  Téléphone 2 :
                </label>
                <input
                  type="text"
                  className="border border-gray-300 rounded p-1 w-full text-sm"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">
                  Fax :
                </label>
                <input
                  type="text"
                  className="border border-gray-300 rounded p-1 w-full text-sm"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">
                  Bureau 2 :
                </label>
                <input
                  type="text"
                  className="border border-gray-300 rounded p-1 w-full text-sm"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-sm font-medium mb-1">
                  Mail 2 :
                </label>
                <input
                  type="email"
                  className="border border-gray-300 rounded p-1 w-full text-sm"
                />
              </div>
            </div>
            <div className="flex space-x-2 mt-2">
              <button className="bg-green-500 text-white px-3 py-1 rounded text-sm">
                Ajouter
              </button>
              <button className="bg-red-500 text-white px-3 py-1 rounded text-sm">
                Supprimer
              </button>
              <button className="bg-blue-500 text-white px-3 py-1 rounded text-sm">
                Annuler
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const SuiviCommercial = () => {
    return (
      <div className="border-b border-gray-300 pb-4 mb-4">
        <h2 className="text-lg font-bold mb-2">Suivi Commercial :</h2>
        <div className="flex items-center space-x-4 mb-4">
          <label className="block text-gray-600 text-sm font-medium">
            Demande :
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              defaultValue="Envoyer brochure ÉTÉ 2020"
              className="border border-gray-300 rounded p-1 text-sm w-64"
            />
            <button className="bg-red-500 text-white rounded px-3 py-1 text-sm">
              PDF
            </button>
            <button className="bg-blue-500 text-white rounded px-3 py-1 text-sm">
              E-mail
            </button>
            <button className="bg-green-500 text-white rounded px-3 py-1 text-sm">
              WhatsApp
            </button>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <label className="block text-gray-600 text-sm font-medium">
            Action Commercial :
          </label>
          <input
            type="text"
            defaultValue="Rappeler le 01/06/2020"
            className="border border-gray-300 rounded p-1 text-sm w-64"
          />
          <button className="bg-green-600 text-white px-2 py-1 rounded text-sm">
            +
          </button>
        </div>
      </div>
    );
  };

  const ClientsAdjoints = () => {
    // Exemple de tuiles en bas (cartes) :
    const clients = [
      {
        name: "Weston Matensen",
        role: "Product Team Analyst",
        phone: "06.55.12.33.44",
      },
      { name: "Merissa Rugh", role: "Assistante", phone: "06.55.12.33.45" },
      { name: "Héloïse Sebold", role: "...", phone: "..." },
      { name: "Gildù Boaxfloof", role: "...", phone: "..." },
    ];

    return (
      <div className="border-b border-gray-300 pb-4 mb-4">
        <h2 className="text-lg font-bold mb-2">Clients Adjoints :</h2>
        <div className="flex flex-wrap gap-4">
          {clients.map((c, i) => (
            <div
              key={i}
              className="border border-gray-300 rounded p-3 w-60 text-sm"
            >
              <div className="rounded-full bg-gray-200 w-10 h-10 mb-2"></div>
              <p className="font-medium">{c.name}</p>
              <p className="text-xs text-gray-600">{c.role}</p>
              <p className="text-xs text-gray-600">{c.phone}</p>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const BoutonEnregistrer = () => {
    return (
      <div className="flex justify-end mt-4">
        <button className="bg-blue-600 text-white px-4 py-2 rounded text-sm">
          Enregistrer
        </button>
        <button className="bg-gray-300 text-gray-700 px-4 py-2 rounded text-sm ml-2">
          Créer
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-4">
      <form>
        <PhotoIdentite />
        <Coordonnees />
        <SuiviCommercial />
        <ClientsAdjoints />
        <BoutonEnregistrer />
      </form>
    </div>
  );
}
