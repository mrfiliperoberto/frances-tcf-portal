/**
 * Seção de Escrita: curso de 365 dias para aprender a escrever em francês do zero.
 *
 * 52 unidades de 7 dias (dias 1–364) + o simulado final (dia 365), em 4 etapas:
 *   1. A frase (A1) · 2. Ligar frases (A2) · 3. O parágrafo (B1) · 4. O texto / TCF (B2).
 *
 * Cada unidade: regra curta (pt-BR), exemplos (fr + pt), 6 exercícios com respostas aceitas,
 * 4 temas de escrita e o tema da "produção da semana". O roteiro dos 7 dias está em
 * services/writingCourse.js (dayPlan).
 */

export const WRITING_STAGES = Object.freeze([
  { id: 1, title: 'A frase', level: 'A1', goal: 'Frases simples e corretas: sujeito + verbo + complemento.', words: [15, 40] },
  { id: 2, title: 'Ligar frases', level: 'A2', goal: 'Juntar ideias com conectores e contar o que aconteceu.', words: [40, 80] },
  { id: 3, title: 'O parágrafo', level: 'B1', goal: 'Parágrafos organizados: narrar, descrever, opinar e escrever e-mails.', words: [90, 150] },
  { id: 4, title: 'O texto (TCF)', level: 'B2', goal: 'Textos completos nas 3 tarefas da expressão escrita do TCF Canada.', words: [120, 180] }
]);

/** Atalho: exercício { instruction, prompt, answers }. */
const ex = (instruction, prompt, ...answers) => ({ instruction, prompt, answers });

export const WRITING_UNITS = Object.freeze([
  /* ======================= ETAPA 1 — A FRASE (A1) ======================= */
  {
    id: 'u01',
    stage: 1,
    title: 'Je suis… — apresentar-se',
    focus: 'verbo être no presente',
    rule: 'Être (ser/estar): je suis, tu es, il/elle est, nous sommes, vous êtes, ils/elles sont. A frase francesa sempre tem sujeito: "Sou brasileiro" é "Je suis brésilien". Profissão vem sem artigo: "Je suis développeur".',
    examples: [
      { fr: 'Je suis brésilien et je suis développeur.', pt: 'Sou brasileiro e sou desenvolvedor.' },
      { fr: 'Elle est canadienne.', pt: 'Ela é canadense.' },
      { fr: 'Nous sommes à Montréal.', pt: 'Estamos em Montreal.' }
    ],
    exercises: [
      ex('Complete com o verbo être.', 'Je ___ étudiant.', 'suis', 'Je suis étudiant.'),
      ex('Complete com o verbo être.', 'Tu ___ brésilienne ?', 'es', 'Tu es brésilienne ?'),
      ex('Complete com o verbo être.', 'Nous ___ fatigués.', 'sommes', 'Nous sommes fatigués.'),
      ex('Complete com o verbo être.', 'Ils ___ à Toronto.', 'sont', 'Ils sont à Toronto.'),
      ex('Traduza para o francês.', 'Eu sou professor.', 'Je suis professeur.', 'Je suis prof.'),
      ex('Traduza para o francês.', 'Vocês são canadenses?', 'Vous êtes canadiens ?', 'Êtes-vous canadiens ?', 'Est-ce que vous êtes canadiens ?')
    ],
    prompts: [
      { fr: 'Présentez-vous : nom, nationalité, profession.', pt: 'Apresente-se: nome, nacionalidade, profissão (3 frases com être).' },
      { fr: 'Présentez un membre de votre famille.', pt: 'Apresente alguém da sua família: quem é, de onde é, o que faz.' },
      { fr: 'Où êtes-vous maintenant ? Comment êtes-vous aujourd\'hui ?', pt: 'Diga onde você está e como você está hoje (cansado, contente…).' },
      { fr: 'Présentez votre meilleur ami ou votre meilleure amie.', pt: 'Apresente seu melhor amigo ou amiga.' }
    ],
    weekly: { fr: 'Écrivez votre carte de présentation pour un groupe d\'étudiants à Montréal.', pt: 'Escreva sua apresentação para um grupo de estudantes em Montreal (5 frases).' }
  },
  {
    id: 'u02',
    stage: 1,
    title: 'J\'ai… — idade, posses e "il y a"',
    focus: 'verbo avoir e il y a',
    rule: 'Avoir (ter): j\'ai, tu as, il/elle a, nous avons, vous avez, ils/elles ont. A idade usa avoir: "J\'ai 30 ans" (nunca "je suis 30"). "Il y a" = há/tem (existe): "Il y a un parc".',
    examples: [
      { fr: 'J\'ai trente ans.', pt: 'Tenho trinta anos.' },
      { fr: 'Nous avons un chat.', pt: 'Temos um gato.' },
      { fr: 'Il y a un café près de chez moi.', pt: 'Tem um café perto da minha casa.' }
    ],
    exercises: [
      ex('Complete com o verbo avoir.', 'J\'___ deux frères.', 'ai', 'J\'ai deux frères.'),
      ex('Complete com o verbo avoir.', 'Vous ___ un stylo ?', 'avez', 'Vous avez un stylo ?'),
      ex('Complete com o verbo avoir.', 'Elles ___ une voiture.', 'ont', 'Elles ont une voiture.'),
      ex('Corrija o erro.', 'Je suis 25 ans.', 'J\'ai 25 ans.', 'J\'ai vingt-cinq ans.'),
      ex('Traduza para o francês.', 'Tem um mercado na rua.', 'Il y a un marché dans la rue.', 'Il y a un supermarché dans la rue.', 'Il y a une épicerie dans la rue.'),
      ex('Traduza para o francês.', 'Ela tem um cachorro.', 'Elle a un chien.')
    ],
    prompts: [
      { fr: 'Quel âge avez-vous ? Qu\'est-ce que vous avez chez vous ?', pt: 'Diga sua idade e três coisas que você tem em casa.' },
      { fr: 'Décrivez votre quartier avec « il y a ».', pt: 'Descreva seu bairro: o que tem nele (il y a…).' },
      { fr: 'Votre famille : combien de frères, sœurs, enfants avez-vous ?', pt: 'Fale da sua família: quantos irmãos, filhos, animais.' },
      { fr: 'Qu\'est-ce qu\'il y a dans votre sac ?', pt: 'O que tem na sua mochila ou bolsa?' }
    ],
    weekly: { fr: 'Décrivez votre maison idéale au Canada.', pt: 'Descreva sua casa ideal no Canadá: o que ela tem, o que tem perto.' }
  },
  {
    id: 'u03',
    stage: 1,
    title: 'Verbos em -er no presente',
    focus: 'presente dos verbos regulares em -er',
    rule: 'Verbos em -er (parler, habiter, travailler, aimer): tire o -er e some -e, -es, -e, -ons, -ez, -ent. Je parle, tu parles, il parle, nous parlons, vous parlez, ils parlent. As terminações -e/-es/-ent não se pronunciam. Diante de vogal, je vira j\': j\'habite, j\'aime.',
    examples: [
      { fr: 'J\'habite à São Paulo.', pt: 'Moro em São Paulo.' },
      { fr: 'Nous travaillons le matin.', pt: 'Trabalhamos de manhã.' },
      { fr: 'Ils aiment le café.', pt: 'Eles gostam de café.' }
    ],
    exercises: [
      ex('Conjugue o verbo entre parênteses.', 'Je (parler) portugais.', 'Je parle portugais.'),
      ex('Conjugue o verbo entre parênteses.', 'Nous (habiter) au Brésil.', 'Nous habitons au Brésil.'),
      ex('Conjugue o verbo entre parênteses.', 'Vous (travailler) où ?', 'Vous travaillez où ?'),
      ex('Conjugue o verbo entre parênteses.', 'Elles (aimer) la musique.', 'Elles aiment la musique.'),
      ex('Corrija o erro.', 'Je aime le chocolat.', 'J\'aime le chocolat.'),
      ex('Traduza para o francês.', 'Eu estudo francês todos os dias.', 'J\'étudie le français tous les jours.', 'J\'étudie français tous les jours.')
    ],
    prompts: [
      { fr: 'Où habitez-vous ? Où travaillez-vous ?', pt: 'Onde você mora e trabalha? Use habiter e travailler.' },
      { fr: 'Qu\'est-ce que vous aimez ? Qu\'est-ce que vous détestez ?', pt: 'Do que você gosta e o que você detesta (aimer, adorer, détester).' },
      { fr: 'Quelles langues parlez-vous ?', pt: 'Que línguas você e sua família falam?' },
      { fr: 'Que fait votre famille le dimanche ?', pt: 'O que sua família faz no domingo? (regarder, manger, jouer…)' }
    ],
    weekly: { fr: 'Écrivez un petit texte sur vos goûts et votre travail.', pt: 'Escreva um texto curto sobre seus gostos e seu trabalho.' }
  },
  {
    id: 'u04',
    stage: 1,
    title: 'A negação: ne… pas',
    focus: 'negação ne… pas e pas de',
    rule: 'A negação envolve o verbo: ne + verbo + pas. "Je ne parle pas anglais". Diante de vogal, ne vira n\': "Je n\'aime pas". Depois da negação, un/une/des viram de (d\'): "J\'ai un chat" → "Je n\'ai pas de chat".',
    examples: [
      { fr: 'Je ne travaille pas le samedi.', pt: 'Não trabalho no sábado.' },
      { fr: 'Elle n\'habite pas ici.', pt: 'Ela não mora aqui.' },
      { fr: 'Nous n\'avons pas de voiture.', pt: 'Não temos carro.' }
    ],
    exercises: [
      ex('Passe para a negativa.', 'Je parle chinois.', 'Je ne parle pas chinois.'),
      ex('Passe para a negativa.', 'Il aime le froid.', 'Il n\'aime pas le froid.'),
      ex('Passe para a negativa.', 'Nous avons un jardin.', 'Nous n\'avons pas de jardin.'),
      ex('Passe para a negativa.', 'Tu es en retard.', 'Tu n\'es pas en retard.'),
      ex('Corrija o erro.', 'Je n\'ai pas une voiture.', 'Je n\'ai pas de voiture.'),
      ex('Traduza para o francês.', 'Ela não mora em Montreal.', 'Elle n\'habite pas à Montréal.')
    ],
    prompts: [
      { fr: 'Trois choses que vous ne faites jamais le dimanche.', pt: 'Escreva 3 coisas que você não faz no domingo (ne… pas).' },
      { fr: 'Qu\'est-ce que vous n\'avez pas chez vous ?', pt: 'O que você não tem em casa? (pas de…)' },
      { fr: 'Vous et le Canada : ce que vous aimez et ce que vous n\'aimez pas.', pt: 'O que você gosta e não gosta na ideia de morar no Canadá.' },
      { fr: 'Corrigez des idées fausses sur le Brésil.', pt: 'Corrija ideias erradas sobre o Brasil: "Les Brésiliens ne parlent pas espagnol…"' }
    ],
    weekly: { fr: 'Votre routine : ce que vous faites et ce que vous ne faites pas.', pt: 'Sua rotina: o que você faz e o que não faz (frases afirmativas e negativas).' }
  },
  {
    id: 'u05',
    stage: 1,
    title: 'Artigos, gênero e plural',
    focus: 'un/une/des, le/la/les e plural',
    rule: 'Todo substantivo tem gênero: un livre (masc.), une table (fem.). Indefinidos: un, une, des. Definidos: le, la, l\' (antes de vogal), les. O plural geralmente ganha -s (que não se pronuncia): un livre → des livres. Gostos usam o definido: "J\'aime le café".',
    examples: [
      { fr: 'J\'ai un livre et une tablette.', pt: 'Tenho um livro e um tablet.' },
      { fr: 'Les enfants sont à l\'école.', pt: 'As crianças estão na escola.' },
      { fr: 'J\'aime la neige.', pt: 'Gosto da neve.' }
    ],
    exercises: [
      ex('Complete com un ou une.', 'J\'ai ___ voiture.', 'une', 'J\'ai une voiture.'),
      ex('Complete com le, la, l\' ou les.', 'J\'aime ___ hiver.', 'l\'', 'J\'aime l\'hiver.'),
      ex('Passe para o plural.', 'un ordinateur', 'des ordinateurs'),
      ex('Passe para o plural.', 'la maison', 'les maisons'),
      ex('Corrija o erro.', 'J\'aime café.', 'J\'aime le café.'),
      ex('Traduza para o francês.', 'Os livros estão na mesa.', 'Les livres sont sur la table.')
    ],
    prompts: [
      { fr: 'Décrivez votre bureau : qu\'est-ce qu\'il y a ?', pt: 'Descreva sua mesa de trabalho: o que tem nela (un, une, des).' },
      { fr: 'Vos aliments préférés.', pt: 'Seus alimentos preferidos (J\'aime le…, la…, les…).' },
      { fr: 'Votre chambre.', pt: 'Descreva seu quarto.' },
      { fr: 'Une valise pour l\'hiver canadien.', pt: 'O que você leva na mala para o inverno canadense?' }
    ],
    weekly: { fr: 'Décrivez une pièce de votre maison en détail.', pt: 'Descreva um cômodo da sua casa em detalhes.' }
  },
  {
    id: 'u06',
    stage: 1,
    title: 'Adjetivos: concordância e posição',
    focus: 'concordância e posição dos adjetivos',
    rule: 'O adjetivo concorda com o substantivo: un homme grand, une femme grande, des maisons grandes. O feminino costuma ganhar -e (petit → petite). A maioria vem depois do substantivo (une voiture rouge), mas alguns curtos vêm antes: beau, bon, grand, petit, nouveau, jeune, vieux.',
    examples: [
      { fr: 'J\'habite dans un petit appartement.', pt: 'Moro num apartamento pequeno.' },
      { fr: 'Ma sœur est très sympathique.', pt: 'Minha irmã é muito simpática.' },
      { fr: 'Montréal est une ville intéressante.', pt: 'Montreal é uma cidade interessante.' }
    ],
    exercises: [
      ex('Passe para o feminino.', 'Il est content.', 'Elle est contente.'),
      ex('Passe para o feminino.', 'un ami canadien', 'une amie canadienne'),
      ex('Passe para o plural.', 'une ville intéressante', 'des villes intéressantes'),
      ex('Coloque o adjetivo no lugar certo.', 'une maison (grande)', 'une grande maison'),
      ex('Coloque o adjetivo no lugar certo.', 'une voiture (noire)', 'une voiture noire'),
      ex('Traduza para o francês.', 'Ela é alta e simpática.', 'Elle est grande et sympathique.', 'Elle est grande et sympa.')
    ],
    prompts: [
      { fr: 'Décrivez une personne de votre famille (physique et caractère).', pt: 'Descreva alguém da família: aparência e personalidade.' },
      { fr: 'Décrivez votre ville.', pt: 'Descreva sua cidade com pelo menos 4 adjetivos.' },
      { fr: 'Votre collègue idéal.', pt: 'Como é o colega de trabalho ideal?' },
      { fr: 'Décrivez une photo de l\'hiver canadien.', pt: 'Descreva uma paisagem de inverno no Canadá.' }
    ],
    weekly: { fr: 'Faites le portrait de votre meilleur ami.', pt: 'Faça o retrato do seu melhor amigo: aparência, personalidade, gostos.' }
  },
  {
    id: 'u07',
    stage: 1,
    title: 'Perguntas',
    focus: 'est-ce que, inversão e palavras interrogativas',
    rule: 'Três jeitos de perguntar: entonação ("Tu parles français ?"), est-ce que ("Est-ce que tu parles français ?") e inversão, mais formal ("Parles-tu français ?"). Palavras: où (onde), quand (quando), comment (como), pourquoi (por quê), combien (quanto), qu\'est-ce que (o que).',
    examples: [
      { fr: 'Est-ce que vous habitez ici ?', pt: 'Você mora aqui?' },
      { fr: 'Où est la gare ?', pt: 'Onde fica a estação?' },
      { fr: 'Qu\'est-ce que tu fais ce soir ?', pt: 'O que você vai fazer hoje à noite?' }
    ],
    exercises: [
      ex('Transforme com est-ce que.', 'Tu aimes le sport ?', 'Est-ce que tu aimes le sport ?'),
      ex('Transforme com inversão.', 'Vous parlez anglais ?', 'Parlez-vous anglais ?'),
      ex('Complete com a palavra interrogativa.', '___ habites-tu ? — À Ottawa.', 'Où', 'Où habites-tu ?'),
      ex('Complete com a palavra interrogativa.', '___ ça va ? — Bien, merci.', 'Comment', 'Comment ça va ?'),
      ex('Complete com a palavra interrogativa.', '___ tu étudies le français ? — Parce que je veux immigrer.', 'Pourquoi', 'Pourquoi tu étudies le français ?'),
      ex('Traduza para o francês.', 'Quanto custa o café?', 'Combien coûte le café ?', 'Le café coûte combien ?', 'Ça coûte combien, le café ?')
    ],
    prompts: [
      { fr: 'Écrivez 5 questions pour un nouveau collègue.', pt: 'Escreva 5 perguntas para conhecer um colega novo.' },
      { fr: 'Questions pour louer un appartement.', pt: 'Perguntas para alugar um apartamento (preço, bairro, metrô…).' },
      { fr: 'Questions pour une entrevue avec un joueur de football.', pt: 'Perguntas para entrevistar um jogador de futebol.' },
      { fr: 'Vous arrivez à Montréal : questions à l\'aéroport.', pt: 'Você chegou a Montreal: perguntas no aeroporto.' }
    ],
    weekly: { fr: 'Écrivez un dialogue de 8 lignes entre deux personnes qui se rencontrent.', pt: 'Escreva um diálogo curto entre duas pessoas que se conhecem agora.' }
  },
  {
    id: 'u08',
    stage: 1,
    title: 'Aller, faire, venir, prendre',
    focus: 'verbos irregulares do dia a dia',
    rule: 'Aller: je vais, tu vas, il va, nous allons, vous allez, ils vont. Faire: je fais, tu fais, il fait, nous faisons, vous faites, ils font. Venir: je viens… ils viennent. Prendre: je prends… nous prenons, ils prennent. "Faire" aparece em muitas expressões: faire du sport, faire les courses, il fait froid.',
    examples: [
      { fr: 'Je vais au travail en métro.', pt: 'Vou ao trabalho de metrô.' },
      { fr: 'Il fait très froid en janvier.', pt: 'Faz muito frio em janeiro.' },
      { fr: 'Nous prenons le petit-déjeuner à sept heures.', pt: 'Tomamos café da manhã às sete.' }
    ],
    exercises: [
      ex('Conjugue o verbo entre parênteses.', 'Nous (aller) au cinéma.', 'Nous allons au cinéma.'),
      ex('Conjugue o verbo entre parênteses.', 'Vous (faire) du sport ?', 'Vous faites du sport ?'),
      ex('Conjugue o verbo entre parênteses.', 'Ils (venir) du Brésil.', 'Ils viennent du Brésil.'),
      ex('Conjugue o verbo entre parênteses.', 'Je (prendre) le bus.', 'Je prends le bus.'),
      ex('Corrija o erro.', 'Vous faisez la cuisine.', 'Vous faites la cuisine.'),
      ex('Traduza para o francês.', 'Está fazendo calor hoje.', 'Il fait chaud aujourd\'hui.')
    ],
    prompts: [
      { fr: 'Comment allez-vous au travail ? Qu\'est-ce que vous prenez ?', pt: 'Como você vai ao trabalho? Que transporte pega?' },
      { fr: 'Le week-end, qu\'est-ce que vous faites ?', pt: 'O que você faz no fim de semana? (faire du sport, faire les courses…)' },
      { fr: 'Quel temps fait-il chez vous ?', pt: 'Como está o tempo na sua cidade hoje?' },
      { fr: 'D\'où viennent vos amis ?', pt: 'De onde vêm seus amigos e colegas?' }
    ],
    weekly: { fr: 'Décrivez votre semaine typique avec aller, faire, venir et prendre.', pt: 'Descreva sua semana típica usando os 4 verbos.' }
  },
  {
    id: 'u09',
    stage: 1,
    title: 'Lugar e tempo: à, en, au, chez…',
    focus: 'preposições de lugar e marcadores de tempo',
    rule: 'Cidades: à (à Moncton). Países femininos: en (en France); masculinos: au (au Canada, au Brésil); plural: aux (aux États-Unis). Chez = na casa de (chez moi). Tempo: le matin, le soir, à 8 heures, avant/après le travail, le lundi (toda segunda).',
    examples: [
      { fr: 'J\'habite au Brésil, à Curitiba.', pt: 'Moro no Brasil, em Curitiba.' },
      { fr: 'Le soir, je reste chez moi.', pt: 'À noite, fico em casa.' },
      { fr: 'Après le travail, je fais du sport.', pt: 'Depois do trabalho, faço esporte.' }
    ],
    exercises: [
      ex('Complete com à, en, au ou aux.', 'Je voudrais habiter ___ Canada.', 'au', 'Je voudrais habiter au Canada.'),
      ex('Complete com à, en, au ou aux.', 'Elle travaille ___ Ottawa.', 'à', 'Elle travaille à Ottawa.'),
      ex('Complete com à, en, au ou aux.', 'Nous allons ___ France en juin.', 'en', 'Nous allons en France en juin.'),
      ex('Complete com à, en, au ou aux.', 'Ils habitent ___ États-Unis.', 'aux', 'Ils habitent aux États-Unis.'),
      ex('Corrija o erro.', 'Je vais à la maison de Marie.', 'Je vais chez Marie.'),
      ex('Traduza para o francês.', 'Eu trabalho de manhã e estudo à noite.', 'Je travaille le matin et j\'étudie le soir.')
    ],
    prompts: [
      { fr: 'Votre journée heure par heure.', pt: 'Seu dia, hora a hora (à 7 heures, à midi, le soir…).' },
      { fr: 'Les pays que vous voulez visiter.', pt: 'Países e cidades que você quer visitar (en, au, à).' },
      { fr: 'Où sont vos amis et votre famille ?', pt: 'Onde moram seus amigos e sua família?' },
      { fr: 'Votre dimanche idéal.', pt: 'Seu domingo ideal: onde, quando, com quem.' }
    ],
    weekly: { fr: 'Racontez votre routine du lundi, du matin au soir.', pt: 'Conte sua segunda-feira, de manhã até a noite (8 a 10 frases).' }
  },

  /* ===================== ETAPA 2 — LIGAR FRASES (A2) ===================== */
  {
    id: 'u10',
    stage: 2,
    title: 'Et, mais, ou, donc',
    focus: 'conectores simples',
    rule: 'Junte frases curtas: et (e), mais (mas), ou (ou), donc (então/portanto). "J\'aime Montréal, mais il fait trop froid." Use vírgula antes de mais e donc. Evite repetir o sujeito quando ele é o mesmo: "Je travaille et j\'étudie" está certo; "Je travaille et étudie" também.',
    examples: [
      { fr: 'Je parle anglais, mais je ne parle pas bien français.', pt: 'Falo inglês, mas não falo bem francês.' },
      { fr: 'Il pleut, donc je reste à la maison.', pt: 'Está chovendo, então fico em casa.' },
      { fr: 'Tu préfères le thé ou le café ?', pt: 'Você prefere chá ou café?' }
    ],
    exercises: [
      ex('Junte as frases com mais.', 'J\'aime le sport. Je n\'ai pas le temps.', 'J\'aime le sport, mais je n\'ai pas le temps.'),
      ex('Junte as frases com donc.', 'Je suis fatigué. Je vais dormir.', 'Je suis fatigué, donc je vais dormir.'),
      ex('Junte as frases com et.', 'Elle travaille à Toronto. Elle habite à Mississauga.', 'Elle travaille à Toronto et elle habite à Mississauga.', 'Elle travaille à Toronto et habite à Mississauga.'),
      ex('Complete com et, mais, ou ou donc.', 'Tu viens ce soir ___ demain ?', 'ou', 'Tu viens ce soir ou demain ?'),
      ex('Complete com et, mais, ou ou donc.', 'Le loyer est cher, ___ l\'appartement est grand.', 'mais', 'Le loyer est cher, mais l\'appartement est grand.'),
      ex('Traduza para o francês.', 'Estou com fome, então vou comer.', 'J\'ai faim, donc je vais manger.', 'J\'ai faim, alors je vais manger.')
    ],
    prompts: [
      { fr: 'Les avantages et les inconvénients de votre ville.', pt: 'Pontos bons e ruins da sua cidade (et, mais).' },
      { fr: 'Votre travail : ce que vous aimez et ce qui est difficile.', pt: 'Seu trabalho: do que você gosta e o que é difícil.' },
      { fr: 'Thé ou café, mer ou montagne : vos préférences.', pt: 'Suas preferências: chá ou café, praia ou montanha… e por quê.' },
      { fr: 'Un problème et sa solution.', pt: 'Um problema do dia a dia e o que você faz (donc).' }
    ],
    weekly: { fr: 'Comparez votre vie au Brésil et la vie que vous imaginez au Canada.', pt: 'Compare sua vida no Brasil com a vida que imagina no Canadá (40 a 70 palavras).' }
  },
  {
    id: 'u11',
    stage: 2,
    title: 'Parce que, car, comme',
    focus: 'expressar causa',
    rule: 'Parce que (porque) responde a "pourquoi" e vem depois da consequência: "J\'étudie parce que je veux immigrer". Car é mais escrito e formal. Comme (como) vem no início da frase: "Comme il pleut, je prends un taxi". Diante de vogal: parce qu\'il.',
    examples: [
      { fr: 'J\'apprends le français parce que je veux vivre au Canada.', pt: 'Aprendo francês porque quero morar no Canadá.' },
      { fr: 'Comme le bus est en retard, je vais à pied.', pt: 'Como o ônibus está atrasado, vou a pé.' },
      { fr: 'Je reste ici, car j\'ai beaucoup de travail.', pt: 'Fico aqui, pois tenho muito trabalho.' }
    ],
    exercises: [
      ex('Junte com parce que.', 'Je suis content. J\'ai un nouveau travail.', 'Je suis content parce que j\'ai un nouveau travail.'),
      ex('Junte com comme (no início).', 'Il fait beau. Nous allons au parc.', 'Comme il fait beau, nous allons au parc.'),
      ex('Corrija o erro.', 'Je reste à la maison parce que il pleut.', 'Je reste à la maison parce qu\'il pleut.'),
      ex('Complete com parce que ou comme.', '___ je n\'ai pas de voiture, je prends le métro.', 'Comme', 'Comme je n\'ai pas de voiture, je prends le métro.'),
      ex('Responda com parce que.', 'Pourquoi tu étudies le soir ? (je travaille le jour)', 'J\'étudie le soir parce que je travaille le jour.', 'Parce que je travaille le jour.'),
      ex('Traduza para o francês.', 'Como estou cansado, não vou sair.', 'Comme je suis fatigué, je ne vais pas sortir.', 'Comme je suis fatigué, je ne sors pas.')
    ],
    prompts: [
      { fr: 'Pourquoi voulez-vous immigrer au Canada ?', pt: 'Por que você quer imigrar para o Canadá? Dê 3 motivos.' },
      { fr: 'Pourquoi aimez-vous votre sport ou passe-temps préféré ?', pt: 'Por que você gosta do seu esporte ou hobby preferido?' },
      { fr: 'Excusez-vous : vous ne pouvez pas aller à une fête.', pt: 'Desculpe-se: você não pode ir a uma festa e explica por quê.' },
      { fr: 'Pourquoi le français est-il utile dans votre carrière ?', pt: 'Por que o francês é útil na sua carreira?' }
    ],
    weekly: { fr: 'Expliquez votre projet d\'immigration et ses raisons.', pt: 'Explique seu projeto de imigração e os motivos (40 a 70 palavras).' }
  },
  {
    id: 'u12',
    stage: 2,
    title: 'D\'abord, ensuite, puis, enfin',
    focus: 'marcadores de sequência',
    rule: 'Para contar etapas em ordem: d\'abord (primeiro), ensuite (depois), puis (em seguida), après (depois), enfin / finalement (por fim). Começar cada frase com um marcador deixa o texto claro, mesmo com frases simples.',
    examples: [
      { fr: 'D\'abord, je prends une douche.', pt: 'Primeiro, tomo banho.' },
      { fr: 'Ensuite, je prends le petit-déjeuner.', pt: 'Depois, tomo café da manhã.' },
      { fr: 'Enfin, je pars au travail.', pt: 'Por fim, saio para o trabalho.' }
    ],
    exercises: [
      ex('Complete com o marcador adequado.', '___, je me lève. Ensuite, je m\'habille.', 'D\'abord', 'D\'abord, je me lève.'),
      ex('Complete com o marcador adequado.', 'D\'abord, je lis l\'e-mail. ___, je réponds.', 'Ensuite', 'Puis', 'Après', 'Ensuite, je réponds.'),
      ex('Complete com o marcador adequado.', '… et ___, je vais au lit.', 'enfin', 'finalement'),
      ex('Ordene a frase.', 'ensuite / je / le métro / prends', 'Ensuite, je prends le métro.', 'Ensuite je prends le métro.'),
      ex('Ordene a frase.', 'enfin / arrive / au bureau / j\'', 'Enfin, j\'arrive au bureau.', 'Enfin j\'arrive au bureau.'),
      ex('Traduza para o francês.', 'Primeiro, eu estudo; depois, eu trabalho.', 'D\'abord, j\'étudie ; ensuite, je travaille.', 'D\'abord, j\'étudie, ensuite, je travaille.', 'D\'abord j\'étudie, ensuite je travaille.')
    ],
    prompts: [
      { fr: 'Votre matin en étapes.', pt: 'Seu início de manhã em etapas (d\'abord, ensuite, puis, enfin).' },
      { fr: 'Une recette simple de votre pays.', pt: 'Uma receita simples brasileira, passo a passo.' },
      { fr: 'Comment préparer une entrevue d\'emploi.', pt: 'Como se preparar para uma entrevista de emprego.' },
      { fr: 'Comment aller de l\'aéroport à votre maison.', pt: 'Explique o caminho do aeroporto até sua casa.' }
    ],
    weekly: { fr: 'Expliquez les étapes de votre plan pour partir au Canada.', pt: 'Explique as etapas do seu plano para ir ao Canadá.' }
  },
  {
    id: 'u13',
    stage: 2,
    title: 'Futuro próximo: aller + infinitivo',
    focus: 'futur proche',
    rule: 'Para planos e futuro próximo: aller no presente + verbo no infinitivo. "Je vais travailler demain." Na negativa, ne… pas envolve aller: "Je ne vais pas travailler". Marcadores: demain, ce soir, la semaine prochaine, l\'année prochaine, bientôt.',
    examples: [
      { fr: 'Je vais passer le TCF en mars.', pt: 'Vou fazer o TCF em março.' },
      { fr: 'Nous allons déménager l\'année prochaine.', pt: 'Vamos nos mudar no ano que vem.' },
      { fr: 'Elle ne va pas venir ce soir.', pt: 'Ela não vai vir hoje à noite.' }
    ],
    exercises: [
      ex('Passe para o futuro próximo.', 'Je travaille demain.', 'Je vais travailler demain.'),
      ex('Passe para o futuro próximo.', 'Nous visitons Québec.', 'Nous allons visiter Québec.'),
      ex('Passe para o futuro próximo.', 'Ils prennent l\'avion.', 'Ils vont prendre l\'avion.'),
      ex('Passe para a negativa.', 'Tu vas sortir ce soir.', 'Tu ne vas pas sortir ce soir.'),
      ex('Corrija o erro.', 'Je vais à étudier ce soir.', 'Je vais étudier ce soir.'),
      ex('Traduza para o francês.', 'Vamos morar no Canadá no ano que vem.', 'Nous allons habiter au Canada l\'année prochaine.', 'Nous allons vivre au Canada l\'année prochaine.', 'On va habiter au Canada l\'année prochaine.')
    ],
    prompts: [
      { fr: 'Vos projets pour le week-end.', pt: 'Seus planos para o fim de semana.' },
      { fr: 'Ce que vous allez faire pendant votre première semaine au Canada.', pt: 'O que você vai fazer na primeira semana no Canadá.' },
      { fr: 'Vos objectifs de français pour ce mois-ci.', pt: 'Suas metas de francês para este mês.' },
      { fr: 'Les prochaines vacances.', pt: 'Suas próximas férias: onde, com quem, o que vai fazer.' }
    ],
    weekly: { fr: 'Écrivez votre plan pour la prochaine année.', pt: 'Escreva seu plano para o próximo ano (estudo, trabalho, imigração).' }
  },
  {
    id: 'u14',
    stage: 2,
    title: 'Passé composé com avoir',
    focus: 'passé composé (auxiliar avoir)',
    rule: 'Para ações terminadas no passado: avoir no presente + particípio. Verbos em -er: -é (parler → parlé). Irregulares comuns: faire → fait, prendre → pris, voir → vu, avoir → eu, être → été, boire → bu, lire → lu. "Hier, j\'ai travaillé et j\'ai vu un film."',
    examples: [
      { fr: 'Hier, j\'ai mangé une poutine.', pt: 'Ontem comi uma poutine.' },
      { fr: 'Nous avons fait une promenade.', pt: 'Fizemos um passeio.' },
      { fr: 'Elle a pris le train pour Ottawa.', pt: 'Ela pegou o trem para Ottawa.' }
    ],
    exercises: [
      ex('Passe para o passé composé.', 'Je parle avec mon chef.', 'J\'ai parlé avec mon chef.'),
      ex('Passe para o passé composé.', 'Nous faisons les courses.', 'Nous avons fait les courses.'),
      ex('Passe para o passé composé.', 'Tu prends ton café ?', 'Tu as pris ton café ?'),
      ex('Passe para o passé composé.', 'Ils voient un match.', 'Ils ont vu un match.'),
      ex('Corrija o erro.', 'Hier, j\'ai prendu le bus.', 'Hier, j\'ai pris le bus.'),
      ex('Traduza para o francês.', 'Ontem eu li um livro em francês.', 'Hier, j\'ai lu un livre en français.', 'Hier j\'ai lu un livre en français.')
    ],
    prompts: [
      { fr: 'Qu\'est-ce que vous avez fait hier ?', pt: 'O que você fez ontem? (5 ações)' },
      { fr: 'Votre dernier week-end.', pt: 'Seu último fim de semana.' },
      { fr: 'Un bon repas que vous avez mangé récemment.', pt: 'Uma refeição boa que você comeu recentemente.' },
      { fr: 'Un film ou une série que vous avez vu.', pt: 'Um filme ou série que você viu: o que aconteceu?' }
    ],
    weekly: { fr: 'Racontez une journée spéciale de votre vie.', pt: 'Conte um dia especial da sua vida (passé composé).' }
  },
  {
    id: 'u15',
    stage: 2,
    title: 'Passé composé com être',
    focus: 'passé composé (auxiliar être) e concordância',
    rule: 'Verbos de movimento e mudança de estado usam être: aller, venir, arriver, partir, entrer, sortir, monter, descendre, naître, mourir, rester, tomber, retourner, devenir. O particípio concorda com o sujeito: "Elle est allée", "Nous sommes arrivés", "Elles sont parties".',
    examples: [
      { fr: 'Je suis arrivé à Montréal en mai.', pt: 'Cheguei a Montreal em maio.' },
      { fr: 'Elle est née à Recife.', pt: 'Ela nasceu em Recife.' },
      { fr: 'Nous sommes restés à la maison.', pt: 'Ficamos em casa.' }
    ],
    exercises: [
      ex('Passe para o passé composé.', 'Elle va au Québec.', 'Elle est allée au Québec.'),
      ex('Passe para o passé composé.', 'Nous partons à 8 heures.', 'Nous sommes partis à 8 heures.', 'Nous sommes parties à 8 heures.'),
      ex('Passe para o passé composé.', 'Ils arrivent en retard.', 'Ils sont arrivés en retard.'),
      ex('Passe para o passé composé.', 'Je reste chez moi.', 'Je suis resté chez moi.', 'Je suis restée chez moi.'),
      ex('Corrija o erro.', 'Elle a allé au cinéma.', 'Elle est allée au cinéma.'),
      ex('Traduza para o francês.', 'Nós chegamos ontem à noite.', 'Nous sommes arrivés hier soir.', 'Nous sommes arrivées hier soir.', 'On est arrivés hier soir.')
    ],
    prompts: [
      { fr: 'Votre dernier voyage : départ, arrivée, retour.', pt: 'Sua última viagem: quando saiu, chegou, voltou.' },
      { fr: 'Où êtes-vous allé la semaine dernière ?', pt: 'Aonde você foi na semana passada?' },
      { fr: 'Votre biographie courte : naissance, études, déménagements.', pt: 'Sua biografia curta: onde nasceu, estudou, morou.' },
      { fr: 'Une sortie avec des amis.', pt: 'Um passeio com amigos: aonde foram, a que horas voltaram.' }
    ],
    weekly: { fr: 'Racontez un voyage inoubliable (avoir et être).', pt: 'Conte uma viagem inesquecível usando avoir e être.' }
  },
  {
    id: 'u16',
    stage: 2,
    title: 'Verbos pronominais e negação no passado',
    focus: 'se lever, s\'habiller… e ne… pas no passé composé',
    rule: 'Verbos pronominais (se lever, se réveiller, s\'habiller) levam pronome: je me lève, tu te lèves, il se lève, nous nous levons. No passé composé usam être: "Je me suis levé à 6 heures". Na negativa, ne… pas envolve o auxiliar: "Je n\'ai pas mangé", "Elle ne s\'est pas réveillée".',
    examples: [
      { fr: 'Je me réveille à six heures.', pt: 'Acordo às seis horas.' },
      { fr: 'Elle s\'est habillée rapidement.', pt: 'Ela se vestiu rapidamente.' },
      { fr: 'Je n\'ai pas fini mon travail.', pt: 'Não terminei meu trabalho.' }
    ],
    exercises: [
      ex('Conjugue no presente.', 'Nous (se coucher) tard.', 'Nous nous couchons tard.'),
      ex('Passe para o passé composé.', 'Je me lève tôt.', 'Je me suis levé tôt.', 'Je me suis levée tôt.'),
      ex('Passe para o passé composé.', 'Elle se repose.', 'Elle s\'est reposée.'),
      ex('Passe para a negativa.', 'J\'ai compris la question.', 'Je n\'ai pas compris la question.'),
      ex('Passe para a negativa.', 'Ils sont venus.', 'Ils ne sont pas venus.'),
      ex('Traduza para o francês.', 'Eu não acordei cedo hoje.', 'Je ne me suis pas réveillé tôt aujourd\'hui.', 'Je ne me suis pas réveillée tôt aujourd\'hui.')
    ],
    prompts: [
      { fr: 'Votre routine du matin (se réveiller, se lever, s\'habiller).', pt: 'Sua rotina da manhã com verbos pronominais.' },
      { fr: 'Hier matin : ce que vous avez fait et pas fait.', pt: 'Ontem de manhã: o que fez e o que não fez.' },
      { fr: 'Un jour où rien ne s\'est passé comme prévu.', pt: 'Um dia em que nada saiu como planejado.' },
      { fr: 'Comment vous vous détendez après le travail.', pt: 'Como você relaxa depois do trabalho (se reposer, se promener…).' }
    ],
    weekly: { fr: 'Racontez une journée difficile, du réveil au coucher.', pt: 'Conte um dia difícil, do despertar até deitar.' }
  },
  {
    id: 'u17',
    stage: 2,
    title: 'Pronomes le, la, les',
    focus: 'pronomes complemento direto',
    rule: 'Para não repetir o objeto direto: le (o), la (a), l\' (antes de vogal), les (os/as). O pronome vem antes do verbo: "Je vois Marie" → "Je la vois". Com infinitivo, antes do infinitivo: "Je vais le faire". No passado, antes do auxiliar: "Je l\'ai vu".',
    examples: [
      { fr: 'Le français ? Je l\'étudie tous les jours.', pt: 'O francês? Estudo-o todos os dias.' },
      { fr: 'Ces livres, je les lis le soir.', pt: 'Esses livros, eu leio à noite.' },
      { fr: 'Le rapport ? Je vais le finir demain.', pt: 'O relatório? Vou terminá-lo amanhã.' }
    ],
    exercises: [
      ex('Substitua o complemento por le, la, l\' ou les.', 'Je regarde la télé.', 'Je la regarde.'),
      ex('Substitua o complemento por le, la, l\' ou les.', 'Nous aimons ce quartier.', 'Nous l\'aimons.'),
      ex('Substitua o complemento por le, la, l\' ou les.', 'Tu prends les clés ?', 'Tu les prends ?'),
      ex('Substitua o complemento por le, la, l\' ou les.', 'Je vais appeler mon père.', 'Je vais l\'appeler.'),
      ex('Corrija o erro.', 'Je vois la tous les jours.', 'Je la vois tous les jours.'),
      ex('Traduza para o francês.', 'O e-mail? Eu o escrevo agora.', 'L\'e-mail ? Je l\'écris maintenant.', 'Le courriel ? Je l\'écris maintenant.')
    ],
    prompts: [
      { fr: 'Vos objets préférés et ce que vous en faites (je le/la/les…).', pt: 'Seus objetos favoritos e o que faz com eles, usando le/la/les.' },
      { fr: 'Les personnes que vous voyez souvent.', pt: 'As pessoas que você vê com frequência (je le vois, je les appelle…).' },
      { fr: 'Votre série préférée : pourquoi vous la regardez.', pt: 'Sua série favorita: por que você a assiste.' },
      { fr: 'Les tâches de la maison : qui les fait ?', pt: 'As tarefas de casa: quem faz cada uma?' }
    ],
    weekly: { fr: 'Décrivez vos habitudes d\'étude du français sans répéter les mots (pronoms).', pt: 'Descreva como você estuda francês, usando pronomes para não repetir palavras.' }
  },
  {
    id: 'u18',
    stage: 2,
    title: 'Pronomes lui, leur',
    focus: 'pronomes complemento indireto',
    rule: 'Para pessoas introduzidas por à: lui (a ele/ela), leur (a eles/elas). "Je parle à Paul" → "Je lui parle". "J\'écris à mes parents" → "Je leur écris". Verbos comuns: parler à, téléphoner à, écrire à, donner à, demander à, répondre à.',
    examples: [
      { fr: 'Je téléphone à ma mère → Je lui téléphone.', pt: 'Telefono para minha mãe → Telefono para ela.' },
      { fr: 'Nous leur envoyons des photos.', pt: 'Mandamos fotos para eles.' },
      { fr: 'Je vais lui répondre demain.', pt: 'Vou responder a ele amanhã.' }
    ],
    exercises: [
      ex('Substitua por lui ou leur.', 'Je parle à mon collègue.', 'Je lui parle.'),
      ex('Substitua por lui ou leur.', 'Elle écrit à ses amis.', 'Elle leur écrit.'),
      ex('Substitua por lui ou leur.', 'Nous donnons un cadeau à Julie.', 'Nous lui donnons un cadeau.'),
      ex('Substitua por lui ou leur.', 'Tu vas répondre au client ?', 'Tu vas lui répondre ?'),
      ex('Corrija o erro.', 'Je le téléphone ce soir. (à Marc)', 'Je lui téléphone ce soir.'),
      ex('Traduza para o francês.', 'Eu escrevo para eles toda semana.', 'Je leur écris toutes les semaines.', 'Je leur écris chaque semaine.')
    ],
    prompts: [
      { fr: 'Comment vous gardez le contact avec votre famille.', pt: 'Como você mantém contato com sua família (je leur téléphone…).' },
      { fr: 'Les cadeaux que vous offrez à vos proches.', pt: 'Os presentes que você dá para as pessoas próximas.' },
      { fr: 'Vous aidez un collègue : ce que vous lui dites.', pt: 'Você ajuda um colega: o que você diz a ele.' },
      { fr: 'Un client difficile : comment vous lui répondez.', pt: 'Um cliente difícil: como você responde a ele.' }
    ],
    weekly: { fr: 'Racontez une fête d\'anniversaire : invitations, cadeaux, messages.', pt: 'Conte uma festa de aniversário: convites, presentes, mensagens (le/la/lui/leur).' }
  },
  {
    id: 'u19',
    stage: 2,
    title: 'Os pronomes y e en',
    focus: 'y (lugar) e en (quantidade / de)',
    rule: 'Y substitui um lugar (à, en, dans…): "Je vais à Ottawa" → "J\'y vais". En substitui de + coisa ou uma quantidade: "Je bois du café" → "J\'en bois"; "J\'ai deux enfants" → "J\'en ai deux". Ambos vêm antes do verbo.',
    examples: [
      { fr: 'Montréal ? J\'y vais en juillet.', pt: 'Montreal? Vou lá em julho.' },
      { fr: 'Du café ? J\'en bois trois par jour.', pt: 'Café? Tomo três por dia.' },
      { fr: 'Des amis au Canada ? J\'en ai quelques-uns.', pt: 'Amigos no Canadá? Tenho alguns.' }
    ],
    exercises: [
      ex('Substitua por y.', 'Je vais au bureau.', 'J\'y vais.'),
      ex('Substitua por y.', 'Elle habite à Moncton depuis 2020.', 'Elle y habite depuis 2020.'),
      ex('Substitua por en.', 'Je mange des fruits.', 'J\'en mange.'),
      ex('Substitua por en.', 'Nous avons trois chats.', 'Nous en avons trois.'),
      ex('Corrija o erro.', 'Du pain ? Je le veux un peu.', 'Du pain ? J\'en veux un peu.'),
      ex('Traduza para o francês.', 'O Canadá? Eu quero ir para lá.', 'Le Canada ? Je veux y aller.')
    ],
    prompts: [
      { fr: 'Les lieux où vous allez souvent (j\'y vais…).', pt: 'Os lugares aonde você vai com frequência (j\'y vais…).' },
      { fr: 'Vos habitudes alimentaires (j\'en mange, je n\'en bois pas…).', pt: 'Seus hábitos alimentares usando en.' },
      { fr: 'Une ville que vous connaissez bien.', pt: 'Uma cidade que você conhece bem: por que você vai lá.' },
      { fr: 'Vos collections ou vos objets en quantité.', pt: 'O que você tem em quantidade (livros, camisetas…).' }
    ],
    weekly: { fr: 'Décrivez votre ville préférée et ce que vous y faites.', pt: 'Descreva sua cidade favorita e o que você faz lá.' }
  },
  {
    id: 'u20',
    stage: 2,
    title: 'Comparar: plus, moins, aussi',
    focus: 'comparativo e superlativo',
    rule: 'Comparativo: plus + adjetivo + que (mais… que), moins… que, aussi… que. Bon → meilleur (não "plus bon"); bien → mieux. Superlativo: le/la/les plus + adjetivo: "la ville la plus froide". Com substantivos: plus de / moins de / autant de.',
    examples: [
      { fr: 'Toronto est plus grande que Montréal.', pt: 'Toronto é maior que Montreal.' },
      { fr: 'Le café ici est meilleur qu\'au bureau.', pt: 'O café aqui é melhor que no escritório.' },
      { fr: 'C\'est la saison la plus froide de l\'année.', pt: 'É a estação mais fria do ano.' }
    ],
    exercises: [
      ex('Compare com plus… que.', 'Ottawa / Halifax / grande', 'Ottawa est plus grande que Halifax.'),
      ex('Compare com moins… que.', 'le bus / le métro / rapide', 'Le bus est moins rapide que le métro.'),
      ex('Compare com aussi… que.', 'mon frère / moi / grand', 'Mon frère est aussi grand que moi.'),
      ex('Corrija o erro.', 'Ce restaurant est plus bon.', 'Ce restaurant est meilleur.'),
      ex('Faça o superlativo.', 'C\'est le mois (froid) de l\'année.', 'C\'est le mois le plus froid de l\'année.'),
      ex('Traduza para o francês.', 'Eu falo inglês melhor que francês.', 'Je parle anglais mieux que français.', 'Je parle mieux anglais que français.', 'Je parle mieux l\'anglais que le français.')
    ],
    prompts: [
      { fr: 'Comparez deux villes que vous connaissez.', pt: 'Compare duas cidades que você conhece.' },
      { fr: 'Comparez l\'été au Brésil et l\'hiver au Canada.', pt: 'Compare o verão no Brasil com o inverno no Canadá.' },
      { fr: 'Votre meilleur souvenir de l\'année.', pt: 'A melhor lembrança do seu ano (superlativo).' },
      { fr: 'Comparez deux métiers.', pt: 'Compare duas profissões: salário, horário, estresse.' }
    ],
    weekly: { fr: 'Comparez trois provinces canadiennes où vous aimeriez vivre.', pt: 'Compare três províncias canadenses onde você gostaria de morar.' }
  },
  {
    id: 'u21',
    stage: 2,
    title: 'Mensagens informais (SMS, chat)',
    focus: 'registro informal e fórmulas de mensagem',
    rule: 'Com amigos: tutoiement (tu), abertura "Salut !", "Coucou !", fechamento "À plus !", "Bisous", "À bientôt". Escreva frases completas mesmo informais: o TCF avalia a correção. Para combinar algo: "Tu es libre samedi ?", "On se retrouve à…", "Ça te dit de… ?".',
    examples: [
      { fr: 'Salut Julie ! Tu es libre samedi soir ?', pt: 'Oi, Julie! Você está livre sábado à noite?' },
      { fr: 'Ça te dit d\'aller au cinéma ?', pt: 'Topa ir ao cinema?' },
      { fr: 'On se retrouve devant la gare à 19 h. À plus !', pt: 'A gente se encontra em frente à estação às 19h. Até mais!' }
    ],
    exercises: [
      ex('Passe para o registro informal (tu).', 'Êtes-vous disponible demain ?', 'Tu es disponible demain ?', 'Es-tu disponible demain ?', 'Tu es dispo demain ?'),
      ex('Complete a proposta.', 'Ça te ___ d\'aller au parc ?', 'dit', 'Ça te dit d\'aller au parc ?'),
      ex('Complete o encontro.', 'On se ___ au café à 10 h ?', 'retrouve', 'voit', 'On se retrouve au café à 10 h ?'),
      ex('Corrija o erro.', 'Salut ! Vous viens ce soir ?', 'Salut ! Tu viens ce soir ?'),
      ex('Escreva uma despedida informal.', '(despedida informal)', 'À plus !', 'À bientôt !', 'À plus tard !', 'Bisous !', 'À demain !'),
      ex('Traduza para o francês.', 'Você topa jantar comigo sexta?', 'Ça te dit de dîner avec moi vendredi ?', 'Tu veux dîner avec moi vendredi ?', 'Ça te dit de souper avec moi vendredi ?')
    ],
    prompts: [
      { fr: 'Invitez un ami à regarder un match.', pt: 'Convide um amigo para assistir a um jogo (SMS).' },
      { fr: 'Annulez un rendez-vous avec une amie et proposez une autre date.', pt: 'Desmarque um encontro com uma amiga e proponha outra data.' },
      { fr: 'Demandez un service à un voisin.', pt: 'Peça um favor a um vizinho (informal).' },
      { fr: 'Racontez une bonne nouvelle à un ami.', pt: 'Conte uma boa notícia a um amigo.' }
    ],
    weekly: { fr: 'Écrivez un message à un ami pour organiser une sortie (60 mots).', pt: 'Escreva uma mensagem a um amigo organizando um passeio: dia, hora, lugar, o que levar.' }
  },
  {
    id: 'u22',
    stage: 2,
    title: 'Vouloir, pouvoir, devoir: convidar e responder',
    focus: 'vouloir, pouvoir, devoir + infinitivo',
    rule: 'Vouloir (je veux, tu veux, il veut, nous voulons, vous voulez, ils veulent), pouvoir (je peux… ils peuvent) e devoir (je dois… ils doivent) + infinitivo. Para aceitar: "Avec plaisir !", "Volontiers !". Para recusar com educação: "Désolé, je ne peux pas, je dois travailler."',
    examples: [
      { fr: 'Tu veux venir dîner samedi ?', pt: 'Você quer vir jantar no sábado?' },
      { fr: 'Désolé, je ne peux pas, je dois travailler.', pt: 'Desculpe, não posso, tenho que trabalhar.' },
      { fr: 'Avec plaisir ! Je peux apporter un dessert.', pt: 'Com prazer! Posso levar uma sobremesa.' }
    ],
    exercises: [
      ex('Conjugue o verbo entre parênteses.', 'Nous (vouloir) visiter Québec.', 'Nous voulons visiter Québec.'),
      ex('Conjugue o verbo entre parênteses.', 'Ils ne (pouvoir) pas venir.', 'Ils ne peuvent pas venir.'),
      ex('Conjugue o verbo entre parênteses.', 'Vous (devoir) remplir ce formulaire.', 'Vous devez remplir ce formulaire.'),
      ex('Corrija o erro.', 'Je peux de venir demain.', 'Je peux venir demain.'),
      ex('Recuse com educação usando devoir.', 'Tu viens au cinéma ce soir ? (travailler)', 'Désolé, je ne peux pas, je dois travailler.', 'Désolée, je ne peux pas, je dois travailler.'),
      ex('Traduza para o francês.', 'Vocês querem jantar conosco?', 'Vous voulez dîner avec nous ?', 'Voulez-vous dîner avec nous ?', 'Vous voulez souper avec nous ?')
    ],
    prompts: [
      { fr: 'Invitez vos collègues à une fête d\'adieu.', pt: 'Convide seus colegas para uma festa de despedida.' },
      { fr: 'Acceptez une invitation et proposez votre aide.', pt: 'Aceite um convite e ofereça ajuda.' },
      { fr: 'Refusez une invitation et expliquez pourquoi.', pt: 'Recuse um convite e explique por quê.' },
      { fr: 'Ce que vous devez faire avant de partir au Canada.', pt: 'O que você precisa fazer antes de ir ao Canadá (je dois…).' }
    ],
    weekly: { fr: 'Écrivez un courriel informel pour inviter un ami à passer une semaine chez vous (70 mots).', pt: 'Escreva um e-mail informal convidando um amigo para passar uma semana na sua casa.' }
  },

  /* ===================== ETAPA 3 — O PARÁGRAFO (B1) ===================== */
  {
    id: 'u23',
    stage: 3,
    title: 'Imparfait: descrever e contar hábitos',
    focus: 'imparfait',
    rule: 'O imparfait descreve o passado (cenário, sentimentos, idade, tempo) e hábitos. Forme a partir de "nous" no presente, sem -ons, + -ais, -ais, -ait, -ions, -iez, -aient: nous parlons → je parlais. Exceção: être → j\'étais. "Quand j\'étais petit, j\'habitais à Belém."',
    examples: [
      { fr: 'Quand j\'étais enfant, je jouais au football tous les jours.', pt: 'Quando eu era criança, jogava futebol todos os dias.' },
      { fr: 'Il faisait chaud et la plage était pleine.', pt: 'Fazia calor e a praia estava cheia.' },
      { fr: 'Nous habitions dans une petite maison.', pt: 'Morávamos numa casinha.' }
    ],
    exercises: [
      ex('Conjugue no imparfait.', 'Je (habiter) à Salvador.', 'J\'habitais à Salvador.'),
      ex('Conjugue no imparfait.', 'Nous (aller) à la plage le dimanche.', 'Nous allions à la plage le dimanche.'),
      ex('Conjugue no imparfait.', 'Il (être) très timide.', 'Il était très timide.'),
      ex('Conjugue no imparfait.', 'Vous (faire) du sport ?', 'Vous faisiez du sport ?'),
      ex('Corrija o erro.', 'Quand j\'ai été petit, j\'aimais les dessins animés.', 'Quand j\'étais petit, j\'aimais les dessins animés.', 'Quand j\'étais petite, j\'aimais les dessins animés.'),
      ex('Traduza para o francês.', 'Antigamente eu trabalhava no centro.', 'Avant, je travaillais au centre-ville.', 'Avant, je travaillais en ville.', 'Autrefois, je travaillais au centre-ville.')
    ],
    prompts: [
      { fr: 'Votre enfance : où vous habitiez, ce que vous faisiez.', pt: 'Sua infância: onde morava, o que fazia, como era.' },
      { fr: 'Votre école primaire.', pt: 'Como era sua escola quando criança.' },
      { fr: 'La vie de vos grands-parents quand ils étaient jeunes.', pt: 'Como era a vida dos seus avós quando eram jovens.' },
      { fr: 'Votre ville il y a 20 ans.', pt: 'Como era sua cidade há 20 anos.' }
    ],
    weekly: { fr: 'Décrivez les vacances de votre enfance (90 à 120 mots).', pt: 'Descreva as férias da sua infância: lugar, pessoas, hábitos, sensações.' }
  },
  {
    id: 'u24',
    stage: 3,
    title: 'Imparfait × passé composé',
    focus: 'combinar imparfait e passé composé',
    rule: 'O imparfait é o cenário ou a ação em andamento; o passé composé, o acontecimento pontual que interrompe ou avança a história. "Je dormais (cenário) quand le téléphone a sonné (acontecimento)." Pergunte-se: é descrição/hábito (imparfait) ou ação concluída (passé composé)?',
    examples: [
      { fr: 'Il neigeait quand je suis arrivé à Québec.', pt: 'Estava nevando quando cheguei a Quebec.' },
      { fr: 'Je lisais tranquillement, et soudain l\'alarme a sonné.', pt: 'Eu lia tranquilamente e, de repente, o alarme tocou.' },
      { fr: 'Comme j\'étais fatigué, je suis rentré tôt.', pt: 'Como estava cansado, voltei cedo.' }
    ],
    exercises: [
      ex('Conjugue: imparfait ou passé composé?', 'Je (regarder) la télé quand tu (appeler).', 'Je regardais la télé quand tu as appelé.'),
      ex('Conjugue: imparfait ou passé composé?', 'Il (pleuvoir), donc nous (rester) à la maison.', 'Il pleuvait, donc nous sommes restés à la maison.', 'Il pleuvait, donc nous sommes restées à la maison.'),
      ex('Conjugue: imparfait ou passé composé?', 'Hier, elle (perdre) ses clés.', 'Hier, elle a perdu ses clés.'),
      ex('Conjugue: imparfait ou passé composé?', 'Quand j\'(avoir) 10 ans, je (déménager) à Brasília.', 'Quand j\'avais 10 ans, j\'ai déménagé à Brasília.'),
      ex('Corrija o erro.', 'Je marchais dans la rue quand je voyais un accident.', 'Je marchais dans la rue quand j\'ai vu un accident.'),
      ex('Traduza para o francês.', 'Fazia frio quando saímos.', 'Il faisait froid quand nous sommes sortis.', 'Il faisait froid quand nous sommes sorties.', 'Il faisait froid quand on est sortis.')
    ],
    prompts: [
      { fr: 'Racontez une surprise : ce que vous faisiez quand c\'est arrivé.', pt: 'Conte uma surpresa: o que você fazia quando aconteceu.' },
      { fr: 'Votre premier jour de travail.', pt: 'Seu primeiro dia de trabalho: como era o lugar, o que aconteceu.' },
      { fr: 'Un petit accident ou incident.', pt: 'Um pequeno acidente ou contratempo.' },
      { fr: 'Une rencontre importante.', pt: 'Um encontro que mudou algo na sua vida.' }
    ],
    weekly: { fr: 'Racontez une histoire qui commence par « C\'était un soir d\'hiver… » (120 mots).', pt: 'Conte uma história que começa com "Era uma noite de inverno…", misturando imparfait e passé composé.' }
  },
  {
    id: 'u25',
    stage: 3,
    title: 'Relativos qui e que',
    focus: 'pronomes relativos qui e que',
    rule: 'Qui substitui o sujeito: "J\'ai un ami qui habite à Ottawa" (o amigo mora). Que substitui o objeto direto: "Le livre que je lis est génial" (eu leio o livro). Que vira qu\' antes de vogal; qui nunca muda. Eles evitam frases curtas e repetitivas.',
    examples: [
      { fr: 'C\'est une ville qui me plaît beaucoup.', pt: 'É uma cidade que me agrada muito.' },
      { fr: 'Le travail que je cherche est à Moncton.', pt: 'O trabalho que procuro é em Moncton.' },
      { fr: 'La collègue qu\'on a rencontrée est québécoise.', pt: 'A colega que conhecemos é quebequense.' }
    ],
    exercises: [
      ex('Junte com qui.', 'J\'ai une voisine. Elle parle cinq langues.', 'J\'ai une voisine qui parle cinq langues.'),
      ex('Junte com que.', 'Voici le film. Je préfère ce film.', 'Voici le film que je préfère.'),
      ex('Complete com qui ou que.', 'L\'entreprise ___ m\'intéresse est à Halifax.', 'qui', 'L\'entreprise qui m\'intéresse est à Halifax.'),
      ex('Complete com qui ou que.', 'Les cours ___ je suis sont en ligne.', 'que', 'Les cours que je suis sont en ligne.'),
      ex('Corrija o erro.', 'C\'est le livre qui j\'ai lu.', 'C\'est le livre que j\'ai lu.'),
      ex('Traduza para o francês.', 'Tenho um amigo que trabalha em Toronto.', 'J\'ai un ami qui travaille à Toronto.')
    ],
    prompts: [
      { fr: 'Décrivez des personnes importantes pour vous (qui/que).', pt: 'Descreva pessoas importantes para você usando qui e que.' },
      { fr: 'Le logement que vous cherchez au Canada.', pt: 'A moradia que você procura no Canadá.' },
      { fr: 'Un objet que vous gardez depuis longtemps.', pt: 'Um objeto que você guarda há muito tempo.' },
      { fr: 'Le travail qui vous rendrait heureux.', pt: 'O trabalho que te deixaria feliz.' }
    ],
    weekly: { fr: 'Présentez votre ville à un étranger en utilisant qui et que (120 mots).', pt: 'Apresente sua cidade a um estrangeiro, usando qui e que.' }
  },
  {
    id: 'u26',
    stage: 3,
    title: 'Relativos où e dont',
    focus: 'pronomes relativos où e dont',
    rule: 'Où indica lugar ou tempo: "la ville où je suis né", "le jour où je suis arrivé". Dont substitui um complemento com de: "Le livre dont je parle" (parler de), "l\'ami dont je t\'ai parlé", "une ville dont je rêve" (rêver de).',
    examples: [
      { fr: 'C\'est le quartier où j\'ai grandi.', pt: 'É o bairro onde cresci.' },
      { fr: 'Le jour où j\'ai reçu mon visa, j\'ai pleuré.', pt: 'No dia em que recebi meu visto, chorei.' },
      { fr: 'C\'est le poste dont je rêve.', pt: 'É o cargo com que sonho.' }
    ],
    exercises: [
      ex('Junte com où.', 'Voici le café. Je travaille dans ce café le matin.', 'Voici le café où je travaille le matin.'),
      ex('Junte com dont.', 'C\'est le collègue. Je t\'ai parlé de ce collègue.', 'C\'est le collègue dont je t\'ai parlé.'),
      ex('Complete com où ou dont.', 'La ville ___ je rêve, c\'est Vancouver.', 'dont', 'La ville dont je rêve, c\'est Vancouver.'),
      ex('Complete com où ou dont.', 'L\'année ___ je suis parti, il a beaucoup neigé.', 'où', 'L\'année où je suis parti, il a beaucoup neigé.'),
      ex('Corrija o erro.', 'C\'est le livre que j\'ai besoin.', 'C\'est le livre dont j\'ai besoin.'),
      ex('Traduza para o francês.', 'É a cidade onde eu nasci.', 'C\'est la ville où je suis né.', 'C\'est la ville où je suis née.')
    ],
    prompts: [
      { fr: 'Le lieu où vous vous sentez le mieux.', pt: 'O lugar onde você se sente melhor.' },
      { fr: 'Les choses dont vous avez besoin pour être heureux.', pt: 'As coisas de que você precisa para ser feliz.' },
      { fr: 'Le jour où tout a changé.', pt: 'O dia em que tudo mudou.' },
      { fr: 'Un projet dont vous êtes fier.', pt: 'Um projeto de que você se orgulha.' }
    ],
    weekly: { fr: 'Décrivez la maison où vous avez grandi et les souvenirs dont vous parlez encore (120 mots).', pt: 'Descreva a casa onde você cresceu e as lembranças de que ainda fala.' }
  },
  {
    id: 'u27',
    stage: 3,
    title: 'Futur simple',
    focus: 'futuro simples',
    rule: 'Futur simple: infinitivo + -ai, -as, -a, -ons, -ez, -ont (parler → je parlerai). Verbos em -re perdem o e: prendre → je prendrai. Radicais irregulares: être → ser-, avoir → aur-, aller → ir-, faire → fer-, pouvoir → pourr-, venir → viendr-, voir → verr-, vouloir → voudr-. Usado para previsões e promessas.',
    examples: [
      { fr: 'Dans cinq ans, je vivrai au Canada.', pt: 'Daqui a cinco anos, viverei no Canadá.' },
      { fr: 'Nous ferons le test en juin.', pt: 'Faremos a prova em junho.' },
      { fr: 'Je t\'appellerai quand j\'arriverai.', pt: 'Vou te ligar quando chegar.' }
    ],
    exercises: [
      ex('Conjugue no futur simple.', 'Je (travailler) à Ottawa.', 'Je travaillerai à Ottawa.'),
      ex('Conjugue no futur simple.', 'Nous (être) prêts.', 'Nous serons prêts.', 'Nous serons prêtes.'),
      ex('Conjugue no futur simple.', 'Ils (avoir) un appartement.', 'Ils auront un appartement.'),
      ex('Conjugue no futur simple.', 'Tu (aller) à Québec ?', 'Tu iras à Québec ?'),
      ex('Corrija o erro.', 'Quand je serai au Canada, je vais trouver un travail.', 'Quand je serai au Canada, je trouverai un travail.'),
      ex('Traduza para o francês.', 'Amanhã farei a prova.', 'Demain, je ferai l\'examen.', 'Demain, je ferai le test.', 'Demain je passerai l\'examen.')
    ],
    prompts: [
      { fr: 'Votre vie dans dix ans.', pt: 'Sua vida daqui a dez anos.' },
      { fr: 'Vos résolutions pour l\'année prochaine.', pt: 'Suas resoluções para o ano que vem.' },
      { fr: 'Comment sera le monde du travail en 2040 ?', pt: 'Como será o mundo do trabalho em 2040?' },
      { fr: 'Promesses à vous-même pour réussir le TCF.', pt: 'Promessas a si mesmo para passar no TCF.' }
    ],
    weekly: { fr: 'Imaginez votre première année au Canada, mois par mois (120 mots).', pt: 'Imagine seu primeiro ano no Canadá, mês a mês (futur simple).' }
  },
  {
    id: 'u28',
    stage: 3,
    title: 'Conditionnel: polidez e desejo',
    focus: 'condicional presente',
    rule: 'Conditionnel = radical do futuro + terminações do imparfait (-ais, -ais, -ait, -ions, -iez, -aient): je voudrais, je pourrais, j\'aimerais. Serve para pedir com educação ("Pourriez-vous m\'aider ?"), desejar ("J\'aimerais vivre à Halifax") e aconselhar ("Tu devrais dormir").',
    examples: [
      { fr: 'Je voudrais un rendez-vous, s\'il vous plaît.', pt: 'Eu gostaria de marcar um horário, por favor.' },
      { fr: 'Pourriez-vous m\'envoyer les documents ?', pt: 'O senhor poderia me enviar os documentos?' },
      { fr: 'Tu devrais pratiquer l\'oral tous les jours.', pt: 'Você deveria praticar a fala todos os dias.' }
    ],
    exercises: [
      ex('Passe para o conditionnel (mais educado).', 'Je veux un café.', 'Je voudrais un café.'),
      ex('Passe para o conditionnel (mais educado).', 'Pouvez-vous répéter ?', 'Pourriez-vous répéter ?'),
      ex('Conjugue no conditionnel.', 'Nous (aimer) visiter le Yukon.', 'Nous aimerions visiter le Yukon.'),
      ex('Dê um conselho com devoir no conditionnel.', 'Tu es fatigué. (dormir plus)', 'Tu devrais dormir plus.', 'Tu devrais dormir davantage.'),
      ex('Corrija o erro.', 'J\'aimerai bien vous rencontrer. (desejo, não futuro)', 'J\'aimerais bien vous rencontrer.'),
      ex('Traduza para o francês.', 'Eu gostaria de trabalhar em Moncton.', 'J\'aimerais travailler à Moncton.', 'Je voudrais travailler à Moncton.')
    ],
    prompts: [
      { fr: 'Demandez poliment des informations sur un cours de français.', pt: 'Peça com educação informações sobre um curso de francês.' },
      { fr: 'Vos rêves : ce que vous aimeriez faire.', pt: 'Seus sonhos: o que você gostaria de fazer.' },
      { fr: 'Donnez des conseils à un ami qui veut immigrer.', pt: 'Dê conselhos a um amigo que quer imigrar (tu devrais…).' },
      { fr: 'Votre travail idéal : où, comment, avec qui ?', pt: 'Seu trabalho ideal: onde seria, como seria, com quem.' }
    ],
    weekly: { fr: 'Écrivez à une école de langues pour demander des informations (120 mots).', pt: 'Escreva a uma escola de idiomas pedindo informações (horários, preço, nível), com o conditionnel de polidez.' }
  },
  {
    id: 'u29',
    stage: 3,
    title: 'Hipóteses com si',
    focus: 'si + présent / si + imparfait',
    rule: 'Hipótese provável: si + presente → futuro ou presente ("Si j\'ai le temps, je viendrai"). Hipótese irreal ou imaginada: si + imparfait → conditionnel ("Si j\'avais de l\'argent, je voyagerais"). Nunca use futuro ou conditionnel depois de si: "Si je serais" está errado.',
    examples: [
      { fr: 'S\'il fait beau demain, nous irons au parc.', pt: 'Se fizer tempo bom amanhã, iremos ao parque.' },
      { fr: 'Si je parlais mieux français, je postulerais à ce poste.', pt: 'Se eu falasse francês melhor, me candidataria a esse cargo.' },
      { fr: 'Si tu veux, je peux t\'aider.', pt: 'Se quiser, posso te ajudar.' }
    ],
    exercises: [
      ex('Complete (hipótese provável).', 'Si je (réussir) le TCF, je (demander) le visa.', 'Si je réussis le TCF, je demanderai le visa.'),
      ex('Complete (hipótese irreal).', 'Si j\'(avoir) plus de temps, je (lire) plus.', 'Si j\'avais plus de temps, je lirais plus.'),
      ex('Complete (hipótese irreal).', 'Si nous (habiter) à Vancouver, nous (faire) du ski.', 'Si nous habitions à Vancouver, nous ferions du ski.'),
      ex('Corrija o erro.', 'Si je serais riche, j\'achèterais une maison.', 'Si j\'étais riche, j\'achèterais une maison.'),
      ex('Corrija o erro.', 'Si tu viendras, je serai content.', 'Si tu viens, je serai content.', 'Si tu viens, je serai contente.'),
      ex('Traduza para o francês.', 'Se eu morasse no Canadá, falaria francês todos os dias.', 'Si j\'habitais au Canada, je parlerais français tous les jours.', 'Si je vivais au Canada, je parlerais français tous les jours.')
    ],
    prompts: [
      { fr: 'Si vous gagniez à la loterie…', pt: 'Se você ganhasse na loteria…' },
      { fr: 'Si vous pouviez changer une chose dans votre ville…', pt: 'Se pudesse mudar uma coisa na sua cidade…' },
      { fr: 'Si vous réussissez le TCF, qu\'est-ce que vous ferez ?', pt: 'Se você passar no TCF, o que vai fazer?' },
      { fr: 'Si vous étiez ministre de l\'Immigration…', pt: 'Se você fosse ministro da Imigração…' }
    ],
    weekly: { fr: 'Imaginez votre vie si vous habitiez déjà au Canada (120 mots).', pt: 'Imagine sua vida se já morasse no Canadá.' }
  },
  {
    id: 'u30',
    stage: 3,
    title: 'Organizar um parágrafo',
    focus: 'estrutura do parágrafo e conectores de organização',
    rule: 'Um bom parágrafo tem: frase de abertura com a ideia principal, 2 ou 3 frases de desenvolvimento e uma frase de fechamento. Conectores: tout d\'abord, de plus / en outre (além disso), par ailleurs, enfin, en conclusion / pour conclure. Um parágrafo = uma ideia.',
    examples: [
      { fr: 'Tout d\'abord, le Canada offre une bonne qualité de vie.', pt: 'Antes de tudo, o Canadá oferece boa qualidade de vida.' },
      { fr: 'De plus, le système de santé est public.', pt: 'Além disso, o sistema de saúde é público.' },
      { fr: 'En conclusion, c\'est un pays idéal pour une famille.', pt: 'Em conclusão, é um país ideal para uma família.' }
    ],
    exercises: [
      ex('Complete com um conector de adição.', 'Le loyer est raisonnable. ___, le quartier est calme.', 'De plus', 'En outre', 'Par ailleurs', 'De plus, le quartier est calme.'),
      ex('Complete com um conector de conclusão.', '___, je recommande cette ville.', 'En conclusion', 'Pour conclure', 'Bref', 'En conclusion, je recommande cette ville.'),
      ex('Complete com um conector de abertura.', '___, il faut parler des transports.', 'Tout d\'abord', 'D\'abord', 'Premièrement', 'Tout d\'abord, il faut parler des transports.'),
      ex('Ordene o parágrafo (escreva só a frase de abertura).', 'a) De plus, elle est sûre. b) Halifax est une ville agréable. c) En conclusion, j\'aimerais y vivre.', 'Halifax est une ville agréable.', 'b', 'b) Halifax est une ville agréable.'),
      ex('Corrija o erro.', 'En plus de ça, et aussi, le climat est doux.', 'De plus, le climat est doux.', 'En outre, le climat est doux.', 'Par ailleurs, le climat est doux.'),
      ex('Traduza para o francês.', 'Além disso, o transporte público é eficiente.', 'De plus, les transports en commun sont efficaces.', 'En outre, les transports en commun sont efficaces.', 'De plus, le transport en commun est efficace.')
    ],
    prompts: [
      { fr: 'Un paragraphe : les avantages d\'apprendre une langue.', pt: 'Um parágrafo: as vantagens de aprender uma língua.' },
      { fr: 'Un paragraphe : pourquoi le sport est important.', pt: 'Um parágrafo: por que o esporte é importante.' },
      { fr: 'Un paragraphe : votre ville idéale.', pt: 'Um parágrafo: sua cidade ideal.' },
      { fr: 'Un paragraphe : le télétravail.', pt: 'Um parágrafo sobre o trabalho remoto.' }
    ],
    weekly: { fr: 'Deux paragraphes : les avantages et les difficultés de l\'immigration (140 mots).', pt: 'Dois parágrafos: vantagens e dificuldades de imigrar.' }
  },
  {
    id: 'u31',
    stage: 3,
    title: 'Oposição: cependant, pourtant, alors que',
    focus: 'conectores de oposição',
    rule: 'Para contrastar: mais (mas), cependant / pourtant / toutefois (no entanto), en revanche / par contre (por outro lado), alors que / tandis que (enquanto, ao passo que). "Il fait froid, cependant les gens sont chaleureux." Cependant e toutefois são mais formais que mais.',
    examples: [
      { fr: 'Le climat est rude ; cependant, la vie y est agréable.', pt: 'O clima é rigoroso; no entanto, a vida lá é agradável.' },
      { fr: 'Mon frère adore l\'hiver, alors que moi, je le déteste.', pt: 'Meu irmão adora o inverno, enquanto eu detesto.' },
      { fr: 'Le loyer est cher. En revanche, le salaire est bon.', pt: 'O aluguel é caro. Por outro lado, o salário é bom.' }
    ],
    exercises: [
      ex('Junte com cependant.', 'Il a beaucoup étudié. Il n\'a pas réussi.', 'Il a beaucoup étudié ; cependant, il n\'a pas réussi.', 'Il a beaucoup étudié, cependant il n\'a pas réussi.', 'Il a beaucoup étudié. Cependant, il n\'a pas réussi.'),
      ex('Junte com alors que.', 'Je préfère la ville. Ma femme préfère la campagne.', 'Je préfère la ville, alors que ma femme préfère la campagne.'),
      ex('Complete com en revanche.', 'Le métro est rapide. ___, il est souvent plein.', 'En revanche', 'Par contre', 'En revanche, il est souvent plein.'),
      ex('Complete com pourtant.', 'Il fait -20 °C, ___ les enfants jouent dehors.', 'pourtant', 'Il fait -20 °C, pourtant les enfants jouent dehors.'),
      ex('Corrija o erro.', 'J\'aime Montréal, mais cependant il fait froid.', 'J\'aime Montréal, mais il fait froid.', 'J\'aime Montréal ; cependant, il fait froid.'),
      ex('Traduza para o francês.', 'O curso é caro; no entanto, é excelente.', 'Le cours est cher ; cependant, il est excellent.', 'Le cours est cher, cependant il est excellent.', 'Le cours est cher ; pourtant, il est excellent.')
    ],
    prompts: [
      { fr: 'Comparez la vie en ville et à la campagne (oppositions).', pt: 'Compare a vida na cidade e no campo usando oposições.' },
      { fr: 'Les deux côtés des réseaux sociaux.', pt: 'Os dois lados das redes sociais.' },
      { fr: 'Votre caractère : qualités et défauts.', pt: 'Seu jeito: qualidades e defeitos.' },
      { fr: 'Travailler dans une grande ou une petite entreprise.', pt: 'Trabalhar numa empresa grande ou pequena.' }
    ],
    weekly: { fr: 'Le Canada et le Brésil : points communs et différences (140 mots).', pt: 'Canadá e Brasil: pontos em comum e diferenças.' }
  },
  {
    id: 'u32',
    stage: 3,
    title: 'Consequência e finalidade',
    focus: 'donc, c\'est pourquoi, pour, afin de',
    rule: 'Consequência: donc, alors, c\'est pourquoi, par conséquent. Finalidade: pour + infinitivo, afin de + infinitivo (mais formal). "J\'étudie tous les jours afin de réussir le TCF." "Le coût de la vie augmente ; c\'est pourquoi beaucoup de jeunes partagent un appartement."',
    examples: [
      { fr: 'Je me lève tôt pour éviter les embouteillages.', pt: 'Acordo cedo para evitar o trânsito.' },
      { fr: 'Il parle trois langues ; c\'est pourquoi il a trouvé un poste rapidement.', pt: 'Ele fala três línguas; por isso encontrou um cargo rapidamente.' },
      { fr: 'Nous économisons afin d\'acheter une maison.', pt: 'Economizamos a fim de comprar uma casa.' }
    ],
    exercises: [
      ex('Junte com c\'est pourquoi.', 'Les loyers sont chers. Je partage un appartement.', 'Les loyers sont chers ; c\'est pourquoi je partage un appartement.', 'Les loyers sont chers, c\'est pourquoi je partage un appartement.'),
      ex('Junte com pour.', 'J\'étudie le soir. Je veux réussir le TCF.', 'J\'étudie le soir pour réussir le TCF.'),
      ex('Junte com afin de.', 'Elle économise. Elle veut voyager.', 'Elle économise afin de voyager.'),
      ex('Complete com donc ou pour.', 'Il neige beaucoup, ___ l\'école est fermée.', 'donc', 'Il neige beaucoup, donc l\'école est fermée.'),
      ex('Corrija o erro.', 'J\'apprends le français pour que travailler au Canada.', 'J\'apprends le français pour travailler au Canada.', 'J\'apprends le français afin de travailler au Canada.'),
      ex('Traduza para o francês.', 'Ela estuda muito para conseguir um bom emprego.', 'Elle étudie beaucoup pour trouver un bon emploi.', 'Elle étudie beaucoup pour trouver un bon travail.', 'Elle étudie beaucoup afin de trouver un bon emploi.')
    ],
    prompts: [
      { fr: 'Ce que vous faites pour améliorer votre français.', pt: 'O que você faz para melhorar seu francês (pour, afin de).' },
      { fr: 'Les conséquences du froid sur la vie quotidienne.', pt: 'As consequências do frio no dia a dia.' },
      { fr: 'Pourquoi les villes doivent investir dans les transports.', pt: 'Por que as cidades devem investir em transporte.' },
      { fr: 'Vos économies : pourquoi vous épargnez.', pt: 'Suas economias: para que você poupa.' }
    ],
    weekly: { fr: 'Le télétravail : causes, conséquences et objectifs (140 mots).', pt: 'O trabalho remoto: causas, consequências e objetivos.' }
  },
  {
    id: 'u33',
    stage: 3,
    title: 'Dar a sua opinião',
    focus: 'expressões de opinião',
    rule: 'Para opinar: je pense que, je crois que, je trouve que, à mon avis, selon moi, d\'après moi, il me semble que. Para concordar: je suis d\'accord avec… ; discordar: je ne suis pas d\'accord, je ne pense pas que (+ subjuntivo, etapa 4). Justifique sempre com parce que ou un exemple.',
    examples: [
      { fr: 'À mon avis, le français est indispensable au Nouveau-Brunswick.', pt: 'Na minha opinião, o francês é indispensável em New Brunswick.' },
      { fr: 'Je trouve que les transports sont trop chers.', pt: 'Acho que o transporte é caro demais.' },
      { fr: 'Je suis d\'accord avec cette idée, parce que…', pt: 'Concordo com essa ideia, porque…' }
    ],
    exercises: [
      ex('Reescreva começando com à mon avis.', 'Le sport est essentiel.', 'À mon avis, le sport est essentiel.'),
      ex('Reescreva com je trouve que.', 'Ce film est ennuyeux.', 'Je trouve que ce film est ennuyeux.'),
      ex('Complete.', 'Je ne suis pas ___ avec toi.', 'd\'accord', 'Je ne suis pas d\'accord avec toi.'),
      ex('Complete.', '___ moi, il faut réduire les impôts.', 'Selon', 'D\'après', 'Pour', 'Selon moi, il faut réduire les impôts.'),
      ex('Corrija o erro.', 'Je suis d\'accord avec que tu dis.', 'Je suis d\'accord avec ce que tu dis.'),
      ex('Traduza para o francês.', 'Na minha opinião, aprender francês é fundamental.', 'À mon avis, apprendre le français est fondamental.', 'À mon avis, apprendre le français est essentiel.', 'Selon moi, apprendre le français est fondamental.')
    ],
    prompts: [
      { fr: 'Les enfants doivent-ils avoir un téléphone ?', pt: 'Crianças devem ter celular? Dê sua opinião.' },
      { fr: 'Faut-il interdire les voitures au centre-ville ?', pt: 'Deve-se proibir carros no centro?' },
      { fr: 'Le télétravail est-il une bonne chose ?', pt: 'O trabalho remoto é algo bom?' },
      { fr: 'Les études universitaires sont-elles indispensables ?', pt: 'A faculdade é indispensável?' }
    ],
    weekly: { fr: 'Donnez votre opinion : « Il vaut mieux vivre dans une petite ville. » (140 mots)', pt: 'Opine: "É melhor morar numa cidade pequena." Use 2 argumentos e um exemplo.' }
  },
  {
    id: 'u34',
    stage: 3,
    title: 'O e-mail formal',
    focus: 'fórmulas do e-mail formal',
    rule: 'Abertura: "Madame, Monsieur," (desconhecido) ou "Madame Tremblay,". Primeira frase com o motivo: "Je vous écris afin de…", "Suite à votre annonce…". Use vous e o conditionnel de polidez. Fechamento: "Dans l\'attente de votre réponse, je vous prie d\'agréer, Madame, Monsieur, mes salutations distinguées." ou "Cordialement,".',
    examples: [
      { fr: 'Madame, Monsieur,', pt: 'Prezados senhores,' },
      { fr: 'Je vous écris afin d\'obtenir des renseignements sur vos cours.', pt: 'Escrevo para obter informações sobre seus cursos.' },
      { fr: 'Je vous prie d\'agréer, Madame, Monsieur, mes salutations distinguées.', pt: 'Atenciosamente (fórmula formal de fechamento).' }
    ],
    exercises: [
      ex('Passe para o registro formal.', 'Salut ! Je veux des infos sur l\'appartement.', 'Madame, Monsieur, je souhaiterais obtenir des informations sur l\'appartement.', 'Madame, Monsieur, je voudrais des renseignements sur l\'appartement.', 'Madame, Monsieur, je voudrais obtenir des informations sur l\'appartement.'),
      ex('Complete a fórmula.', 'Je vous écris ___ de réserver une chambre.', 'afin', 'Je vous écris afin de réserver une chambre.'),
      ex('Complete a fórmula.', 'Dans l\'___ de votre réponse, je vous prie d\'agréer mes salutations distinguées.', 'attente', 'Dans l\'attente de votre réponse'),
      ex('Passe para o registro formal.', 'Tu peux m\'envoyer le contrat ?', 'Pourriez-vous m\'envoyer le contrat ?', 'Pourriez-vous m\'envoyer le contrat, s\'il vous plaît ?'),
      ex('Corrija o erro.', 'Bonjour Monsieur, je t\'écris pour le poste.', 'Bonjour Monsieur, je vous écris pour le poste.', 'Monsieur, je vous écris au sujet du poste.'),
      ex('Traduza para o francês.', 'Escrevo em resposta ao seu anúncio.', 'Je vous écris suite à votre annonce.', 'Je vous écris en réponse à votre annonce.')
    ],
    prompts: [
      { fr: 'Demandez des informations sur un appartement à louer.', pt: 'Peça informações sobre um apartamento para alugar (e-mail formal).' },
      { fr: 'Réclamez : votre commande est arrivée endommagée.', pt: 'Reclame: sua encomenda chegou danificada.' },
      { fr: 'Demandez un congé à votre responsable.', pt: 'Peça um dia de folga ao seu gestor.' },
      { fr: 'Demandez un rendez-vous à un conseiller en immigration.', pt: 'Peça uma consulta a um consultor de imigração.' }
    ],
    weekly: { fr: 'Courriel de candidature spontanée à une entreprise de Moncton (150 mots).', pt: 'E-mail de candidatura espontânea a uma empresa de Moncton: apresentação, experiência, pedido de entrevista.' }
  },
  {
    id: 'u35',
    stage: 3,
    title: 'Contar uma experiência',
    focus: 'narração com marcadores de tempo',
    rule: 'Para narrar: il y a + duração (há: "il y a deux ans"), depuis (desde/há, ação que continua: "J\'étudie depuis six mois"), pendant (durante), en + ano/mês, ce jour-là, le lendemain (no dia seguinte), à ce moment-là, finalement. Termine com o que você aprendeu ou sentiu.',
    examples: [
      { fr: 'Il y a trois ans, j\'ai fait mon premier voyage seul.', pt: 'Há três anos, fiz minha primeira viagem sozinho.' },
      { fr: 'J\'apprends le français depuis six mois.', pt: 'Aprendo francês há seis meses.' },
      { fr: 'Le lendemain, tout allait mieux.', pt: 'No dia seguinte, tudo estava melhor.' }
    ],
    exercises: [
      ex('Complete com il y a, depuis ou pendant.', 'J\'habite ici ___ 2019.', 'depuis', 'J\'habite ici depuis 2019.'),
      ex('Complete com il y a, depuis ou pendant.', 'Je suis arrivé ___ deux semaines.', 'il y a', 'Je suis arrivé il y a deux semaines.'),
      ex('Complete com il y a, depuis ou pendant.', 'Nous avons attendu ___ trois heures.', 'pendant', 'Nous avons attendu pendant trois heures.'),
      ex('Complete com le lendemain ou ce jour-là.', 'J\'ai passé l\'entretien lundi. ___, ils m\'ont appelé.', 'Le lendemain', 'Le lendemain, ils m\'ont appelé.'),
      ex('Corrija o erro.', 'J\'étudie le français il y a un an.', 'J\'étudie le français depuis un an.'),
      ex('Traduza para o francês.', 'Moro em Curitiba há dez anos.', 'J\'habite à Curitiba depuis dix ans.', 'Je vis à Curitiba depuis dix ans.')
    ],
    prompts: [
      { fr: 'Racontez votre premier jour dans un nouveau travail.', pt: 'Conte seu primeiro dia num emprego novo.' },
      { fr: 'Une expérience qui vous a fait grandir.', pt: 'Uma experiência que fez você amadurecer.' },
      { fr: 'Un voyage où tout a mal tourné.', pt: 'Uma viagem em que tudo deu errado.' },
      { fr: 'Comment vous avez commencé à apprendre le français.', pt: 'Como você começou a aprender francês.' }
    ],
    weekly: { fr: 'Racontez une expérience professionnelle marquante (150 mots).', pt: 'Conte uma experiência profissional marcante: contexto, problema, o que fez, o que aprendeu.' }
  },
  {
    id: 'u36',
    stage: 3,
    title: 'Ce qui, ce que e possessivos',
    focus: 'ce qui / ce que e le mien, le tien…',
    rule: 'Ce qui (o que, sujeito) e ce que (o que, objeto): "Ce qui me plaît, c\'est le calme." "Ce que j\'aime, c\'est la neige." Possessivos substituem o nome: le mien, la mienne, les miens (o meu…), le tien, le sien, le nôtre, le vôtre, le leur. "Ton ordinateur est neuf ; le mien est vieux."',
    examples: [
      { fr: 'Ce qui m\'inquiète, c\'est le froid.', pt: 'O que me preocupa é o frio.' },
      { fr: 'Ce que je cherche, c\'est un poste bilingue.', pt: 'O que procuro é um cargo bilíngue.' },
      { fr: 'Ta ville est grande ; la mienne est petite.', pt: 'Sua cidade é grande; a minha é pequena.' }
    ],
    exercises: [
      ex('Complete com ce qui ou ce que.', '___ je préfère, c\'est l\'automne.', 'Ce que', 'Ce que je préfère, c\'est l\'automne.'),
      ex('Complete com ce qui ou ce que.', '___ est difficile, c\'est la prononciation.', 'Ce qui', 'Ce qui est difficile, c\'est la prononciation.'),
      ex('Substitua pelo possessivo.', 'Ce n\'est pas ton livre, c\'est mon livre.', 'Ce n\'est pas ton livre, c\'est le mien.'),
      ex('Substitua pelo possessivo.', 'Notre maison est petite, mais leur maison est grande.', 'Notre maison est petite, mais la leur est grande.'),
      ex('Corrija o erro.', 'Je ne comprends pas qu\'il dit.', 'Je ne comprends pas ce qu\'il dit.'),
      ex('Traduza para o francês.', 'O que eu quero é morar perto do mar.', 'Ce que je veux, c\'est habiter près de la mer.', 'Ce que je veux, c\'est vivre près de la mer.')
    ],
    prompts: [
      { fr: 'Ce qui vous motive et ce que vous craignez dans l\'immigration.', pt: 'O que te motiva e o que você teme na imigração.' },
      { fr: 'Ce que vous aimez dans votre travail.', pt: 'O que você gosta no seu trabalho.' },
      { fr: 'Comparez vos habitudes et celles de votre famille (le mien, le leur…).', pt: 'Compare seus hábitos com os da sua família (le mien, le leur…).' },
      { fr: 'Ce qui rend une ville agréable.', pt: 'O que torna uma cidade agradável.' }
    ],
    weekly: { fr: 'Ce que vous apprendrez au Canada et ce qui vous manquera du Brésil (150 mots).', pt: 'O que você vai aprender no Canadá e o que vai sentir falta do Brasil.' }
  },
  {
    id: 'u37',
    stage: 3,
    title: 'Discurso indireto',
    focus: 'relatar o que alguém disse',
    rule: 'Para relatar: il dit que…, elle m\'a demandé si… (perguntas sim/não), il m\'a demandé où/quand/pourquoi… Os pronomes mudam ("je" → "il"). Com verbo introdutor no passado, o presente vira imparfait: "Il a dit : « Je suis fatigué »" → "Il a dit qu\'il était fatigué".',
    examples: [
      { fr: 'Le recruteur m\'a dit que le poste était bilingue.', pt: 'O recrutador me disse que o cargo era bilíngue.' },
      { fr: 'Elle m\'a demandé si je parlais anglais.', pt: 'Ela me perguntou se eu falava inglês.' },
      { fr: 'Il veut savoir quand nous arrivons.', pt: 'Ele quer saber quando chegamos.' }
    ],
    exercises: [
      ex('Passe para o discurso indireto.', 'Il dit : « Je suis content. »', 'Il dit qu\'il est content.'),
      ex('Passe para o discurso indireto.', 'Elle me demande : « Tu viens ? »', 'Elle me demande si je viens.'),
      ex('Passe para o discurso indireto (passado).', 'Il a dit : « J\'habite à Ottawa. »', 'Il a dit qu\'il habitait à Ottawa.'),
      ex('Passe para o discurso indireto (passado).', 'Elle m\'a demandé : « Où est la gare ? »', 'Elle m\'a demandé où était la gare.', 'Elle m\'a demandé où se trouvait la gare.'),
      ex('Corrija o erro.', 'Il m\'a demandé est-ce que je voulais un café.', 'Il m\'a demandé si je voulais un café.'),
      ex('Traduza para o francês.', 'Ela disse que estava cansada.', 'Elle a dit qu\'elle était fatiguée.')
    ],
    prompts: [
      { fr: 'Racontez une conversation avec un ami (discours indirect).', pt: 'Conte uma conversa com um amigo em discurso indireto.' },
      { fr: 'Ce que le recruteur vous a demandé en entrevue.', pt: 'O que o recrutador te perguntou na entrevista.' },
      { fr: 'Les conseils que vos parents vous donnaient.', pt: 'Os conselhos que seus pais te davam.' },
      { fr: 'Résumez une nouvelle que vous avez lue.', pt: 'Resuma uma notícia que você leu (o jornal diz que…).' }
    ],
    weekly: { fr: 'Racontez un entretien d\'embauche : questions et réponses (150 mots).', pt: 'Conte uma entrevista de emprego: perguntas e respostas em discurso indireto.' }
  },
  {
    id: 'u38',
    stage: 3,
    title: 'Gerúndio: en + -ant',
    focus: 'gerúndio',
    rule: 'Gerúndio = en + radical de "nous" + -ant: nous parlons → en parlant. Indica simultaneidade ("Je chante en cuisinant"), modo ou meio ("C\'est en pratiquant qu\'on apprend"). Irregulares: être → en étant, avoir → en ayant, savoir → en sachant. O sujeito é o mesmo da frase principal.',
    examples: [
      { fr: 'J\'écoute des podcasts en conduisant.', pt: 'Escuto podcasts dirigindo.' },
      { fr: 'C\'est en écrivant tous les jours qu\'on progresse.', pt: 'É escrevendo todo dia que se progride.' },
      { fr: 'En arrivant, j\'ai appelé ma mère.', pt: 'Ao chegar, liguei para minha mãe.' }
    ],
    exercises: [
      ex('Transforme com o gerúndio.', 'Je mange et je regarde la télé.', 'Je mange en regardant la télé.'),
      ex('Transforme com o gerúndio.', 'Quand il est sorti, il a vu Paul.', 'En sortant, il a vu Paul.'),
      ex('Forme o gerúndio.', 'faire', 'en faisant'),
      ex('Forme o gerúndio.', 'lire', 'en lisant'),
      ex('Corrija o erro.', 'J\'ai appris l\'anglais en regardent des séries.', 'J\'ai appris l\'anglais en regardant des séries.'),
      ex('Traduza para o francês.', 'Aprendi francês lendo livros.', 'J\'ai appris le français en lisant des livres.')
    ],
    prompts: [
      { fr: 'Comment vous apprenez le français (en lisant, en écoutant…).', pt: 'Como você aprende francês (en lisant, en écoutant…).' },
      { fr: 'Les choses que vous faites en même temps.', pt: 'Coisas que você faz ao mesmo tempo.' },
      { fr: 'Comment économiser de l\'argent au quotidien.', pt: 'Como economizar dinheiro no dia a dia.' },
      { fr: 'Comment se faire des amis dans une nouvelle ville.', pt: 'Como fazer amigos numa cidade nova.' }
    ],
    weekly: { fr: 'Vos conseils pour bien s\'intégrer au Canada (150 mots, avec gérondif).', pt: 'Seus conselhos para se integrar bem no Canadá, usando o gerúndio.' }
  },
  {
    id: 'u39',
    stage: 3,
    title: 'Voz passiva',
    focus: 'voz passiva',
    rule: 'Passiva: être (no tempo da frase) + particípio concordando com o sujeito + par (agente). "Le contrat est signé par le directeur." "La loi a été adoptée en 2023." Use-a em textos formais e notícias; quando o agente não importa, omita-o ou use "on": "On a construit le pont en 1990".',
    examples: [
      { fr: 'Le français est parlé dans plusieurs provinces.', pt: 'O francês é falado em várias províncias.' },
      { fr: 'La décision a été prise hier.', pt: 'A decisão foi tomada ontem.' },
      { fr: 'Les candidats seront contactés par courriel.', pt: 'Os candidatos serão contatados por e-mail.' }
    ],
    exercises: [
      ex('Passe para a voz passiva.', 'Le directeur signe le contrat.', 'Le contrat est signé par le directeur.'),
      ex('Passe para a voz passiva.', 'Le gouvernement a adopté la loi.', 'La loi a été adoptée par le gouvernement.'),
      ex('Passe para a voz passiva.', 'L\'entreprise contactera les candidats.', 'Les candidats seront contactés par l\'entreprise.'),
      ex('Passe para a voz ativa.', 'Ce livre a été écrit par Antoine de Saint-Exupéry.', 'Antoine de Saint-Exupéry a écrit ce livre.'),
      ex('Corrija o erro.', 'La lettre a été écrit par Marie.', 'La lettre a été écrite par Marie.'),
      ex('Traduza para o francês.', 'A reunião foi cancelada.', 'La réunion a été annulée.')
    ],
    prompts: [
      { fr: 'Rédigez une courte nouvelle sur un événement de votre ville.', pt: 'Redija uma notícia curta sobre um acontecimento da sua cidade.' },
      { fr: 'Présentez un monument : quand et par qui il a été construit.', pt: 'Apresente um monumento: quando e por quem foi construído.' },
      { fr: 'Le processus d\'immigration : comment les dossiers sont traités.', pt: 'O processo de imigração: como os pedidos são analisados.' },
      { fr: 'Une invention qui a changé le monde.', pt: 'Uma invenção que mudou o mundo.' }
    ],
    weekly: { fr: 'Article : un projet important a été réalisé dans votre ville (150 mots).', pt: 'Artigo: um projeto importante foi realizado na sua cidade (use a passiva).' }
  },

  /* ===================== ETAPA 4 — O TEXTO / TCF (B2) ===================== */
  {
    id: 'u40',
    stage: 4,
    title: 'Subjonctif: formação',
    focus: 'subjuntivo presente depois de il faut que',
    rule: 'Subjonctif = radical de "ils" no presente + -e, -es, -e, -ions, -iez, -ent: ils parlent → que je parle; ils finissent → que je finisse. Irregulares: être (que je sois), avoir (que j\'aie), aller (que j\'aille), faire (que je fasse), pouvoir (que je puisse), savoir (que je sache). Começa com "il faut que".',
    examples: [
      { fr: 'Il faut que je finisse ce rapport.', pt: 'Preciso terminar este relatório.' },
      { fr: 'Il faut que vous soyez à l\'heure.', pt: 'Vocês precisam ser pontuais.' },
      { fr: 'Il faut que nous fassions un effort.', pt: 'Precisamos fazer um esforço.' }
    ],
    exercises: [
      ex('Complete com o subjonctif.', 'Il faut que tu (parler) au directeur.', 'Il faut que tu parles au directeur.'),
      ex('Complete com o subjonctif.', 'Il faut que nous (être) prêts.', 'Il faut que nous soyons prêts.', 'Il faut que nous soyons prêtes.'),
      ex('Complete com o subjonctif.', 'Il faut qu\'elle (faire) ses devoirs.', 'Il faut qu\'elle fasse ses devoirs.'),
      ex('Complete com o subjonctif.', 'Il faut que j\'(aller) à la banque.', 'Il faut que j\'aille à la banque.'),
      ex('Corrija o erro.', 'Il faut que tu es patient.', 'Il faut que tu sois patient.', 'Il faut que tu sois patiente.'),
      ex('Traduza para o francês.', 'É preciso que você tenha paciência.', 'Il faut que tu aies de la patience.', 'Il faut que vous ayez de la patience.', 'Il faut que tu sois patient.')
    ],
    prompts: [
      { fr: 'Ce qu\'il faut faire pour réussir le TCF.', pt: 'O que é preciso fazer para passar no TCF (il faut que…).' },
      { fr: 'Les règles d\'une bonne colocation.', pt: 'As regras de uma boa convivência num apartamento dividido.' },
      { fr: 'Ce qu\'il faut que le gouvernement fasse pour l\'environnement.', pt: 'O que o governo precisa fazer pelo meio ambiente.' },
      { fr: 'Conseils pour un nouvel arrivant au Canada.', pt: 'Conselhos para quem acabou de chegar ao Canadá.' }
    ],
    weekly: { fr: 'Guide : ce qu\'il faut qu\'un immigrant fasse pendant ses trois premiers mois (150 mots).', pt: 'Guia: o que um imigrante precisa fazer nos três primeiros meses.' }
  },
  {
    id: 'u41',
    stage: 4,
    title: 'Subjonctif: vontade, emoção e dúvida',
    focus: 'subjuntivo depois de vouloir, être content, douter',
    rule: 'Use o subjonctif quando o verbo principal expressa vontade (je veux que, je souhaite que), emoção (je suis content que, j\'ai peur que, c\'est dommage que), necessidade ou dúvida (je doute que, je ne pense pas que). Com o mesmo sujeito, use o infinitivo: "Je veux partir" (não "je veux que je parte").',
    examples: [
      { fr: 'Je veux que tu viennes avec moi.', pt: 'Quero que você venha comigo.' },
      { fr: 'Je suis content que vous soyez là.', pt: 'Fico feliz que vocês estejam aqui.' },
      { fr: 'Je ne pense pas que ce soit une bonne idée.', pt: 'Não acho que seja uma boa ideia.' }
    ],
    exercises: [
      ex('Complete com o subjonctif.', 'Je souhaite que tu (réussir).', 'Je souhaite que tu réussisses.'),
      ex('Complete com o subjonctif.', 'Elle a peur qu\'il (être) en retard.', 'Elle a peur qu\'il soit en retard.'),
      ex('Complete com o subjonctif.', 'Je doute qu\'ils (pouvoir) venir.', 'Je doute qu\'ils puissent venir.'),
      ex('Indicativo ou subjuntivo? Complete.', 'Je pense qu\'il (avoir) raison.', 'Je pense qu\'il a raison.'),
      ex('Corrija o erro.', 'Je veux que je parte demain.', 'Je veux partir demain.'),
      ex('Traduza para o francês.', 'Fico feliz que você venha.', 'Je suis content que tu viennes.', 'Je suis contente que tu viennes.', 'Je suis heureux que tu viennes.')
    ],
    prompts: [
      { fr: 'Ce que vous souhaitez pour votre famille.', pt: 'O que você deseja para sua família (je souhaite que…).' },
      { fr: 'Ce qui vous inquiète dans le monde actuel.', pt: 'O que te preocupa no mundo atual (j\'ai peur que…).' },
      { fr: 'Réagissez à une bonne nouvelle d\'un ami.', pt: 'Reaja a uma boa notícia de um amigo (je suis ravi que…).' },
      { fr: 'Vos doutes sur une idée populaire.', pt: 'Suas dúvidas sobre uma ideia popular (je doute que…).' }
    ],
    weekly: { fr: 'Lettre à vous-même dans cinq ans : vos souhaits et vos craintes (150 mots).', pt: 'Carta para você daqui a cinco anos: desejos e receios.' }
  },
  {
    id: 'u42',
    stage: 4,
    title: 'Subjonctif depois de conjunções',
    focus: 'pour que, avant que, à condition que, bien que',
    rule: 'Algumas conjunções pedem subjonctif: pour que / afin que (para que), avant que (antes que), à condition que (desde que), jusqu\'à ce que (até que), sans que (sem que), bien que (embora). Après que pede indicativo. Com o mesmo sujeito, prefira pour + infinitivo, avant de + infinitivo.',
    examples: [
      { fr: 'Je t\'explique pour que tu comprennes.', pt: 'Te explico para que você entenda.' },
      { fr: 'Partons avant qu\'il pleuve.', pt: 'Vamos antes que chova.' },
      { fr: 'Tu peux venir à condition que tu sois à l\'heure.', pt: 'Pode vir desde que seja pontual.' }
    ],
    exercises: [
      ex('Complete com o subjonctif.', 'Je parle lentement pour que vous (comprendre).', 'Je parle lentement pour que vous compreniez.'),
      ex('Complete com o subjonctif.', 'Rentrons avant qu\'il (faire) nuit.', 'Rentrons avant qu\'il fasse nuit.'),
      ex('Complete com o subjonctif.', 'Bien qu\'il (être) tard, je continue.', 'Bien qu\'il soit tard, je continue.'),
      ex('Mesmo sujeito: reescreva com o infinitivo.', 'J\'étudie pour que je réussisse.', 'J\'étudie pour réussir.'),
      ex('Corrija o erro.', 'Je reste jusqu\'à ce que tu reviens.', 'Je reste jusqu\'à ce que tu reviennes.'),
      ex('Traduza para o francês.', 'Vou te ajudar para que você termine logo.', 'Je vais t\'aider pour que tu finisses vite.', 'Je vais t\'aider pour que tu finisses rapidement.', 'Je vais t\'aider afin que tu finisses vite.')
    ],
    prompts: [
      { fr: 'Ce que les parents font pour que leurs enfants réussissent.', pt: 'O que os pais fazem para que os filhos tenham sucesso.' },
      { fr: 'Conditions pour accepter un emploi à l\'étranger.', pt: 'Condições para aceitar um emprego no exterior (à condition que…).' },
      { fr: 'Ce qu\'il faut faire avant qu\'il soit trop tard pour la planète.', pt: 'O que fazer antes que seja tarde para o planeta.' },
      { fr: 'Une qualité que vous gardez bien que ce soit difficile.', pt: 'Algo que você mantém embora seja difícil.' }
    ],
    weekly: { fr: 'Comment une entreprise peut agir pour que ses employés soient heureux (150 mots).', pt: 'Como uma empresa pode agir para que seus funcionários sejam felizes.' }
  },
  {
    id: 'u43',
    stage: 4,
    title: 'Concessão e nuance',
    focus: 'bien que, même si, malgré, quand même',
    rule: 'Concessão (admitir algo e manter a ideia): bien que + subjonctif ("Bien qu\'il fasse froid…"), même si + indicativo ("Même s\'il fait froid…"), malgré + substantivo ("Malgré le froid…"), quand même / tout de même (mesmo assim). Matizar mostra nível B2: "Certes, …, mais…".',
    examples: [
      { fr: 'Bien que le climat soit rude, j\'aimerais vivre à Québec.', pt: 'Embora o clima seja rigoroso, eu gostaria de morar em Quebec.' },
      { fr: 'Malgré la distance, nous restons proches.', pt: 'Apesar da distância, continuamos próximos.' },
      { fr: 'Même si c\'est cher, ça vaut la peine.', pt: 'Mesmo que seja caro, vale a pena.' }
    ],
    exercises: [
      ex('Reescreva com malgré.', 'Il pleut, mais nous sortons.', 'Malgré la pluie, nous sortons.'),
      ex('Reescreva com bien que.', 'Il est fatigué, mais il travaille.', 'Bien qu\'il soit fatigué, il travaille.'),
      ex('Reescreva com même si.', 'Le loyer est cher, mais je reste.', 'Même si le loyer est cher, je reste.'),
      ex('Complete.', 'Il n\'a pas étudié ; il a ___ réussi.', 'quand même', 'tout de même', 'Il a quand même réussi.'),
      ex('Corrija o erro.', 'Même s\'il soit tard, je t\'appelle.', 'Même s\'il est tard, je t\'appelle.', 'Bien qu\'il soit tard, je t\'appelle.'),
      ex('Traduza para o francês.', 'Apesar das dificuldades, não desisti.', 'Malgré les difficultés, je n\'ai pas abandonné.', 'Malgré les difficultés, je n\'ai pas renoncé.')
    ],
    prompts: [
      { fr: 'Un choix que vous avez fait malgré les obstacles.', pt: 'Uma escolha que você fez apesar dos obstáculos.' },
      { fr: 'Les réseaux sociaux : utiles bien que dangereux ?', pt: 'Redes sociais: úteis embora perigosas?' },
      { fr: 'Pourquoi immigrer même si c\'est difficile.', pt: 'Por que imigrar mesmo sendo difícil.' },
      { fr: 'Un défaut que vous aimez quand même chez quelqu\'un.', pt: 'Um defeito de alguém de que você gosta mesmo assim.' }
    ],
    weekly: { fr: 'Les grandes villes : malgré leurs défauts, faut-il y vivre ? (160 mots)', pt: 'Cidades grandes: apesar dos defeitos, vale a pena morar nelas? Use concessões.' }
  },
  {
    id: 'u44',
    stage: 4,
    title: 'Plus-que-parfait e ordem dos fatos',
    focus: 'plus-que-parfait',
    rule: 'Plus-que-parfait = avoir/être no imparfait + particípio: j\'avais fini, elle était partie. Indica uma ação anterior a outra no passado: "Quand je suis arrivé, le train était déjà parti." Muito útil para narrar com precisão e no discurso indireto ("Il m\'a dit qu\'il avait perdu ses clés").',
    examples: [
      { fr: 'Quand je suis arrivé, la réunion avait déjà commencé.', pt: 'Quando cheguei, a reunião já tinha começado.' },
      { fr: 'Elle m\'a dit qu\'elle avait trouvé un emploi.', pt: 'Ela me disse que tinha encontrado um emprego.' },
      { fr: 'Nous étions partis avant la tempête.', pt: 'Tínhamos saído antes da tempestade.' }
    ],
    exercises: [
      ex('Conjugue no plus-que-parfait.', 'J\'(oublier) mon passeport.', 'J\'avais oublié mon passeport.'),
      ex('Conjugue no plus-que-parfait.', 'Ils (partir) très tôt.', 'Ils étaient partis très tôt.'),
      ex('Complete: o que aconteceu antes?', 'Quand nous sommes arrivés, le film (commencer).', 'Quand nous sommes arrivés, le film avait commencé.', 'Quand nous sommes arrivés, le film avait déjà commencé.'),
      ex('Passe para o discurso indireto.', 'Il a dit : « J\'ai raté le bus. »', 'Il a dit qu\'il avait raté le bus.'),
      ex('Corrija o erro.', 'Elle avait allé au marché avant le déjeuner.', 'Elle était allée au marché avant le déjeuner.'),
      ex('Traduza para o francês.', 'Eu já tinha estudado francês antes.', 'J\'avais déjà étudié le français avant.', 'J\'avais déjà étudié le français auparavant.')
    ],
    prompts: [
      { fr: 'Un malentendu : ce qui s\'était passé avant.', pt: 'Um mal-entendido: o que tinha acontecido antes.' },
      { fr: 'Un voyage où vous aviez tout prévu… ou presque.', pt: 'Uma viagem em que você tinha planejado tudo… ou quase.' },
      { fr: 'Ce que vous aviez imaginé du Canada et la réalité.', pt: 'O que você tinha imaginado do Canadá e a realidade.' },
      { fr: 'Le jour où vous avez reçu une nouvelle importante.', pt: 'O dia em que recebeu uma notícia importante: o que tinha acontecido antes.' }
    ],
    weekly: { fr: 'Racontez un souvenir avec au moins trois temps du passé (160 mots).', pt: 'Conte uma lembrança usando passé composé, imparfait e plus-que-parfait.' }
  },
  {
    id: 'u45',
    stage: 4,
    title: 'Hipótese no passado',
    focus: 'si + plus-que-parfait → conditionnel passé',
    rule: 'Para arrependimentos e hipóteses sobre o passado: si + plus-que-parfait → conditionnel passé (avoir/être no conditionnel + particípio). "Si j\'avais étudié, j\'aurais réussi." O conditionnel passé também expressa arrependimento: "J\'aurais dû partir plus tôt" (eu deveria ter saído antes).',
    examples: [
      { fr: 'Si j\'avais su, je serais venu.', pt: 'Se eu soubesse, teria vindo.' },
      { fr: 'Si nous étions partis plus tôt, nous aurions pris l\'avion.', pt: 'Se tivéssemos saído antes, teríamos pegado o avião.' },
      { fr: 'J\'aurais dû apprendre le français plus jeune.', pt: 'Eu deveria ter aprendido francês mais jovem.' }
    ],
    exercises: [
      ex('Complete a hipótese no passado.', 'Si tu (venir), tu (voir) le spectacle.', 'Si tu étais venu, tu aurais vu le spectacle.', 'Si tu étais venue, tu aurais vu le spectacle.'),
      ex('Complete a hipótese no passado.', 'Si j\'(avoir) le temps, j\'(finir).', 'Si j\'avais eu le temps, j\'aurais fini.'),
      ex('Expresse arrependimento com devoir.', 'Je n\'ai pas réservé. (réserver)', 'J\'aurais dû réserver.'),
      ex('Conjugue no conditionnel passé.', 'Nous (aimer) vous voir.', 'Nous aurions aimé vous voir.'),
      ex('Corrija o erro.', 'Si j\'aurais su, je serais venu.', 'Si j\'avais su, je serais venu.', 'Si j\'avais su, je serais venue.'),
      ex('Traduza para o francês.', 'Se eu tivesse estudado mais, teria passado.', 'Si j\'avais étudié plus, j\'aurais réussi.', 'Si j\'avais plus étudié, j\'aurais réussi.', 'Si j\'avais davantage étudié, j\'aurais réussi.')
    ],
    prompts: [
      { fr: 'Un regret et ce que vous auriez fait autrement.', pt: 'Um arrependimento e o que teria feito diferente.' },
      { fr: 'Si vous étiez né au Canada, comment aurait été votre vie ?', pt: 'Se você tivesse nascido no Canadá, como teria sido sua vida?' },
      { fr: 'Une décision qui a tout changé.', pt: 'Uma decisão que mudou tudo: e se tivesse sido outra?' },
      { fr: 'Conseils à vous-même il y a dix ans.', pt: 'Conselhos a você mesmo há dez anos (tu aurais dû…).' }
    ],
    weekly: { fr: 'Texte : « Si j\'avais commencé le français plus tôt… » (160 mots)', pt: 'Texto: "Se eu tivesse começado o francês antes…"' }
  },
  {
    id: 'u46',
    stage: 4,
    title: 'Registro formal e nominalização',
    focus: 'nominalização e vocabulário formal',
    rule: 'Textos formais transformam verbos em substantivos: augmenter → l\'augmentation, construire → la construction, décider → la décision, développer → le développement. Troque palavras do dia a dia por formais: faire → effectuer/réaliser, dire → affirmer/indiquer, avoir → disposer de, beaucoup de → de nombreux.',
    examples: [
      { fr: 'L\'augmentation des loyers inquiète les familles.', pt: 'O aumento dos aluguéis preocupa as famílias.' },
      { fr: 'La construction du pont a duré trois ans.', pt: 'A construção da ponte durou três anos.' },
      { fr: 'De nombreux experts affirment que…', pt: 'Muitos especialistas afirmam que…' }
    ],
    exercises: [
      ex('Nominalize o verbo.', 'augmenter', 'l\'augmentation', 'augmentation', 'une augmentation'),
      ex('Nominalize o verbo.', 'développer', 'le développement', 'développement', 'un développement'),
      ex('Reescreva com nominalização.', 'Les prix ont augmenté, et les gens s\'inquiètent.', 'L\'augmentation des prix inquiète les gens.'),
      ex('Troque pela palavra formal.', 'Il y a beaucoup de problèmes.', 'Il existe de nombreux problèmes.', 'Il y a de nombreux problèmes.'),
      ex('Troque pela palavra formal.', 'L\'entreprise a fait une étude.', 'L\'entreprise a réalisé une étude.', 'L\'entreprise a effectué une étude.', 'L\'entreprise a mené une étude.'),
      ex('Traduza para o francês (registro formal).', 'A redução dos impostos é necessária.', 'La réduction des impôts est nécessaire.', 'La baisse des impôts est nécessaire.')
    ],
    prompts: [
      { fr: 'Résumez formellement un problème de votre ville.', pt: 'Resuma de forma formal um problema da sua cidade.' },
      { fr: 'Présentez l\'évolution du télétravail.', pt: 'Apresente a evolução do trabalho remoto (registro formal).' },
      { fr: 'Rédigez l\'introduction d\'un rapport sur le logement.', pt: 'Redija a introdução de um relatório sobre moradia.' },
      { fr: 'Présentez les causes de la pénurie de main-d\'œuvre.', pt: 'Apresente as causas da falta de mão de obra.' }
    ],
    weekly: { fr: 'Article formel : l\'immigration et le développement des régions (160 mots).', pt: 'Artigo formal: a imigração e o desenvolvimento das regiões.' }
  },
  {
    id: 'u47',
    stage: 4,
    title: 'TCF Tâche 1: a mensagem',
    focus: 'tarefa 1 do TCF (60 a 120 palavras)',
    rule: 'Tarefa 1: mensagem curta (60 a 120 palavras) para um amigo, colega ou vizinho: convidar, descrever, explicar, pedir. Respeite o destinatário (tu ou vous), responda a todos os pontos pedidos, cumprimente e se despeça. Corretores olham: tarefa cumprida, coerência, vocabulário e gramática. Conte as palavras!',
    examples: [
      { fr: 'Salut Marc ! Je t\'écris pour t\'inviter à mon anniversaire samedi.', pt: 'Oi, Marc! Escrevo para te convidar para o meu aniversário no sábado.' },
      { fr: 'La fête commencera à 19 h chez moi, au 25 rue Champlain.', pt: 'A festa começa às 19h na minha casa, na rua Champlain, 25.' },
      { fr: 'Dis-moi si tu peux venir. À bientôt !', pt: 'Me diga se pode vir. Até breve!' }
    ],
    exercises: [
      ex('Escreva a abertura (amigo, convite).', '(abertura informal com o motivo)', 'Salut ! Je t\'écris pour t\'inviter à…', 'Coucou ! Je t\'écris pour t\'inviter'),
      ex('Escreva a abertura (vizinho que você não conhece bem).', '(abertura com vous)', 'Bonjour, je vous écris pour…', 'Bonjour Madame, je me permets de vous écrire'),
      ex('Complete com a preposição de hora.', 'Le rendez-vous est ___ 18 h devant la gare.', 'à', 'Le rendez-vous est à 18 h devant la gare.'),
      ex('Peça uma resposta (informal).', '(pedir confirmação)', 'Dis-moi si tu peux venir.', 'Réponds-moi vite !', 'Tiens-moi au courant.'),
      ex('Corrija o erro de registro.', 'Salut Paul, je vous prie d\'agréer mes salutations.', 'Salut Paul, à bientôt !', 'Salut Paul, à plus !'),
      ex('Traduza para o francês.', 'Escrevo para te contar uma novidade.', 'Je t\'écris pour te raconter une nouvelle.', 'Je t\'écris pour t\'annoncer une nouvelle.', 'Je t\'écris pour te donner une nouvelle.')
    ],
    prompts: [
      { fr: 'Vous invitez un ami à passer un week-end chez vous. Décrivez le programme (60-120 mots).', pt: 'Convide um amigo para um fim de semana na sua casa e descreva a programação.' },
      { fr: 'Vous avez un nouvel emploi. Écrivez à un ami pour le décrire (60-120 mots).', pt: 'Você tem um emprego novo. Escreva a um amigo descrevendo-o.' },
      { fr: 'Vous partez en vacances. Demandez à votre voisin de s\'occuper de votre chat (60-120 mots).', pt: 'Peça ao vizinho para cuidar do seu gato durante as férias.' },
      { fr: 'Vous organisez une sortie au musée. Écrivez à vos collègues (60-120 mots).', pt: 'Você organiza um passeio ao museu. Escreva aos colegas.' }
    ],
    weekly: { fr: 'Tâche 1 complète en 15 minutes : vous venez de déménager ; écrivez à un ami pour décrire votre nouveau logement et l\'inviter (60-120 mots).', pt: 'Tarefa 1 cronometrada (15 min): você se mudou; descreva a nova casa a um amigo e convide-o.' }
  },
  {
    id: 'u48',
    stage: 4,
    title: 'TCF Tâche 2: o artigo ou relato',
    focus: 'tarefa 2 do TCF (120 a 150 palavras)',
    rule: 'Tarefa 2: texto de 120 a 150 palavras para um blog, jornal ou fórum, contando uma experiência e dando impressões. Estrutura: título ou abertura, contexto (quando, onde), o que aconteceu, sua opinião ou sentimento, conclusão ou recomendação. Use passado (imparfait/passé composé) e conectores.',
    examples: [
      { fr: 'Il y a deux ans, j\'ai participé à un échange culturel au Québec.', pt: 'Há dois anos, participei de um intercâmbio cultural em Quebec.' },
      { fr: 'Cette expérience m\'a permis de découvrir une autre façon de vivre.', pt: 'Essa experiência me permitiu descobrir outro jeito de viver.' },
      { fr: 'Je recommande vivement cette aventure à tous les jeunes.', pt: 'Recomendo muito essa aventura a todos os jovens.' }
    ],
    exercises: [
      ex('Escreva uma frase de contexto (quando e onde).', '(contexto de uma experiência)', 'Il y a trois ans, j\'ai voyagé au Canada.', 'L\'été dernier, je suis allé à Montréal.'),
      ex('Complete com a impressão.', 'Cette expérience m\'a ___ de progresser en français.', 'permis', 'Cette expérience m\'a permis de progresser en français.'),
      ex('Complete com a recomendação.', 'Je ___ vivement ce restaurant.', 'recommande', 'Je recommande vivement ce restaurant.'),
      ex('Junte com um conector de consequência.', 'Le guide était excellent. Nous avons beaucoup appris.', 'Le guide était excellent, donc nous avons beaucoup appris.', 'Le guide était excellent ; c\'est pourquoi nous avons beaucoup appris.'),
      ex('Corrija o erro.', 'Cette expérience m\'a permis à découvrir le pays.', 'Cette expérience m\'a permis de découvrir le pays.'),
      ex('Traduza para o francês.', 'Foi uma das melhores experiências da minha vida.', 'C\'était une des meilleures expériences de ma vie.', 'Ce fut l\'une des meilleures expériences de ma vie.', 'C\'était l\'une des meilleures expériences de ma vie.')
    ],
    prompts: [
      { fr: 'Pour le blog d\'une association : racontez une expérience de bénévolat (120-150 mots).', pt: 'Para o blog de uma associação: conte uma experiência de voluntariado.' },
      { fr: 'Pour un forum de voyageurs : racontez un voyage et donnez vos conseils (120-150 mots).', pt: 'Para um fórum de viajantes: conte uma viagem e dê conselhos.' },
      { fr: 'Pour le journal de votre ville : racontez un événement local (120-150 mots).', pt: 'Para o jornal da cidade: conte um evento local.' },
      { fr: 'Pour un site d\'immigrants : racontez vos premiers pas dans un nouveau pays (120-150 mots).', pt: 'Para um site de imigrantes: conte seus primeiros passos num país novo.' }
    ],
    weekly: { fr: 'Tâche 2 complète en 20 minutes : racontez sur un blog une fête traditionnelle de votre pays et ce qu\'elle représente pour vous (120-150 mots).', pt: 'Tarefa 2 cronometrada (20 min): conte num blog uma festa tradicional brasileira e o que ela representa para você.' }
  },
  {
    id: 'u49',
    stage: 4,
    title: 'TCF Tâche 3: o texto argumentativo',
    focus: 'tarefa 3 do TCF (120 a 180 palavras)',
    rule: 'Tarefa 3: dois documentos com opiniões opostas sobre um tema. Parte 1 (40 a 60 palavras): resuma as duas posições com suas palavras. Parte 2 (80 a 120 palavras): dê e justifique sua opinião. Não copie os documentos; use "Selon le premier document…", "En revanche, le second…", "Pour ma part…".',
    examples: [
      { fr: 'Selon le premier document, le télétravail améliore la qualité de vie.', pt: 'Segundo o primeiro documento, o trabalho remoto melhora a qualidade de vida.' },
      { fr: 'En revanche, le second souligne le risque d\'isolement.', pt: 'Por outro lado, o segundo destaca o risco de isolamento.' },
      { fr: 'Pour ma part, je pense qu\'un modèle hybride est la meilleure solution.', pt: 'De minha parte, acho que um modelo híbrido é a melhor solução.' }
    ],
    exercises: [
      ex('Apresente a posição do primeiro documento.', '(doc. 1: les voitures en ville sont nécessaires)', 'Selon le premier document, les voitures sont nécessaires en ville.', 'D\'après le premier document, la voiture est indispensable en ville.'),
      ex('Introduza a posição oposta.', '(doc. 2: les voitures polluent)', 'En revanche, le second document affirme que les voitures polluent.', 'Par contre, le deuxième document souligne que les voitures polluent.'),
      ex('Introduza sua opinião.', '(sua posição)', 'Pour ma part, je pense que…', 'À mon avis,', 'Personnellement, je pense que'),
      ex('Complete.', 'Le premier document ___ que les écrans nuisent aux enfants.', 'affirme', 'soutient', 'indique', 'explique'),
      ex('Corrija o erro (não copie, reformule).', 'Le document 1 dit : « le sport c\'est bien ».', 'Le premier document affirme que le sport est bénéfique.', 'Selon le premier document, le sport est bénéfique.'),
      ex('Traduza para o francês.', 'Os dois documentos têm pontos de vista opostos.', 'Les deux documents ont des points de vue opposés.', 'Les deux documents présentent des points de vue opposés.')
    ],
    prompts: [
      { fr: 'Doc. 1 : « Les devoirs à la maison sont indispensables. » Doc. 2 : « Les devoirs créent des inégalités. » Résumez et donnez votre avis (120-180 mots).', pt: 'Lição de casa: indispensável ou fonte de desigualdade? Resuma e opine.' },
      { fr: 'Doc. 1 : « Le télétravail libère les employés. » Doc. 2 : « Le télétravail isole. » (120-180 mots)', pt: 'Trabalho remoto: liberdade ou isolamento?' },
      { fr: 'Doc. 1 : « Il faut interdire les téléphones à l\'école. » Doc. 2 : « Le téléphone est un outil pédagogique. » (120-180 mots)', pt: 'Celular na escola: proibir ou usar como ferramenta?' },
      { fr: 'Doc. 1 : « Vivre à la campagne, c\'est mieux. » Doc. 2 : « La ville offre plus d\'opportunités. » (120-180 mots)', pt: 'Campo ou cidade: onde é melhor viver?' }
    ],
    weekly: { fr: 'Tâche 3 complète en 25 minutes : « Faut-il rendre les transports en commun gratuits ? » Doc. 1 : oui, pour l\'environnement. Doc. 2 : non, c\'est trop coûteux (120-180 mots).', pt: 'Tarefa 3 cronometrada (25 min): transporte público gratuito? Resuma os dois lados e opine.' }
  },
  {
    id: 'u50',
    stage: 4,
    title: 'Argumentar: exemplos e justificativas',
    focus: 'en effet, par exemple, notamment, ainsi',
    rule: 'Cada argumento precisa de justificativa e exemplo. Justificar: en effet (de fato), car, puisque (já que). Exemplificar: par exemple, notamment (especialmente), comme, c\'est le cas de… Concluir uma ideia: ainsi (assim), c\'est pourquoi. Estrutura: ideia → en effet → par exemple → donc.',
    examples: [
      { fr: 'Le bilinguisme est un atout. En effet, de nombreuses entreprises cherchent des employés bilingues.', pt: 'O bilinguismo é uma vantagem. De fato, muitas empresas procuram funcionários bilíngues.' },
      { fr: 'C\'est notamment le cas au Nouveau-Brunswick.', pt: 'É especialmente o caso em New Brunswick.' },
      { fr: 'Ainsi, apprendre le français ouvre des portes.', pt: 'Assim, aprender francês abre portas.' }
    ],
    exercises: [
      ex('Justifique com en effet.', 'Le vélo est bon pour la santé. (on fait de l\'exercice)', 'Le vélo est bon pour la santé. En effet, on fait de l\'exercice.', 'Le vélo est bon pour la santé ; en effet, on fait de l\'exercice.'),
      ex('Complete com o conector de exemplo.', 'Plusieurs provinces sont bilingues, ___ le Nouveau-Brunswick.', 'notamment', 'comme', 'par exemple'),
      ex('Complete com o conector de conclusão.', 'Les loyers baissent en région. ___, beaucoup de familles quittent les grandes villes.', 'Ainsi', 'C\'est pourquoi', 'Donc', 'Par conséquent'),
      ex('Complete com puisque.', '___ tu parles français, tu peux postuler.', 'Puisque', 'Puisque tu parles français, tu peux postuler.'),
      ex('Corrija o erro.', 'En effet que le sport est important.', 'En effet, le sport est important.'),
      ex('Traduza para o francês.', 'De fato, muitos jovens trabalham à distância.', 'En effet, beaucoup de jeunes travaillent à distance.', 'En effet, de nombreux jeunes travaillent à distance.', 'En effet, beaucoup de jeunes font du télétravail.')
    ],
    prompts: [
      { fr: 'Un argument complet : pourquoi apprendre une deuxième langue.', pt: 'Um argumento completo: por que aprender uma segunda língua (ideia, justificativa, exemplo).' },
      { fr: 'Deux arguments pour le sport à l\'école.', pt: 'Dois argumentos a favor do esporte na escola.' },
      { fr: 'Deux arguments contre la publicité pour les enfants.', pt: 'Dois argumentos contra publicidade para crianças.' },
      { fr: 'Pourquoi les entreprises devraient embaucher des immigrants.', pt: 'Por que as empresas deveriam contratar imigrantes.' }
    ],
    weekly: { fr: 'Texte argumentatif : « Les voyages forment la jeunesse. » Êtes-vous d\'accord ? (170 mots)', pt: 'Texto argumentativo: "As viagens formam a juventude." Concorda? 2 argumentos com exemplos.' }
  },
  {
    id: 'u51',
    stage: 4,
    title: 'Pesar os dois lados',
    focus: 'certes… mais, d\'une part… d\'autre part',
    rule: 'Mostre que considera o outro lado antes de defender sua posição: certes / il est vrai que… mais (é verdade que… mas), d\'une part… d\'autre part (por um lado… por outro), non seulement… mais aussi (não só… mas também), d\'un côté… de l\'autre. Isso dá equilíbrio e é muito valorizado na tarefa 3.',
    examples: [
      { fr: 'Certes, la voiture est pratique, mais elle pollue beaucoup.', pt: 'Claro, o carro é prático, mas polui muito.' },
      { fr: 'D\'une part, le télétravail fait gagner du temps ; d\'autre part, il isole.', pt: 'Por um lado, o trabalho remoto economiza tempo; por outro, isola.' },
      { fr: 'Non seulement il parle français, mais aussi il comprend la culture.', pt: 'Ele não só fala francês, como também entende a cultura.' }
    ],
    exercises: [
      ex('Reescreva com certes… mais.', 'Le loyer est élevé. Le quartier est sûr.', 'Certes, le loyer est élevé, mais le quartier est sûr.'),
      ex('Reescreva com d\'une part… d\'autre part.', 'Internet informe. Internet désinforme.', 'D\'une part, Internet informe ; d\'autre part, il désinforme.', 'D\'une part, Internet informe, d\'autre part, il désinforme.'),
      ex('Complete.', 'Non ___ ce poste est bien payé, mais aussi il est intéressant.', 'seulement', 'Non seulement ce poste est bien payé, mais aussi il est intéressant.'),
      ex('Complete.', 'Il est ___ que l\'hiver est long, mais il est magnifique.', 'vrai', 'Il est vrai que l\'hiver est long'),
      ex('Corrija o erro.', 'D\'un part, c\'est cher ; d\'autre part, c\'est utile.', 'D\'une part, c\'est cher ; d\'autre part, c\'est utile.'),
      ex('Traduza para o francês.', 'É verdade que o clima é difícil, mas a qualidade de vida é excelente.', 'Il est vrai que le climat est difficile, mais la qualité de vie est excellente.', 'Certes, le climat est difficile, mais la qualité de vie est excellente.')
    ],
    prompts: [
      { fr: 'Les avantages et les limites des applications pour apprendre les langues.', pt: 'Vantagens e limites dos aplicativos de idiomas.' },
      { fr: 'Faut-il travailler quatre jours par semaine ?', pt: 'Deve-se trabalhar quatro dias por semana?' },
      { fr: 'L\'intelligence artificielle au travail : chance ou menace ?', pt: 'Inteligência artificial no trabalho: oportunidade ou ameaça?' },
      { fr: 'Acheter ou louer son logement ?', pt: 'Comprar ou alugar a moradia?' }
    ],
    weekly: { fr: 'Texte équilibré : « Les réseaux sociaux rapprochent-ils les gens ? » (180 mots)', pt: 'Texto equilibrado: "As redes sociais aproximam as pessoas?" Considere os dois lados e conclua.' }
  },
  {
    id: 'u52',
    stage: 4,
    title: 'Revisão: erros frequentes de brasileiros',
    focus: 'falsos cognatos, preposições e concordância',
    rule: 'Erros clássicos: falsos amigos (attendre = esperar, não atender; la journée/le jour; assister à = presenciar), preposições (penser à, parler de, téléphoner à quelqu\'un), "c\'est" + adjetivo masculino ("c\'est bon"), esquecer o sujeito ("Est important" → "C\'est important") e concordância do particípio com être.',
    examples: [
      { fr: 'J\'attends le bus depuis vingt minutes.', pt: 'Espero o ônibus há vinte minutos.' },
      { fr: 'Je pense souvent à ma famille.', pt: 'Penso frequentemente na minha família.' },
      { fr: 'C\'est important de pratiquer tous les jours.', pt: 'É importante praticar todos os dias.' }
    ],
    exercises: [
      ex('Corrija o erro.', 'Est important d\'étudier.', 'C\'est important d\'étudier.', 'Il est important d\'étudier.'),
      ex('Corrija o erro.', 'Je pense en toi.', 'Je pense à toi.'),
      ex('Corrija o erro.', 'J\'ai téléphoné ma mère.', 'J\'ai téléphoné à ma mère.'),
      ex('Corrija o erro.', 'Elles sont arrivé hier.', 'Elles sont arrivées hier.'),
      ex('Corrija o erro (falso amigo).', 'Le vendeur m\'a attendu très bien. (= me atendeu)', 'Le vendeur m\'a très bien servi.', 'Le vendeur s\'est très bien occupé de moi.'),
      ex('Traduza para o francês.', 'Eu me lembro da minha primeira aula de francês.', 'Je me souviens de mon premier cours de français.', 'Je me rappelle mon premier cours de français.')
    ],
    prompts: [
      { fr: 'Relisez un de vos anciens textes et réécrivez-le sans erreurs.', pt: 'Releia um texto antigo seu e reescreva-o sem erros.' },
      { fr: 'Ce que vous avez appris en un an de français.', pt: 'O que você aprendeu em um ano de francês.' },
      { fr: 'Vos erreurs les plus fréquentes et comment les éviter.', pt: 'Seus erros mais frequentes e como evitá-los.' },
      { fr: 'Lettre de motivation pour un poste bilingue au Canada.', pt: 'Carta de motivação para um cargo bilíngue no Canadá.' }
    ],
    weekly: { fr: 'Bilan : écrivez un texte de 180 mots sur votre progression et vos objectifs pour le TCF.', pt: 'Balanço: escreva 180 palavras sobre sua evolução e suas metas para o TCF.' }
  }
]);

/** Dia 365: simulado da expressão escrita do TCF Canada (3 tarefas, 60 minutos). */
export const WRITING_FINAL_DAY = Object.freeze({
  day: 365,
  title: 'Simulado final: as 3 tarefas do TCF',
  rule: 'Hoje é o simulado: 60 minutos para as 3 tarefas, como na prova. Tarefa 1 (60 a 120 palavras), tarefa 2 (120 a 150) e tarefa 3 (120 a 180). Escreva tudo no mesmo texto, separando as tarefas com um título.',
  prompt: {
    fr: 'Tâche 1 : Vous venez d\'arriver au Canada. Écrivez à un ami pour lui raconter votre installation (60-120 mots).\nTâche 2 : Sur un forum, racontez une expérience qui vous a fait progresser en français (120-150 mots).\nTâche 3 : Doc. 1 : « Apprendre une langue en ligne suffit. » Doc. 2 : « Rien ne remplace un professeur. » Résumez les deux positions et donnez votre avis (120-180 mots).',
    pt: 'Simulado: escreva as 3 tarefas em sequência, separando-as com "Tâche 1", "Tâche 2" e "Tâche 3".'
  },
  words: [300, 450]
});
