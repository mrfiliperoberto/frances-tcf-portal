import { LE_PETIT_PRINCE_BOOK, LE_PETIT_PRINCE_SENTENCES } from '../lePetitPrince';
import { MARIA_CHAPDELAINE } from './mariaChapdelaine';
import { PETIT_CHAPERON_ROUGE } from './petitChaperonRouge';
import { FABLES_LA_FONTAINE } from './fablesLaFontaine';

/** Le Petit Prince no formato da biblioteca (capítulo I, já existente no app). */
export const LE_PETIT_PRINCE = {
  id: 'le-petit-prince',
  title: LE_PETIT_PRINCE_BOOK.title,
  author: LE_PETIT_PRINCE_BOOK.author,
  year: 1943,
  level: 'A2-B1',
  description: 'O pequeno príncipe e os desenhos que os adultos nunca entendem.',
  cover: { from: '#1f2b4d', to: '#0d1426', ink: '#f6e7b4', ornament: 'star' },
  source: null,
  chapters: [
    {
      id: 'chapitre-1',
      title: LE_PETIT_PRINCE_BOOK.chapterTitle,
      sentences: LE_PETIT_PRINCE_SENTENCES.map((s, i) => ({ id: s.id, p: i === 0, fr: s.french, pt: s.translation }))
    }
  ]
};

/**
 * Livros da Leitura Guiada, na ordem da estante. `id` de livro e de capítulo são estáveis
 * (o progresso fica salvo por eles).
 */
export const LIBRARY_BOOKS = [LE_PETIT_PRINCE, PETIT_CHAPERON_ROUGE, FABLES_LA_FONTAINE, MARIA_CHAPDELAINE];

export const countSentences = (book) => book.chapters.reduce((sum, ch) => sum + ch.sentences.length, 0);

export function getBook(bookId) {
  return LIBRARY_BOOKS.find((b) => b.id === bookId) || null;
}
