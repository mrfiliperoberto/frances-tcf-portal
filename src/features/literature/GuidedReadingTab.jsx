import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { getBook, loadFullBook, FIRST_BOOK_ID, LIBRARY_BOOKS } from '../../data/library';
import { getAllReadingProgress, openBook, bookStatus, isBookLocked } from '../../services/readingProgress';
import { LibraryShelf } from './LibraryShelf';
import { BookReader } from './BookReader';

/**
 * Leitura Guiada: estante de livros (com o progresso de cada um) e o livro aberto.
 * Os outros livros ficam trancados até Le Petit Prince ser lido até o fim.
 * `initialProgress` / `initialBook` existem para os testes (renderização sem banco).
 */
export function GuidedReadingTab({ onAddCard, onShowToast, initialProgress = null, initialBook = null }) {
  const [progressById, setProgressById] = useState(initialProgress || {});
  const [openedBook, setOpenedBook] = useState(initialBook); // livro com o texto completo
  const [loadingId, setLoadingId] = useState(null);
  const [loaded, setLoaded] = useState(Boolean(initialProgress));
  const firstFinishedRef = useRef(null);

  const refresh = useCallback(async () => {
    try {
      setProgressById(await getAllReadingProgress());
    } catch (err) {
      console.error('Erro ao carregar o progresso de leitura:', err);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (initialProgress) return;
    refresh();
  }, [initialProgress, refresh]);

  // Ao terminar Le Petit Prince, avisa que os outros livros foram liberados
  useEffect(() => {
    if (!loaded) return;
    const first = getBook(FIRST_BOOK_ID);
    const finished = bookStatus(first, progressById[FIRST_BOOK_ID]) === 'finished';
    if (firstFinishedRef.current === false && finished) {
      onShowToast?.(`🔓 Você terminou ${first.title}! Os outros livros da biblioteca foram liberados.`, 'success');
    }
    firstFinishedRef.current = finished;
  }, [loaded, progressById, onShowToast]);

  const handleOpen = async (bookId) => {
    const book = getBook(bookId);
    if (!book) return;
    if (isBookLocked(book, progressById, LIBRARY_BOOKS)) {
      onShowToast?.(`🔒 Termine ${getBook(FIRST_BOOK_ID).title} para liberar este livro.`, 'error');
      return;
    }
    setLoadingId(bookId);
    try {
      const full = await loadFullBook(book);
      setOpenedBook(full);
      const saved = await openBook(bookId);
      setProgressById((prev) => ({ ...prev, [bookId]: saved }));
    } catch (err) {
      console.error('Erro ao abrir o livro:', err);
      onShowToast?.('Não foi possível abrir o livro.', 'error');
    } finally {
      setLoadingId(null);
    }
  };

  const handleProgress = useCallback((saved) => {
    if (saved) setProgressById((prev) => ({ ...prev, [saved.bookId]: saved }));
  }, []);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="font-sans">
      {openedBook ? (
        <BookReader
          key={openedBook.id}
          book={openedBook}
          record={progressById[openedBook.id]}
          onBack={() => setOpenedBook(null)}
          onProgress={handleProgress}
          onAddCard={onAddCard}
          onShowToast={onShowToast}
          skipIntro={Boolean(initialBook)}
        />
      ) : (
        <div className="relative">
          <LibraryShelf
            progressById={progressById}
            onOpenBook={handleOpen}
            onLockedClick={(book) => handleOpen(book.id)}
          />
          {loadingId && (
            <div className="fixed inset-x-0 bottom-24 md:bottom-8 flex justify-center pointer-events-none z-40">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/90 text-white text-sm shadow-lg">
                <Loader2 className="w-4 h-4 animate-spin" /> Abrindo o livro…
              </span>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

export default GuidedReadingTab;
