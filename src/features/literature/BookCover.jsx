import React from 'react';
import { Star, Snowflake, Feather, Flower2, BookOpen } from 'lucide-react';

const ORNAMENTS = { star: Star, snow: Snowflake, feather: Feather, flower: Flower2 };

/**
 * Capa desenhada em CSS (sem imagens de terceiros): degradê da cor do livro, lombada com sombra,
 * filete dourado, ornamento, título em serifa e autor.
 */
export function BookCover({ book, className = '', badge = null, compact = false }) {
  const { from, to, ink, ornament } = book.cover || {};
  const Ornament = ORNAMENTS[ornament] || BookOpen;
  return (
    <div
      className={`relative aspect-[2/3] rounded-r-xl rounded-l-[4px] overflow-hidden shadow-[0_10px_24px_-12px_rgba(0,0,0,0.55)] select-none ${className}`}
      style={{ background: `linear-gradient(155deg, ${from} 0%, ${to} 100%)`, color: ink }}
      aria-label={`${book.title}, ${book.author}`}
      role="img"
    >
      {/* lombada */}
      <span className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/35 via-black/10 to-transparent" />
      <span className="absolute inset-y-0 left-3 w-px bg-white/15" />
      {/* filete */}
      <span className="absolute inset-[9%] border rounded-sm opacity-40" style={{ borderColor: ink }} />
      {compact ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <Ornament className="w-1/2 h-auto opacity-80" strokeWidth={1.4} />
        </div>
      ) : (
        <div className="absolute inset-[13%] flex flex-col items-center justify-between text-center">
          <Ornament className="w-[22%] h-auto opacity-80" strokeWidth={1.4} />
          <p className="font-display font-bold leading-tight text-[clamp(0.8rem,2.4vw,1.15rem)] px-1">{book.title}</p>
          <p className="text-[clamp(0.55rem,1.5vw,0.7rem)] uppercase tracking-[0.18em] opacity-80">{book.author}</p>
        </div>
      )}
      {/* brilho */}
      <span className="absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/20 pointer-events-none" />
      {badge && (
        <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold tracking-wider">{badge}</span>
      )}
    </div>
  );
}

export default BookCover;
