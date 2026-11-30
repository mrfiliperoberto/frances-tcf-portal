/**
 * Entrevistas de jogadores de futebol em francês, para shadowing com vídeo real.
 * Vídeos públicos dos canais oficiais (clubes, federação, TVs), testados num player embutido (alguns canais bloqueiam o embed).
 * `accent`: 'france' (francês da França) ou 'quebec' (francês do Québec / Canadá).
 * `level`: dificuldade estimada pela velocidade da fala e pelo vocabulário.
 */
export const SHADOWING_INTERVIEWS = [
  {
    id: 'kante-euro',
    youtubeId: 'Z-wBTflsV-c',
    player: "N'Golo Kanté",
    context: 'Seleção da França · FFF',
    accent: 'france',
    level: 'A2',
    duration: '3:13',
    tip: 'Fala calma e frases curtas: ótimo para começar.'
  },
  {
    id: 'kone-cfm',
    youtubeId: 'KmBrQTL6vFQ',
    player: 'Ismaël Koné',
    context: 'CF Montréal · após o jogo',
    accent: 'quebec',
    level: 'A2',
    duration: '1:52',
    tip: 'Entrevista curta de pós-jogo: o vocabulário que mais se repete no futebol.'
  },
  {
    id: 'griezmann-dazn',
    youtubeId: 'htCsFHcp9Mo',
    player: 'Antoine Griezmann',
    context: 'Copa del Rey · DAZN',
    accent: 'france',
    level: 'B1',
    duration: '2:44',
    tip: 'Ritmo rápido, mas frases simples. Faça o trecho em velocidade 0,75× primeiro.'
  },
  {
    id: 'david-prime',
    youtubeId: 'kWMzRkHQ9w0',
    player: 'Jonathan David',
    context: 'Canadense na Ligue 1 · Prime Video',
    accent: 'quebec',
    level: 'B1',
    duration: '3:13',
    tip: 'Cresceu em Ottawa: fala clara e pausada, boa ponte entre o francês do Canadá e o da França.'
  },
  {
    id: 'giroud-clairefontaine',
    youtubeId: 'rslBI36gU8U',
    player: 'Olivier Giroud',
    context: 'Seleção da França · um dia em Clairefontaine (FFF)',
    accent: 'france',
    level: 'B1',
    duration: '5:16',
    tip: 'Giroud conta o dia a dia da seleção: rotina, horários e verbos do cotidiano.'
  },
  {
    id: 'camavinga-omg',
    youtubeId: 'g_iOYlU1H8A',
    player: 'Eduardo Camavinga',
    context: 'Oh My Goal',
    accent: 'france',
    level: 'B1',
    duration: '4:19',
    tip: 'Tom descontraído e gírias leves: o francês falado de verdade pelos jovens.'
  },
  {
    id: 'lloris-fff',
    youtubeId: '7pF9H6IvWpg',
    player: 'Hugo Lloris',
    context: 'Federação Francesa · a grande entrevista',
    accent: 'france',
    level: 'B1',
    duration: '6:27',
    tip: 'Entrevista sentada, sem barulho: dá para pegar trechos longos sem perder nada.'
  },
  {
    id: 'piette-cafe',
    youtubeId: 'P84x5llwqFo',
    player: 'Samuel Piette',
    context: 'CF Montréal · conversa informal',
    accent: 'quebec',
    level: 'B1',
    duration: '8:13',
    tip: 'Quebequense: conversa descontraída, ótima para pegar a melodia do francês do Québec.'
  },
  {
    id: 'bombito-nice',
    youtubeId: 'cfKe6030mic',
    player: 'Moïse Bombito',
    context: 'OGC Nice · entrevista',
    accent: 'quebec',
    level: 'B1',
    duration: '8:14',
    tip: 'Montrealense jogando na França: um sotaque do Québec suavizado.'
  },
  {
    id: 'kone-radiocanada',
    youtubeId: 'z0CJf3a6Sb0',
    player: 'Ismaël Koné',
    context: 'Radio-Canada Sports',
    accent: 'quebec',
    level: 'B1',
    duration: '9:17',
    tip: 'Reportagem da Radio-Canada: o jornalista fala o francês “padrão” do Canadá.'
  },
  {
    id: 'piette-blessure',
    youtubeId: 'YrRm4sfwR9I',
    player: 'Samuel Piette',
    context: 'CF Montréal · lesão e superação',
    accent: 'quebec',
    level: 'B2',
    duration: '10:11',
    tip: 'Fala emotiva e espontânea, no ritmo natural do francês do Québec.'
  },
  {
    id: 'tchouameni-f24',
    youtubeId: 'EdAGUIC6IAg',
    player: 'Aurélien Tchouaméni',
    context: 'FRANCE 24',
    accent: 'france',
    level: 'B2',
    duration: '11:19',
    tip: 'Vocabulário mais elaborado e respostas longas e bem construídas.'
  },
  {
    id: 'dembele-conf',
    youtubeId: 'MEwUmj9ydrU',
    player: 'Ousmane Dembélé',
    context: 'PSG · coletiva de imprensa (L’Équipe)',
    accent: 'france',
    level: 'B2',
    duration: '11:28',
    tip: 'Coletiva de verdade: perguntas de vários jornalistas e respostas rápidas.'
  },
  {
    id: 'mbappe-rfi',
    youtubeId: '66ndJrF1zfs',
    player: 'Kylian Mbappé',
    context: 'RFI',
    accent: 'france',
    level: 'B2',
    duration: '11:40',
    tip: 'Mbappé fala rápido e articulado. Use o trecho repetido (A–B) em 0,75×.'
  },
  {
    id: 'david-radiocanada',
    youtubeId: 'ClnQ9tKgXNY',
    player: 'Jonathan David',
    context: 'Radio-Canada Sports · reportagem',
    accent: 'quebec',
    level: 'B2',
    duration: '21:46',
    tip: 'Reportagem longa: escolha um trecho por dia em vez de tentar tudo de uma vez.'
  }
];

export const INTERVIEW_ACCENTS = [
  { id: 'all', label: 'Todos' },
  { id: 'quebec', label: 'Québec / Canadá' },
  { id: 'france', label: 'França' }
];
