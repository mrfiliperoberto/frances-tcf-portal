import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Headphones, Square, Plus, CheckCircle2, ChevronRight, PenTool, Bookmark, Volume2 } from 'lucide-react';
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

/** Livro aberto: página de papel, tradução por frase, áudio, "Ler para mim", marcador e capítulos. */
export function BookReader({ book, record, onBack, onProgress, onAddCard, onShowToast, skipIntro = false }) {
  const start = useMemo(() => resumePosition(book, record), [book, record?.bookId]); // eslint-disable-line react-hooks/exhaustive-deps
  const [chapterId, setChapterId] = useState(start.chapterId);
  const [activeIndex, setActiveIndex] = useState(record?.chapterId === start.chapterId ? start.sentenceIndex : -1);
  const [hovered, setHovered] = useState(null);
  const [reading, setReading] = useState(false);
  const [showIntro, setShowIntro] = useState(!skipIntro);
  const readingRef = useRef(false);
  const sentenceRefs = useRef({});

  const chapterIndex = book.chapters.findIndex((ch) => ch.id === chapterId);
  const chapter = book.chapters[chapterIndex] || book.chapters[0];
  const nextChapter = book.chapters[chapterIndex + 1] || null;
  const paragraphs = useMemo(() => toParagraphs(chapter.sentences), [chapter]);
  // Capitular no primeiro parágrafo de prosa (não em epígrafe « » nem em fala —)
  const dropCapIndex = Math.max(0, paragraphs.findIndex((p) => /^[A-Za-zÀ-ÿ]/.test(p[0].fr)));
  const isCompleted = (record?.completedChapters || []).includes(chapter.id);
  const percent = bookProgressPercent(book, record);

  useEffect(() => {
    if (!showIntro) return undefined;
    const timer = setTimeout(() => setShowIntro(false), 1100);
    return () => clearTimeout(timer);
  }, [showIntro]);

  useEffect(() => () => {
    readingRef.current = false;
    stopFrench();
  }, []);

  // Ao abrir, leva ao ponto onde parou
  useEffect(() => {
    if (activeIndex < 0 || showIntro) return;
    sentenceRefs.current[activeIndex]?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showIntro, chapterId]);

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

  const playSentence = (index) => {
    stopReading();
    mark(index);
    playFrench(chapter.sentences[index].fr.replace(/\n/g, ' ')).catch(() => onShowToast?.('Não foi possível tocar o áudio desta frase.', 'error'));
  };

  function stopReading() {
    readingRef.current = false;
    setReading(false);
    stopFrench();
  }

  // "Ler para mim": lê a partir da frase marcada, acompanhando com o destaque
  const readAloud = async () => {
    if (reading) return stopReading();
    readingRef.current = true;
    setReading(true);
    let index = Math.max(0, activeIndex);
    try {
      for (; index < chapter.sentences.length && readingRef.current; index += 1) {
        mark(index);
        sentenceRefs.current[index]?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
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
    setActiveIndex(-1);
    setChapterId(id);
    if (typeof window !== 'undefined') window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  const saveToDeck = (e, sentence) => {
    e.stopPropagation();
    onAddCard?.({ category: `Leitura Guiada • ${book.title}`, front: sentence.fr.replace(/\n/g, ' '), back: sentence.pt, example: sentence.fr, tip: sentence.pt });
  };

  return (
    <div className="space-y-5">
      {/* Barra do livro */}
      <div className="flex flex-wrap items-center gap-3">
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
        <div className="min-w-0">
          <p className="font-display font-bold text-lg text-slate-900 dark:text-white truncate">{book.title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{book.author} · {book.year} · {book.level}</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {book.chapters.length > 1 && (
            <select
              value={chapter.id}
              onChange={(e) => goToChapter(e.target.value)}
              aria-label="Capítulo"
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 max-w-[14rem]"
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
            onClick={readAloud}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              reading ? 'bg-amber-600 text-white' : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
            }`}
          >
            {reading ? <Square className="w-4 h-4 fill-current" /> : <Headphones className="w-4 h-4" />}
            {reading ? 'Parar leitura' : 'Ler para mim'}
          </button>
        </div>
      </div>

      <div className="h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden" title={`${percent}% do livro`}>
        <div className="h-full bg-amber-600 transition-all duration-700" style={{ width: `${percent}%` }} />
      </div>

      {/* Página */}
      <div className="relative [perspective:1600px]">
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

        <AnimatePresence mode="wait">
          <motion.article
            key={chapter.id}
            initial={{ opacity: 0, rotateY: 6, x: 24 }}
            animate={{ opacity: showIntro ? 0 : 1, rotateY: 0, x: 0 }}
            exit={{ opacity: 0, rotateY: -6, x: -24 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            style={{ transformOrigin: 'left center' }}
            className="paper-page mx-auto max-w-3xl px-6 py-10 sm:px-14 sm:py-14 rounded-r-3xl rounded-l-lg"
          >
            <header className="text-center space-y-3 mb-10">
              <p className="text-[11px] uppercase tracking-[0.3em] opacity-60">{book.author}</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl leading-snug">{chapter.title}</h2>
              <p className="text-xl opacity-50" aria-hidden="true">❦</p>
            </header>

            <div className={`font-display text-lg sm:text-xl leading-[1.9] ${book.verse ? 'space-y-5' : 'space-y-4'}`}>
              {paragraphs.map((paragraph, pIndex) => (
                <p key={paragraph[0].id} className={`${pIndex === dropCapIndex ? 'drop-cap' : ''} ${book.verse ? 'whitespace-pre-line' : 'text-justify hyphens-auto'}`}>
                  {paragraph.map((s) => {
                    const isActive = s.index === activeIndex;
                    const isHovered = hovered === s.index;
                    return (
                      <span key={s.id} className="relative">
                        <span
                          ref={(el) => {
                            sentenceRefs.current[s.index] = el;
                          }}
                          role="button"
                          tabIndex={0}
                          onMouseEnter={() => setHovered(s.index)}
                          onMouseLeave={() => setHovered(null)}
                          onFocus={() => setHovered(s.index)}
                          onBlur={() => setHovered(null)}
                          onClick={() => playSentence(s.index)}
                          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), playSentence(s.index))}
                          className={`reading-sentence rounded-[3px] cursor-pointer transition-colors duration-300 ${
                            isActive ? 'reading-sentence--active' : isHovered ? 'reading-sentence--hover' : ''
                          }`}
                        >
                          {s.fr}
                        </span>
                        {isHovered && (
                          <motion.span
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.18 }}
                            className="translation-card absolute z-30 left-0 bottom-full mb-2 w-72 max-w-[78vw] sm:w-80 p-3.5 rounded-xl font-sans text-left not-italic whitespace-normal block"
                            onMouseEnter={() => setHovered(s.index)}
                            onMouseLeave={() => setHovered(null)}
                          >
                            <span className="block text-sm leading-relaxed">{s.pt}</span>
                            <span className="mt-2.5 pt-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-2 text-[11px]">
                              <span className="inline-flex items-center gap-1 opacity-70">
                                <Volume2 className="w-3 h-3" /> Clique na frase para ouvir
                              </span>
                              {onAddCard && (
                                <button type="button" onClick={(e) => saveToDeck(e, s)} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-black/5 dark:bg-white/10 hover:bg-amber-600 hover:text-white font-bold cursor-pointer">
                                  <Plus className="w-3 h-3" /> Salvar no Deck
                                </button>
                              )}
                            </span>
                          </motion.span>
                        )}
                        {book.verse ? '\n' : ' '}
                      </span>
                    );
                  })}
                </p>
              ))}
            </div>

            <footer className="mt-12 text-center space-y-5">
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
                  <button type="button" onClick={() => goToChapter(nextChapter.id)} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold border border-black/20 dark:border-white/20 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5">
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
          </motion.article>
        </AnimatePresence>
      </div>

      <div className="max-w-3xl mx-auto grid sm:grid-cols-2 gap-3">
        <p className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-sm flex gap-3">
          <PenTool className="w-5 h-5 shrink-0" />
          Anote no caderno as palavras novas antes de seguir: escrever à mão fixa melhor o vocabulário.
        </p>
        <p className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-sm flex gap-3">
          <Bookmark className="w-5 h-5 shrink-0 text-amber-600" />
          A última frase que você ouviu fica marcada. Ao voltar, o livro abre nela.
        </p>
      </div>
    </div>
  );
}

export default BookReader;
