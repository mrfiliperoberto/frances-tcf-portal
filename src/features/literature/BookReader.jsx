import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Headphones,
  Square,
  Plus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Languages,
  Sparkles,
  X
} from 'lucide-react';
import { playFrench, stopFrench } from '../../services/ttsService';
import { bookProgressPercent, resumePosition, saveBookmark, setChapterCompleted } from '../../services/readingProgress';
import { BookCover } from './BookCover';

/** Agrupa as frases do capítulo em parágrafos (`p: true` abre um novo). */
export function toParagraphs(sentences) {
  const paragraphs = [];
  sentences.forEach((s, index) => {
    if (s.p || paragraphs.length === 0) paragraphs.push([]);
    paragraphs[paragraphs.length - 1].push({ ...s, index });
  });
  return paragraphs;
}

/** Caracteres por página: menos no celular, menos ainda com a tradução aberta embaixo de cada parágrafo. */
export const PAGE_BUDGET = { desktop: 1100, mobile: 620 };

/**
 * Divide os parágrafos em páginas de até `budget` caracteres, sem cortar frases.
 * Um parágrafo longo continua na página seguinte (`cont: true`: sem recuo nem capitular).
 */
export function paginate(paragraphs, budget) {
  const pages = [];
  let page = null;
  let size = 0;
  const newPage = () => {
    page = { fragments: [] };
    pages.push(page);
    size = 0;
  };
  newPage();
  paragraphs.forEach((paragraph, pIndex) => {
    let fragment = null;
    paragraph.forEach((sentence, sIndex) => {
      const length = sentence.fr.length;
      if (size > 0 && size + length > budget) {
        newPage();
        fragment = null;
      }
      if (!fragment) {
        fragment = { key: `${pIndex}-${sIndex}`, pIndex, cont: sIndex > 0, sentences: [] };
        page.fragments.push(fragment);
      }
      fragment.sentences.push(sentence);
      size += length;
    });
  });
  return pages.filter((p) => p.fragments.length > 0);
}

function useIsSmallScreen() {
  const read = () => typeof window !== 'undefined' && window.innerWidth < 640;
  const [small, setSmall] = useState(read);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => setSmall(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return small;
}

const pageOf = (pages, index) => Math.max(0, pages.findIndex((p) => p.fragments.some((f) => f.sentences.some((s) => s.index === index))));

/**
 * Livro aberto, com a mecânica da Newsletter: passe o mouse (ou toque) numa frase para a tradução contextual,
 * ouvir a pronúncia e salvar no Deck; inspetor da frase selecionada embaixo da página.
 * O capítulo é dividido em páginas para a leitura não virar uma rolagem sem fim.
 */
export function BookReader({ book, record, onBack, onProgress, onAddCard, onShowToast, skipIntro = false }) {
  const start = useMemo(() => resumePosition(book, record), [book, record?.bookId]); // eslint-disable-line react-hooks/exhaustive-deps
  const [chapterId, setChapterId] = useState(start.chapterId);
  const [activeIndex, setActiveIndex] = useState(record?.chapterId === start.chapterId ? start.sentenceIndex : -1);
  const [hovered, setHovered] = useState(null);
  const [reading, setReading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [showIntro, setShowIntro] = useState(!skipIntro);
  const [direction, setDirection] = useState(1);
  const readingRef = useRef(false);
  const touchRef = useRef(null);
  const topRef = useRef(null);

  const chapterIndex = book.chapters.findIndex((ch) => ch.id === chapterId);
  const chapter = book.chapters[chapterIndex] || book.chapters[0];
  const nextChapter = book.chapters[chapterIndex + 1] || null;
  const paragraphs = useMemo(() => toParagraphs(chapter.sentences), [chapter]);
  const isSmall = useIsSmallScreen();
  const baseBudget = isSmall ? PAGE_BUDGET.mobile : PAGE_BUDGET.desktop;
  const budget = showTranslation ? Math.round(baseBudget * 0.55) : baseBudget;
  const [sheetIndex, setSheetIndex] = useState(null); // celular: painel fixo com a tradução da frase tocada
  const [alignRight, setAlignRight] = useState(false);
  const pages = useMemo(() => paginate(paragraphs, book.verse ? budget * 0.8 : budget), [paragraphs, budget, book.verse]);
  const [pageIndex, setPageIndex] = useState(() => (activeIndex >= 0 ? pageOf(pages, activeIndex) : 0));
  const page = pages[Math.min(pageIndex, pages.length - 1)] || pages[0];
  const isLastPage = pageIndex >= pages.length - 1;
  // Capitular no primeiro parágrafo de prosa (não em epígrafe « » nem em fala —)
  const dropCapP = Math.max(0, paragraphs.findIndex((p) => /^[A-Za-zÀ-ÿ]/.test(p[0].fr)));
  const isCompleted = (record?.completedChapters || []).includes(chapter.id);
  const percent = bookProgressPercent(book, record);
  const active = activeIndex >= 0 ? chapter.sentences[activeIndex] : null;

  useEffect(() => {
    if (!showIntro) return undefined;
    const timer = setTimeout(() => setShowIntro(false), 1100);
    return () => clearTimeout(timer);
  }, [showIntro]);

  useEffect(() => () => {
    readingRef.current = false;
    stopFrench();
  }, []);

  // Se o tamanho da página mudar (tela girou, tradução aberta), continua na página da frase marcada
  useEffect(() => {
    setPageIndex((current) => (activeIndex >= 0 ? pageOf(pages, activeIndex) : Math.min(current, pages.length - 1)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages]);

  const scrollToTop = () => topRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });

  const goToPage = useCallback(
    (index) => {
      if (index < 0 || index >= pages.length) return;
      setDirection(index > pageIndex ? 1 : -1);
      setHovered(null);
      setSheetIndex(null);
      setPageIndex(index);
    },
    [pages.length, pageIndex]
  );

  const turnPage = (delta) => {
    goToPage(pageIndex + delta);
    scrollToTop();
  };

  // Setas do teclado viram a página
  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'ArrowRight') goToPage(pageIndex + 1);
      if (e.key === 'ArrowLeft') goToPage(pageIndex - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goToPage, pageIndex]);

  const mark = useCallback(
    async (index) => {
      setActiveIndex(index);
      try {
        onProgress?.(await saveBookmark(book.id, chapter.id, index));
      } catch (err) {
        console.error('Erro ao salvar o marcador:', err);
      }
    },
    [book.id, chapter.id, onProgress]
  );

  const speak = (text) =>
    playFrench(text.replace(/\n/g, ' ')).catch(() => onShowToast?.('Não foi possível tocar o áudio desta frase.', 'error'));

  function stopReading() {
    readingRef.current = false;
    setReading(false);
    stopFrench();
  }

  const selectSentence = (index, { play = true } = {}) => {
    stopReading();
    mark(index);
    if (isSmall) setSheetIndex(index);
    else setHovered(index);
    if (play) speak(chapter.sentences[index].fr);
  };

  // No desktop o card abre à esquerda da frase; se faltar espaço à direita, abre alinhado pela direita
  const handleEnter = (index, el) => {
    if (isSmall) return;
    const rect = el?.getBoundingClientRect?.();
    setAlignRight(Boolean(rect && typeof window !== 'undefined' && rect.left + 340 > window.innerWidth));
    setHovered(index);
    if (autoSpeak && !reading) speak(chapter.sentences[index].fr);
  };

  // "Ler para mim": lê a partir da frase marcada (ou do início da página), virando as páginas sozinho
  const readAloud = async () => {
    if (reading) return stopReading();
    readingRef.current = true;
    setReading(true);
    setHovered(null);
    let index = activeIndex >= 0 && pageOf(pages, activeIndex) === pageIndex ? activeIndex : page.fragments[0].sentences[0].index;
    try {
      for (; index < chapter.sentences.length && readingRef.current; index += 1) {
        mark(index);
        setDirection(1);
        setPageIndex(pageOf(pages, index));
        const result = await playFrench(chapter.sentences[index].fr.replace(/\n/g, ' '));
        if (result?.cancelled) break;
      }
    } catch {
      onShowToast?.('Não foi possível continuar a leitura em voz alta.', 'error');
    } finally {
      readingRef.current = false;
      setReading(false);
    }
  };

  const toggleChapterDone = async () => {
    try {
      const saved = await setChapterCompleted(book.id, chapter.id, !isCompleted);
      onProgress?.(saved);
      if (!isCompleted) onShowToast?.(nextChapter ? '📖 Capítulo concluído!' : `📚 Você terminou "${book.title}"!`, 'success');
    } catch (err) {
      console.error('Erro ao concluir o capítulo:', err);
    }
  };

  const goToChapter = (id) => {
    stopReading();
    setHovered(null);
    setSheetIndex(null);
    setActiveIndex(-1);
    setDirection(1);
    setPageIndex(0);
    setChapterId(id);
    scrollToTop();
  };

  const saveToDeck = (e, sentence) => {
    e?.stopPropagation();
    if (!sentence) return;
    onAddCard?.({ category: `Leitura Guiada • ${book.title}`, front: sentence.fr.replace(/\n/g, ' '), back: sentence.pt, example: sentence.fr, tip: sentence.pt });
  };

  const onTouchStart = (e) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    const startTouch = touchRef.current;
    touchRef.current = null;
    if (!startTouch) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - startTouch.x;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(t.clientY - startTouch.y) * 1.5) turnPage(dx < 0 ? 1 : -1);
  };

  const toolButton = (on) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition ${
      on
        ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
        : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600'
    }`;

  return (
    <div className="space-y-4" ref={topRef}>
      {/* Barra do livro */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          onClick={() => {
            stopReading();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:border-slate-400 dark:hover:border-slate-600"
        >
          <ArrowLeft className="w-4 h-4" /> Biblioteca
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold text-lg text-slate-900 dark:text-white truncate">{book.title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{book.author} · {book.year} · {book.level}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {book.chapters.length > 1 && (
          <select
            value={chapter.id}
            onChange={(e) => goToChapter(e.target.value)}
            aria-label="Capítulo"
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 mr-auto max-w-[11rem] sm:max-w-[14rem]"
          >
            {book.chapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {(record?.completedChapters || []).includes(ch.id) ? '✓ ' : ''}{ch.title}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          onClick={() => setAutoSpeak((v) => !v)}
          className={`${toolButton(autoSpeak)} !hidden sm:!inline-flex`}
          title="Tocar a pronúncia ao passar o mouse sobre uma frase"
          aria-pressed={autoSpeak}
        >
          {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          Áudio no hover: {autoSpeak ? 'ativo' : 'clique'}
        </button>
        <button type="button" onClick={() => setShowTranslation((v) => !v)} className={toolButton(showTranslation)} aria-pressed={showTranslation}>
          <Languages className="w-3.5 h-3.5" />
          {showTranslation ? 'Ocultar tradução' : 'Ver tradução'}
        </button>
        <button
          type="button"
          onClick={readAloud}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            reading ? 'bg-amber-600 text-white' : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
          }`}
        >
          {reading ? <Square className="w-3.5 h-3.5 fill-current" /> : <Headphones className="w-3.5 h-3.5" />}
          {reading ? 'Parar leitura' : 'Ler para mim'}
        </button>
      </div>

      <div className="h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden" title={`${percent}% do livro`}>
        <div className="h-full bg-amber-600 transition-all duration-700" style={{ width: `${percent}%` }} />
      </div>

      {/* Página */}
      <div className="relative [perspective:1600px]" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <AnimatePresence>
          {showIntro && (
            <motion.div
              key="cover"
              className="absolute inset-x-0 top-0 z-20 flex justify-center pt-6 pointer-events-none"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
            >
              <motion.div
                className="w-44 sm:w-56 origin-left"
                initial={{ rotateY: 0 }}
                animate={{ rotateY: -105 }}
                transition={{ delay: 0.25, duration: 0.8, ease: [0.65, 0, 0.35, 1] }}
                style={{ transformStyle: 'preserve-3d' }}
              >
                <BookCover book={book} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.article
            key={`${chapter.id}-${pageIndex}`}
            custom={direction}
            initial={{ opacity: 0, rotateY: 6 * direction, x: 24 * direction }}
            animate={{ opacity: showIntro ? 0 : 1, rotateY: 0, x: 0 }}
            exit={{ opacity: 0, rotateY: -6 * direction, x: -24 * direction }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            style={{ transformOrigin: direction > 0 ? 'left center' : 'right center' }}
            className="paper-page mx-auto max-w-3xl px-5 py-7 sm:px-12 sm:py-10 rounded-r-3xl rounded-l-lg"
          >
            {pageIndex === 0 ? (
              <header className="text-center space-y-2 mb-7">
                <p className="text-[11px] uppercase tracking-[0.3em] opacity-60">{book.author}</p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl leading-snug">{chapter.title}</h2>
                <p className="text-lg opacity-50" aria-hidden="true">❦</p>
              </header>
            ) : (
              <p className="mb-5 text-center text-[11px] uppercase tracking-[0.3em] opacity-50 font-sans">{chapter.title}</p>
            )}

            {pageIndex === 0 && (
              <p className="mb-4 font-sans text-[11px] font-bold uppercase tracking-widest opacity-60 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Passe o mouse (ou toque) numa frase para a tradução e o áudio
              </p>
            )}

            <div className={`font-display text-lg sm:text-xl leading-[1.85] ${book.verse ? 'space-y-4' : 'space-y-3.5'}`}>
              {page.fragments.map((fragment) => (
                <div key={fragment.key}>
                  <p
                    className={`${pageIndex === 0 && fragment.pIndex === dropCapP && !fragment.cont ? 'drop-cap' : ''} ${
                      book.verse ? 'whitespace-pre-line' : 'text-justify hyphens-auto'
                    }`}
                  >
                    {fragment.sentences.map((s) => {
                      const isActive = s.index === activeIndex;
                      const isHovered = hovered === s.index;
                      return (
                        <span key={s.id} className="relative">
                          <span
                            role="button"
                            tabIndex={0}
                            onMouseEnter={(e) => handleEnter(s.index, e.currentTarget)}
                            onMouseLeave={() => setHovered(null)}
                            onFocus={(e) => handleEnter(s.index, e.currentTarget)}
                            onBlur={() => setHovered(null)}
                            onClick={() => selectSentence(s.index)}
                            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), selectSentence(s.index))}
                            className={`reading-sentence cursor-pointer ${
                              isHovered || sheetIndex === s.index ? 'reading-sentence--hover' : isActive ? 'reading-sentence--active' : ''
                            }`}
                          >
                            {s.fr}
                          </span>
                          <AnimatePresence>
                            {isHovered && !isSmall && (
                              <motion.span
                                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                                transition={{ duration: 0.14 }}
                                className={`absolute z-30 ${alignRight ? 'right-0' : 'left-0'} bottom-full mb-2 w-80 p-3.5 rounded-2xl bg-zinc-950 text-white border border-zinc-800 shadow-2xl font-sans text-left not-italic whitespace-normal block`}
                                onMouseEnter={() => setHovered(s.index)}
                                onMouseLeave={() => setHovered(null)}
                              >
                                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block mb-1">Tradução contextual</span>
                                <span className="text-sm font-semibold leading-snug block mb-2.5">{s.pt}</span>
                                <span className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      selectSentence(s.index);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-red-700 hover:bg-red-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Volume2 className="w-3 h-3" /> Ouvir pronúncia
                                  </button>
                                  {onAddCard && (
                                    <button
                                      type="button"
                                      onClick={(e) => saveToDeck(e, s)}
                                      className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" /> SM-2
                                    </button>
                                  )}
                                </span>
                              </motion.span>
                            )}
                          </AnimatePresence>
                          {book.verse ? '\n' : ' '}
                        </span>
                      );
                    })}
                  </p>
                  {showTranslation && (
                    <p className="mt-1.5 pl-3 border-l-2 border-amber-600/40 font-sans text-sm leading-relaxed opacity-75">
                      {fragment.sentences.map((s) => s.pt).join(' ')}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {isLastPage && (
              <footer className="mt-10 text-center space-y-5">
                <p className="text-xl opacity-50" aria-hidden="true">❦</p>
                <div className="flex flex-wrap justify-center gap-3 font-sans">
                  <button
                    type="button"
                    onClick={toggleChapterDone}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer ${
                      isCompleted ? 'bg-emerald-600 text-white' : 'bg-[#2a2118] text-[#fbf6e9] dark:bg-[#ece3d0] dark:text-[#1d1a15]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" /> {isCompleted ? 'Capítulo concluído' : 'Concluir capítulo'}
                  </button>
                  {nextChapter && (
                    <button
                      type="button"
                      onClick={() => goToChapter(nextChapter.id)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold border border-black/20 dark:border-white/20 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      Próximo: {nextChapter.title} <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {book.source && (
                  <p className="text-[11px] font-sans opacity-60">
                    {book.source.url ? (
                      <>
                        Texto em domínio público:{' '}
                        <a href={book.source.url} target="_blank" rel="noopener noreferrer" className="underline">{book.source.label}</a>.
                      </>
                    ) : (
                      <>{book.source.label}.</>
                    )}{' '}
                    Tradução feita para o app.
                  </p>
                )}
              </footer>
            )}

            {/* Virar página */}
            {pages.length > 1 && (
              <nav className="mt-8 pt-4 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-3 font-sans" aria-label="Páginas do capítulo">
                <button
                  type="button"
                  onClick={() => turnPage(-1)}
                  disabled={pageIndex === 0}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-bold cursor-pointer disabled:opacity-30 disabled:cursor-default hover:bg-black/5 dark:hover:bg-white/5"
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="w-4 h-4" /> <span className="hidden sm:inline">Anterior</span>
                </button>
                <span className="text-xs opacity-70 tabular-nums">Página {pageIndex + 1} de {pages.length}</span>
                <button
                  type="button"
                  onClick={() => turnPage(1)}
                  disabled={isLastPage}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-bold cursor-pointer disabled:opacity-30 disabled:cursor-default hover:bg-black/5 dark:hover:bg-white/5"
                  aria-label="Próxima página"
                >
                  <span className="hidden sm:inline">Próxima</span> <ChevronRight className="w-4 h-4" />
                </button>
              </nav>
            )}
          </motion.article>
        </AnimatePresence>
      </div>

      {/* Inspetor da frase selecionada (como na Newsletter) */}
      <div className="max-w-3xl mx-auto p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {active ? (
          <>
            <div className="min-w-0 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-red-700 dark:text-red-400 block">
                Frase selecionada ({activeIndex + 1}/{chapter.sentences.length})
              </span>
              <p className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">“{active.fr.replace(/\n/g, ' ')}”</p>
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">→ {active.pt}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => speak(active.fr)}
                className="px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" /> Pronunciar
              </button>
              {onAddCard && (
                <button
                  type="button"
                  onClick={(e) => saveToDeck(e, active)}
                  className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-red-700 dark:text-red-400" /> Salvar no Deck SM-2
                </button>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Clique numa frase para ouvi-la e vê-la aqui com a tradução. A última frase ouvida fica marcada, e o livro reabre nela.
          </p>
        )}
      </div>

      {/* Celular: tradução da frase tocada num painel fixo embaixo (o card flutuante sairia da tela) */}
      <AnimatePresence>
        {isSmall && sheetIndex !== null && chapter.sentences[sheetIndex] && (
          <motion.div
            key="sheet"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-x-3 bottom-[4.75rem] z-50 p-4 rounded-2xl bg-zinc-950 text-white border border-zinc-800 shadow-2xl font-sans"
            role="dialog"
            aria-label="Tradução da frase"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Tradução contextual</span>
              <button type="button" onClick={() => setSheetIndex(null)} className="p-1 -m-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer" aria-label="Fechar tradução">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-1 text-sm font-semibold leading-snug">{chapter.sentences[sheetIndex].pt}</p>
            <div className="mt-3 pt-3 border-t border-zinc-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => speak(chapter.sentences[sheetIndex].fr)}
                className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Ouvir pronúncia
              </button>
              {onAddCard && (
                <button
                  type="button"
                  onClick={(e) => saveToDeck(e, chapter.sentences[sheetIndex])}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> SM-2
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default BookReader;
