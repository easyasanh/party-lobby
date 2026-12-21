import React from 'react';
import { Globe } from 'lucide-react';

export default function LangToggle({ lang, onChange }) {
  return (
    <div className="lang-toggle" role="group" aria-label="Language">
      <Globe size={14} className="lang-globe" />
      <button
        type="button"
        className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
        onClick={() => onChange('en')}
      >
        EN
      </button>
      <button
        type="button"
        className={`lang-btn ${lang === 'fr' ? 'active' : ''}`}
        onClick={() => onChange('fr')}
      >
        FR
      </button>
    </div>
  );
}
