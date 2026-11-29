import { LE_PETIT_PRINCE_META } from './lePetitPrince.meta';
import { MARIA_CHAPDELAINE } from './mariaChapdelaine';
import { PETIT_CHAPERON_ROUGE } from './petitChaperonRouge';
import { FABLES_LA_FONTAINE } from './fablesLaFontaine';

/**
 * Le Petit Prince, livro inteiro (dedicatória + 27 capítulos). O texto (~270 KB) fica num módulo
 * separado e só é carregado quando o livro é aberto (`load`); aqui ficam só os capítulos e o nº de frases,
 * o suficiente para a estante calcular o progresso.
 */
export const LE_PETIT_PRINCE = {
  id: 'le-petit-prince',
  title: 'Le Petit Prince',
  author: 'Antoine de Saint-Exupéry',
  year: 1943,
  level: 'A2-B1',
  description: 'O livro inteiro, com tradução frase a frase: o primeiro da sua biblioteca.',
  cover: { from: '#1f2b4d', to: '#0d1426', ink: '#f6e7b4', ornament: 'star' },
  source: { label: 'Texto integral a partir do PDF da sua pasta de estudos', url: null },
  chapters: LE_PETIT_PRINCE_META.map((m) => ({ id: m.id, title: m.title, count: m.count })),
  load: () => import('./lePetitPrince.full.js').then((m) => m.LE_PETIT_PRINCE_CHAPTERS)
};

/** O livro que destrava os outros: a estante só libera o resto quando ele é lido até o fim. */
export const FIRST_BOOK_ID = LE_PETIT_PRINCE.id;

/**
 * Livros da Leitura Guiada, na ordem da estante. `id` de livro e de capítulo são estáveis
 * (o progresso fica salvo por eles).
 */
export const LIBRARY_BOOKS = [LE_PETIT_PRINCE, PETIT_CHAPERON_ROUGE, FABLES_LA_FONTAINE, MARIA_CHAPDELAINE];

/** Nº de frases de um capítulo, com o texto carregado ou só com os metadados. */
export const chapterLength = (chapter) => (Array.isArray(chapter.sentences) ? chapter.sentences.length : chapter.count || 0);

export const countSentences = (book) => book.chapters.reduce((sum, ch) => sum + chapterLength(ch), 0);

export function getBook(bookId) {
  return LIBRARY_BOOKS.find((b) => b.id === bookId) || null;
}

/** Devolve o livro com o texto de todos os capítulos (carrega o módulo quando o livro é grande). */
export async function loadFullBook(book) {
  if (!book?.load) return book;
  const chapters = await book.load();
  return { ...book, chapters };
}
