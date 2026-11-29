/**
 * Jean de La Fontaine — três fábulas (domínio público).
 * Texto: Fables de La Fontaine, éd. Barbin (1668 / 1678), Wikisource; grafia modernizada
 * (só a ortografia: "Eſté" → "été", "payray" → "paierai", "Hé bien" → "Eh bien"; as palavras não mudam).
 * Tradução para o português: livre, frase a frase, feita para o app.
 * `\n` marca a quebra de verso; `p: true` abre um novo parágrafo/estrofe.
 */
export const FABLES_LA_FONTAINE = {
  id: 'fables-la-fontaine',
  title: 'Fables',
  author: 'Jean de La Fontaine',
  year: 1668,
  level: 'B1',
  verse: true,
  description: 'Três fábulas em verso, curtas e cheias de ritmo: ótimas para ouvir e repetir em voz alta.',
  cover: { from: '#c9a14a', to: '#8a6a24', ink: '#2b1d07', ornament: 'feather' },
  source: { label: 'Wikisource — Fables de La Fontaine (éd. Barbin)', url: 'https://fr.wikisource.org/wiki/Fables_de_La_Fontaine_(%C3%A9d._Barbin)' },
  chapters: [
    {
      id: 'cigale',
      title: 'La Cigale et la Fourmi',
      sentences: [
        { id: 1, p: true, fr: 'La Cigale, ayant chanté\nTout l’été,\nSe trouva fort dépourvue\nQuand la bise fut venue :', pt: 'A Cigarra, tendo cantado / o verão inteiro, / viu-se sem nada / quando chegou o vento frio:' },
        { id: 2, fr: 'Pas un seul petit morceau\nDe mouche ou de vermisseau.', pt: 'Nem um pedacinho / de mosca ou de minhoca.' },
        { id: 3, fr: 'Elle alla crier famine\nChez la Fourmi sa voisine,\nLa priant de lui prêter\nQuelque grain pour subsister\nJusqu’à la saison nouvelle.', pt: 'Foi chorar de fome / na casa da Formiga, sua vizinha, / pedindo que lhe emprestasse / algum grão para sobreviver / até a nova estação.' },
        { id: 4, fr: 'Je vous paierai, lui dit-elle,\nAvant l’Oût, foi d’animal,\nIntérêt et principal.', pt: 'Eu lhe pago, disse ela, / antes de agosto, palavra de bicho, / juros e capital.' },
        { id: 5, p: true, fr: 'La Fourmi n’est pas prêteuse ;\nC’est là son moindre défaut.', pt: 'A Formiga não é de emprestar: / esse é o menor dos seus defeitos.' },
        { id: 6, fr: 'Que faisiez-vous au temps chaud ?\nDit-elle à cette emprunteuse.', pt: 'O que você fazia no tempo quente? / perguntou ela à pedinte.' },
        { id: 7, fr: 'Nuit et jour à tout venant\nJe chantais, ne vous déplaise.', pt: 'Noite e dia, para quem passasse, / eu cantava, se não se importa.' },
        { id: 8, fr: 'Vous chantiez ? j’en suis fort aise.\nEh bien, dansez maintenant.', pt: 'Você cantava? Que bom para você. / Pois agora, dance.' }
      ]
    },
    {
      id: 'corbeau',
      title: 'Le Corbeau et le Renard',
      sentences: [
        { id: 1, p: true, fr: 'Maître Corbeau, sur un arbre perché,\nTenait en son bec un fromage.', pt: 'Mestre Corvo, empoleirado numa árvore, / segurava no bico um queijo.' },
        { id: 2, fr: 'Maître Renard, par l’odeur alléché,\nLui tint à peu près ce langage :', pt: 'Mestre Raposo, atraído pelo cheiro, / falou-lhe mais ou menos assim:' },
        { id: 3, fr: 'Et bonjour, Monsieur du Corbeau.\nQue vous êtes joli ! que vous me semblez beau !', pt: 'E bom dia, Senhor Corvo! / Como o senhor é bonito! Como me parece belo!' },
        { id: 4, fr: 'Sans mentir, si votre ramage\nSe rapporte à votre plumage,\nVous êtes le Phénix des hôtes de ces bois.', pt: 'Sem mentira: se o seu canto / estiver à altura da sua plumagem, / o senhor é a Fênix dos habitantes destes bosques.' },
        { id: 5, p: true, fr: 'À ces mots le Corbeau ne se sent pas de joie :\nEt pour montrer sa belle voix,\nIl ouvre un large bec, laisse tomber sa proie.', pt: 'Ao ouvir isso, o Corvo não cabe em si de alegria: / e, para mostrar sua bela voz, / abre o bico e deixa cair a presa.' },
        { id: 6, fr: 'Le Renard s’en saisit, et dit : Mon bon Monsieur,\nApprenez que tout flatteur\nVit aux dépens de celui qui l’écoute.', pt: 'O Raposo pega o queijo e diz: Meu bom senhor, / aprenda que todo bajulador / vive às custas de quem lhe dá ouvidos.' },
        { id: 7, fr: 'Cette leçon vaut bien un fromage sans doute.', pt: 'Esta lição vale bem um queijo, sem dúvida.' },
        { id: 8, p: true, fr: 'Le Corbeau honteux et confus\nJura, mais un peu tard, qu’on ne l’y prendrait plus.', pt: 'O Corvo, envergonhado e confuso, / jurou, mas um pouco tarde, que não cairia mais nessa.' }
      ]
    },
    {
      id: 'lievre',
      title: 'Le Lièvre et la Tortue',
      sentences: [
        { id: 1, p: true, fr: 'Rien ne sert de courir ; il faut partir à point.', pt: 'Não adianta correr; é preciso sair na hora certa.' },
        { id: 2, fr: 'Le Lièvre et la Tortue en sont un témoignage.', pt: 'A Lebre e a Tartaruga são prova disso.' },
        { id: 3, fr: 'Gageons, dit celle-ci, que vous n’atteindrez point\nSitôt que moi ce but.', pt: 'Aposto, disse a Tartaruga, que você não chega / àquela meta antes de mim.' },
        { id: 4, fr: 'Sitôt ? Êtes-vous sage ?\nRepartit l’animal léger.', pt: 'Antes de você? Você está bem da cabeça? / retrucou o animal ligeiro.' },
        { id: 5, fr: 'Ma commère, il vous faut purger\nAvec quatre grains d’ellébore.', pt: 'Comadre, você precisa se tratar / com quatro grãos de heléboro (o remédio da loucura).' },
        { id: 6, fr: 'Sage ou non, je parie encore.', pt: 'Bem da cabeça ou não, eu aposto assim mesmo.' },
        { id: 7, p: true, fr: 'Ainsi fut fait : et de tous deux\nOn mit près du but les enjeux :\nSavoir quoi, ce n’est pas l’affaire,\nNi de quel juge l’on convint.', pt: 'Assim foi feito: e das duas / puseram as apostas perto da meta: / o que era, não vem ao caso, / nem que juiz escolheram.' },
        { id: 8, fr: 'Notre Lièvre n’avait que quatre pas à faire ;\nJ’entends de ceux qu’il fait lorsque près d’être atteint,\nIl s’éloigne des chiens, les renvoie aux Calendes,\nEt leur fait arpenter les Landes.', pt: 'Nossa Lebre só tinha quatro passos a dar; / digo, daqueles que dá quando, quase alcançada, / foge dos cães, deixa-os para trás de vez / e os faz percorrer os campos.' },
        { id: 9, fr: 'Ayant, dis-je, du temps de reste pour brouter,\nPour dormir, et pour écouter\nD’où vient le vent, il laisse la Tortue\nAller son train de Sénateur.', pt: 'Tendo, como eu dizia, tempo de sobra para pastar, / para dormir e para ver / de onde vem o vento, deixa a Tartaruga / seguir seu passo de senador.' },
        { id: 10, fr: 'Elle part, elle s’évertue ;\nElle se hâte avec lenteur.', pt: 'Ela parte, ela se esforça; / ela se apressa devagar.' },
        { id: 11, p: true, fr: 'Lui cependant méprise une telle victoire,\nTient la gageure à peu de gloire,\nCroit qu’il y va de son honneur\nDe partir tard.', pt: 'A Lebre, porém, despreza uma vitória dessas, / acha que a aposta dá pouca glória / e que sua honra exige / sair tarde.' },
        { id: 12, fr: 'Il broute, il se repose,\nIl s’amuse à toute autre chose\nQu’à la gageure.', pt: 'Ela pasta, descansa, / distrai-se com tudo / menos com a aposta.' },
        { id: 13, fr: 'À la fin quand il vit\nQue l’autre touchait presque au bout de la carrière,\nIl partit comme un trait ; mais les élans qu’il fit\nFurent vains ; la Tortue arriva la première.', pt: 'No fim, quando viu / que a outra quase tocava o fim da pista, / partiu como uma flecha; mas os saltos que deu / foram em vão: a Tartaruga chegou primeiro.' },
        { id: 14, p: true, fr: 'Eh bien, lui cria-t-elle, avais-je pas raison ?\nDe quoi vous sert votre vitesse ?\nMoi l’emporter ! et que serait-ce\nSi vous portiez une maison ?', pt: 'E então, gritou ela, eu não tinha razão? / De que lhe serve a sua velocidade? / Eu, vencer! E o que seria / se você carregasse uma casa?' }
      ]
    }
  ]
};

export default FABLES_LA_FONTAINE;
