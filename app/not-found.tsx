export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-100 text-center">
      <h1 className="text-6xl font-bold text-red-600">404</h1>
      <h2 className="text-2xl font-semibold text-gray-700 mt-2">
        Page introuvable
      </h2>
      <p className="text-gray-500 mt-2">
        La page que vous cherchez n'existe pas ou a été déplacée.
      </p>
      <a
        href="/"
        className="mt-6 px-6 py-3 bg-blue-500 text-white rounded-lg shadow-md hover:bg-blue-600 transition"
      >
        Retour à l'accueil
      </a>
    </div>
  );
}
