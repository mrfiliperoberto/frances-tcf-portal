import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getBook } from '../../data/library';
import { getAllReadingProgress, openBook } from '../../services/readingProgress';
import { LibraryShelf } from './LibraryShelf';
import { BookReader } from './BookReader';

/**
 * Leitura Guiada: estante de livros (com o progresso de cada um) e o livro aberto.
 * `initialProgress` / `initialBookId` existem para os testes (renderização sem banco).
 */
export function GuidedReadingTab({ onAddCard, onShowToast, initialProgress = null, initialBookId = null }) {
  const [progressById, setProgressById] = useState(initialProgress || {});
  const [openBookId, setOpenBookId] = useState(initialBookId);

  const refresh = useCallback(async () => {
    try {
      setProgressById(await getAllReadingProgress());
    } catch (err) {
      console.error('Erro ao carregar o progresso de leitura:', err);
    }
  }, []);

  useEffect(() => {
    if (initialProgress) return;
    refresh();
  }, [initialProgress, refresh]);

  const handleOpen = async (bookId) => {
    setOpenBookId(bookId);
    try {
      const saved = await openBook(bookId);
      setProgressById((prev) => ({ ...prev, [bookId]: saved }));
    } catch (err) {
      console.error('Erro ao abrir o livro:', err);
    }
  };

  const handleProgress = useCallback((saved) => {
    if (saved) setProgressById((prev) => ({ ...prev, [saved.bookId]: saved }));
  }, []);

  const book = openBookId ? getBook(openBookId) : null;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="font-sans">
      {book ? (
        <BookReader
          key={book.id}
          book={book}
          record={progressById[book.id]}
          onBack={() => setOpenBookId(null)}
          onProgress={handleProgress}
          onAddCard={onAddCard}
          onShowToast={onShowToast}
          skipIntro={Boolean(initialBookId)}
        />
      ) : (
        <LibraryShelf progressById={progressById} onOpenBook={handleOpen} />
      )}
    </motion.div>
  );
}

export default GuidedReadingTab;
