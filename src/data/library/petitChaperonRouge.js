/**
 * Charles Perrault — Le petit Chaperon rouge (1697, domínio público).
 * Texto: Les Contes de Perrault, éd. Casterman 1902 (Wikisource). Esta edição não traz a "Moralité".
 * As frases foram separadas nas falas (—); o texto não foi alterado.
 * Tradução para o português: livre, frase a frase, feita para o app.
 */
export const PETIT_CHAPERON_ROUGE = {
  id: 'petit-chaperon-rouge',
  title: 'Le petit Chaperon rouge',
  author: 'Charles Perrault',
  year: 1697,
  level: 'A2',
  description: 'O conto clássico em francês do século XVII: diálogos curtos e repetidos, perfeitos para começar.',
  cover: { from: '#c0392b', to: '#7b1d16', ink: '#fff4e6', ornament: 'flower' },
  source: { label: 'Wikisource — Contes de Perrault (éd. 1902)', url: 'https://fr.wikisource.org/wiki/Contes_de_Perrault_(%C3%A9d._1902)/Le_petit_Chaperon_rouge' },
  chapters: [
    {
      id: 'conte',
      title: 'Le petit Chaperon rouge',
      sentences: [
        { id: 1, p: true, fr: 'Il était une fois une petite fille de village, la plus éveillée qu’on eût su voir : sa mère en était folle, et sa mère-grand plus folle encore.', pt: 'Era uma vez uma menina de aldeia, a mais esperta que já se viu: a mãe era louca por ela, e a avó mais louca ainda.' },
        { id: 2, fr: 'Cette bonne femme lui fit faire un petit chaperon rouge qui lui seyait si bien, que partout on l’appelait le petit Chaperon rouge.', pt: 'Essa boa senhora mandou fazer para ela um capuzinho vermelho que lhe caía tão bem que em toda parte a chamavam de Chapeuzinho Vermelho.' },
        { id: 3, p: true, fr: 'Un jour, sa mère ayant cuit et fait des galettes, lui dit : « Va voir comment se porte ta mère-grand, car on m’a dit qu’elle était malade.', pt: 'Um dia, depois de assar umas broas, a mãe lhe disse: « Vá ver como está sua avó, porque me disseram que ela está doente.' },
        { id: 4, fr: 'Porte-lui une galette et ce petit pot de beurre. »', pt: 'Leve para ela uma broa e este potinho de manteiga. »' },
        { id: 5, p: true, fr: 'Le petit Chaperon rouge partit aussitôt pour aller chez sa mère-grand, qui demeurait dans un autre village.', pt: 'Chapeuzinho Vermelho partiu logo para a casa da avó, que morava em outra aldeia.' },
        { id: 6, fr: 'En passant dans un bois, elle rencontra compère le Loup, qui eut bien envie de la manger ; mais il n’osa, à cause de quelques bûcherons qui étaient dans la forêt.', pt: 'Ao passar por um bosque, encontrou o compadre Lobo, que teve muita vontade de comê-la; mas não se atreveu, por causa de uns lenhadores que estavam na floresta.' },
        { id: 7, fr: 'Il lui demanda où elle allait.', pt: 'Ele perguntou aonde ela ia.' },
        { id: 8, fr: 'La pauvre enfant, qui ne savait pas qu’il était dangereux de s’arrêter à écouter un loup, lui dit : Je vais voir ma mère-grand, et lui porter une galette, avec un petit pot de beurre, que ma mère lui envoie.', pt: 'A pobre menina, que não sabia que era perigoso parar para ouvir um lobo, respondeu: Vou visitar minha avó e levar para ela uma broa, com um potinho de manteiga, que minha mãe lhe manda.' },
        { id: 9, fr: '— Demeure-t-elle bien loin ? lui dit le loup.', pt: '— Ela mora muito longe? perguntou o lobo.' },
        { id: 10, fr: '— Oh ! oui, dit le petit Chaperon rouge ; c’est par delà le moulin que vous voyez tout là-bas, à la première maison du village.', pt: '— Ah, sim! disse Chapeuzinho; fica depois daquele moinho que você vê lá longe, na primeira casa da aldeia.' },
        { id: 11, fr: '— Eh bien ! dit le Loup, je veux l’aller voir aussi : je m’y en vais par ce chemin-ci, et toi par ce chemin-là ; et nous verrons à qui plus tôt y sera.', pt: '— Pois bem! disse o Lobo, também quero ir vê-la: eu vou por este caminho, e você por aquele; e veremos quem chega primeiro.' },
        { id: 12, p: true, fr: 'Le Loup se mit à courir de toute sa force par le chemin qui était le plus court, et la petite fille s’en alla par le chemin le plus long, s’amusant à cueillir des noisettes, à courir après des papillons, et à faire des bouquets des petites fleurs qu’elle rencontrait.', pt: 'O Lobo saiu correndo com todas as forças pelo caminho mais curto, e a menina foi pelo caminho mais longo, distraindo-se colhendo avelãs, correndo atrás de borboletas e fazendo buquês com as florzinhas que encontrava.' },
        { id: 13, p: true, fr: 'Le Loup ne fut pas longtemps à arriver à la maison de la mère-grand ; il heurte : toc, toc.', pt: 'O Lobo não demorou a chegar à casa da avó; ele bate: toc, toc.' },
        { id: 14, fr: '— Qui est là ?', pt: '— Quem é?' },
        { id: 15, fr: '— C’est votre fille, le petit Chaperon rouge, dit le Loup en contrefaisant sa voix, qui vous apporte une galette et un petit pot de beurre, que ma mère vous envoie.', pt: '— É sua netinha, Chapeuzinho Vermelho, disse o Lobo disfarçando a voz, que lhe traz uma broa e um potinho de manteiga que minha mãe lhe manda.' },
        { id: 16, fr: '— La bonne mère-grand, qui était dans son lit, à cause qu’elle se trouvait un peu mal, lui cria : Tire la chevillette, la bobinette cherra.', pt: '— A boa avó, que estava na cama porque se sentia um pouco mal, gritou: Puxe a cavilha, que o trinco cai.' },
        { id: 17, fr: '— Le Loup tira la chevillette, et la porte s’ouvrit.', pt: '— O Lobo puxou a cavilha, e a porta se abriu.' },
        { id: 18, fr: 'Il se jeta sur la bonne femme, et la dévora en moins de rien, car il y avait plus de trois jours qu’il n’avait mangé.', pt: 'Ele se atirou sobre a boa senhora e a devorou num instante, pois fazia mais de três dias que não comia.' },
        { id: 19, p: true, fr: 'Ensuite il ferma la porte, et s’alla coucher dans le lit de la mère-grand, en attendant le petit Chaperon rouge, qui, quelque temps après, vint heurter à la porte : toc, toc.', pt: 'Depois fechou a porta e foi se deitar na cama da avó, esperando Chapeuzinho Vermelho, que, algum tempo depois, veio bater à porta: toc, toc.' },
        { id: 20, fr: '— Qui est là ?', pt: '— Quem é?' },
        { id: 21, fr: '— Le petit Chaperon rouge, qui entendit la grosse voix du Loup, eut peur d’abord, mais, croyant que sa mère-grand était enrhumée, répondit : C’est votre fille, le petit Chaperon rouge, qui vous apporte une galette et un petit pot de beurre, que ma mère vous envoie.', pt: '— Chapeuzinho Vermelho, ao ouvir a voz grossa do Lobo, primeiro teve medo, mas, achando que a avó estava resfriada, respondeu: É sua netinha, Chapeuzinho Vermelho, que lhe traz uma broa e um potinho de manteiga que minha mãe lhe manda.' },
        { id: 22, fr: '— Le Loup lui cria en adoucissant un peu sa voix : Tire la chevillette, la bobinette cherra.', pt: '— O Lobo gritou, suavizando um pouco a voz: Puxe a cavilha, que o trinco cai.' },
        { id: 23, fr: '— Le petit Chaperon rouge tira la chevillette, et la porte s’ouvrit.', pt: '— Chapeuzinho puxou a cavilha, e a porta se abriu.' },
        { id: 24, p: true, fr: 'Le Loup, la voyant entrer, lui dit en se cachant dans le lit, sous la couverture : Mets la galette et le petit pot de beurre sur la huche, et viens te coucher avec moi.', pt: 'O Lobo, ao vê-la entrar, disse escondido na cama, debaixo do cobertor: Ponha a broa e o potinho de manteiga em cima da arca e venha se deitar comigo.' },
        { id: 25, fr: 'Le petit Chaperon rouge se déshabille, et va se mettre dans le lit, où elle fut bien étonnée de voir comment sa mère-grand était faite en son déshabillé.', pt: 'Chapeuzinho tira a roupa e vai para a cama, onde fica muito espantada ao ver como era a avó sem roupa.' },
        { id: 26, fr: '— Elle lui dit : Ma mère-grand, que vous avez de grands bras !', pt: '— Ela diz: Vovó, que braços grandes a senhora tem!' },
        { id: 27, fr: '— C’est pour mieux t’embrasser, ma fille !', pt: '— São para te abraçar melhor, minha filha!' },
        { id: 28, fr: '— Ma mère-grand, que vous avez de grandes jambes !', pt: '— Vovó, que pernas grandes a senhora tem!' },
        { id: 29, fr: '— C’est pour mieux courir, mon enfant !', pt: '— São para correr melhor, minha criança!' },
        { id: 30, fr: '— Ma mère-grand, que vous avez de grandes oreilles !', pt: '— Vovó, que orelhas grandes a senhora tem!' },
        { id: 31, fr: '— C’est pour mieux écouter, mon enfant !', pt: '— São para ouvir melhor, minha criança!' },
        { id: 32, fr: '— Ma mère-grand, que vous avez de grands yeux !', pt: '— Vovó, que olhos grandes a senhora tem!' },
        { id: 33, fr: '— C’est pour mieux te voir, mon enfant !', pt: '— São para te ver melhor, minha criança!' },
        { id: 34, fr: '— Ma mère-grand, que vous avez de grandes dents !', pt: '— Vovó, que dentes grandes a senhora tem!' },
        { id: 35, fr: '— C’est pour te manger !', pt: '— São para te comer!' },
        { id: 36, fr: 'Et, en disant ces mots, ce méchant Loup se jeta sur le petit Chaperon rouge, et la mangea.', pt: 'E, dizendo isso, o Lobo malvado se atirou sobre Chapeuzinho Vermelho e a comeu.' }
      ]
    }
  ]
};

export default PETIT_CHAPERON_ROUGE;
