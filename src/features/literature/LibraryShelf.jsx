import React, { useMemo, useState } from 'react';
import { Search, BookOpen, ArrowRight, Lock } from 'lucide-react';
import { LIBRARY_BOOKS, getBook, FIRST_BOOK_ID } from '../../data/library';
import { READING_FILTERS, shelf } from '../../services/readingProgress';
import { BookCover } from './BookCover';

function ProgressLine({ status, percent }) {
  if (status === 'finished') return <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Lido</span>;
  if (status === 'unread') return <span className="text-[11px] text-slate-500 dark:text-slate-400">Não iniciado</span>;
  return (
    <span className="flex items-center gap-2 w-full">
      <span className="flex-1 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <span className="block h-full bg-slate-800 dark:bg-slate-200 transition-all duration-700" style={{ width: `${percent}%` }} />
      </span>
      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{percent}%</span>
    </span>
  );
}

/** Estante da Leitura Guiada: capas com o progresso de cada livro, filtros, busca e "continuar lendo". */
export function LibraryShelf({ progressById, onOpenBook, onLockedClick }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');

  const items = useMemo(() => shelf(LIBRARY_BOOKS, progressById, { filter, query, sort }), [progressById, filter, query, sort]);
  const continueItem = useMemo(
    () => shelf(LIBRARY_BOOKS, progressById, { filter: 'reading' }).find((i) => !i.locked && i.record?.lastReadAt && !i.record.lastReadAt.startsWith('1970')),
    [progressById]
  );

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <span className="text-[11px] font-bold uppercase tracking-widest text-red-700 dark:text-red-400 flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5" /> Leitura Guiada
        </span>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white">Biblioteca</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Clássicos em francês com tradução frase a frase e áudio. Escolha um livro: o app guarda onde você parou.
        </p>
      </header>

      {continueItem && (
        <button
          type="button"
          onClick={() => onOpenBook(continueItem.book.id)}
          className="card-interactive card-press w-full sm:w-auto flex items-center gap-4 p-3 pr-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-left cursor-pointer hover:border-red-700/40 dark:hover:border-red-700/40"
        >
          <BookCover book={continueItem.book} className="w-12 shrink-0" compact />
          <span className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-red-700 dark:text-red-400">Continuar lendo</span>
            <span className="block font-display font-bold text-lg text-slate-900 dark:text-white truncate">{continueItem.book.title}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">{continueItem.percent}% lido</span>
          </span>
          <ArrowRight className="w-4 h-4 ml-auto text-slate-400" />
        </button>
      )}

      <label className="relative block">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar na biblioteca"
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-400 dark:focus:border-slate-600"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        {READING_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
              filter === f.id
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                : 'bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
            }`}
          >
            {f.label}
          </button>
        ))}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Ordenar"
          className="ml-auto px-3 py-1.5 rounded-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300"
        >
          <option value="recent">Recentes</option>
          <option value="title">Título</option>
        </select>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">{items.length} {items.length === 1 ? 'livro' : 'livros'}</p>

      {items.some((i) => i.locked) && (
        <p className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Lock className="w-4 h-4 shrink-0 text-amber-600" />
          Leia <strong className="font-display">{getBook(FIRST_BOOK_ID).title}</strong> até o fim para liberar os outros livros.
        </p>
      )}

      {items.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Nenhum livro com esses filtros.</p>
      ) : (
        <ul className="stagger-children grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-5 gap-y-7">
          {items.map(({ book, status, percent, locked }) => (
            <li key={book.id} className="space-y-2">
              <button
                type="button"
                onClick={() => (locked ? onLockedClick?.(book) : onOpenBook(book.id))}
                className={`card-interactive card-press relative block w-full rounded-r-xl cursor-pointer ${locked ? 'cursor-not-allowed' : ''}`}
                aria-label={locked ? `${book.title} (bloqueado)` : `Abrir ${book.title}`}
                title={locked ? `Termine ${getBook(FIRST_BOOK_ID).title} para liberar` : undefined}
              >
                <BookCover book={book} badge={!locked && status === 'unread' ? 'NOVO' : null} className={locked ? 'grayscale-[60%] opacity-70' : ''} />
                {locked && (
                  <span className="absolute top-2 right-2">
                    <span className="flex p-2 rounded-full bg-black/65 text-white shadow-lg">
                      <Lock className="w-4 h-4" />
                    </span>
                  </span>
                )}
              </button>
              <div className="space-y-1">
                {locked ? (
                  <span className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <Lock className="w-3 h-3" /> Bloqueado
                  </span>
                ) : (
                  <ProgressLine status={status} percent={percent} />
                )}
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {book.level} · {book.chapters.length} {book.chapters.length === 1 ? 'capítulo' : 'capítulos'}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default LibraryShelf;
