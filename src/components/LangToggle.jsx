import React from 'react';

// Quiet single-button language toggle: only shows the target language to switch to (never both).
export default function LangToggle({ lang, onChange }) {
  const next = lang === 'fr' ? 'en' : 'fr';
  return (
    <button
      type="button"
      className="ghost-btn lang-quiet-btn"
      onClick={() => onChange(next)}
      title={next === 'fr' ? 'Passer en français' : 'Switch to English'}
    >
      {next.toUpperCase()}
    </button>
  );
}
