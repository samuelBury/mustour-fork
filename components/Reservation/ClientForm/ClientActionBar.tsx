"use client";

import { Send, Phone, Mail, MessageCircle, User, Calendar, StickyNote } from "lucide-react";

interface ClientActionBarProps {
  email?: string;
  phone?: string;
}

const ClientActionBar = ({ email, phone }: ClientActionBarProps) => {
  const cleanPhone = phone?.replace(/\s+/g, "").replace(/^0/, "33");

  return (
    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
      {/* Bouton Envoyer brochure */}
      <button
        type="button"
        className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
      >
        <Send size={16} />
        <span className="text-sm font-medium">Envoyer brochure</span>
        <span className="text-sm">ETE 2020</span>
      </button>

      {/* Icônes de communication */}
      <div className="flex items-center gap-2">
        <a
          href={phone ? `tel:${phone}` : undefined}
          className={`p-2 rounded-full bg-green-500 text-white hover:bg-green-600 transition-colors ${
            !phone ? "opacity-50 pointer-events-none" : ""
          }`}
          title="Appeler"
        >
          <Phone size={18} />
        </a>
        <a
          href={email ? `mailto:${email}` : undefined}
          className={`p-2 rounded-full bg-blue-500 text-white hover:bg-blue-600 transition-colors ${
            !email ? "opacity-50 pointer-events-none" : ""
          }`}
          title="Envoyer un email"
        >
          <Mail size={18} />
        </a>
        <a
          href={cleanPhone ? `https://wa.me/${cleanPhone}` : undefined}
          target="_blank"
          rel="noopener noreferrer"
          className={`p-2 rounded-full bg-green-500 text-white hover:bg-green-600 transition-colors ${
            !phone ? "opacity-50 pointer-events-none" : ""
          }`}
          title="WhatsApp"
        >
          <MessageCircle size={18} />
        </a>
      </div>

      {/* Séparateur vertical */}
      <div className="h-8 w-px bg-gray-300" />

      {/* Action Commercial */}
      <button
        type="button"
        className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
      >
        <User size={16} />
        <span className="text-sm font-medium">Action Commercial</span>
      </button>

      {/* Séparateur vertical */}
      <div className="h-8 w-px bg-gray-300" />

      {/* Rappeler le */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600">Rappeler le</span>
        <input
          type="date"
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <button
          type="button"
          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <Calendar size={18} />
        </button>
      </div>

      {/* Séparateur vertical */}
      <div className="h-8 w-px bg-gray-300" />

      {/* Notes rapides */}
      <div className="flex items-center gap-2 flex-1">
        <div className="p-1.5 bg-amber-100 rounded">
          <StickyNote size={18} className="text-amber-600" />
        </div>
        <input
          type="text"
          placeholder="Notes rapides..."
          className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>
    </div>
  );
};

export default ClientActionBar;
