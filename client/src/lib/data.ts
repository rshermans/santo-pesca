export type Question = {
  id: number;
  type: 'quiz' | 'verse';
  question: string;
  options: string[];
  correctAnswer: string;
  points: number;
};

export const STATIC_QUESTIONS: Question[] = [
  {
    id: 1,
    type: 'quiz',
    question: "O peixe Tobias é usado por Santo António para simbolizar o quê face às 'cegueiras' do mundo?",
    options: ["Um remédio que cura a cegueira (fel do peixe)", "O castigo dos pecadores", "A fúria dos mares turbulentos", "A beleza da criação divina"],
    correctAnswer: "Um remédio que cura a cegueira (fel do peixe)",
    points: 100
  },
  {
    id: 2,
    type: 'quiz',
    question: "Qual o defeito do peixe Voador, segundo a crítica barrosa do orador?",
    options: ["Vaidade e Ambição desmedida", "Preguiça", "Inveja", "Avareza e Gula"],
    correctAnswer: "Vaidade e Ambição desmedida",
    points: 100
  },
  {
    id: 3,
    type: 'quiz',
    question: "A Rémora é um peixe pequeno, mas Santo António exalta-a porquê?",
    options: ["Tem a força para travar uma nau, guiando-a na tempestade (a força da palavra de Deus)", "Canta para embalar os marinheiros", "Esconde-se dos peixes maiores (Humildade)", "Limpa os oceanos do lixo humano"],
    correctAnswer: "Tem a força para travar uma nau, guiando-a na tempestade (a força da palavra de Deus)",
    points: 100
  },
  {
    id: 4,
    type: 'quiz',
    question: "Quando o orador ataca os peixes que 'se comem uns aos outros', a que conceito literário e social recorre?",
    options: ["Antropomorfismo alegórico, criticando os colonos exploradores", "Ironia suave sobre a biologia animal", "Hipérbole poética, elogiando a cadeia alimentar", "Eufemismo, atenuando a violência humana"],
    correctAnswer: "Antropomorfismo alegórico, criticando os colonos exploradores",
    points: 100
  },
  {
    id: 5,
    type: 'quiz',
    question: "O Torpedo dá descargas elétricas. Esta metáfora visa quem na sociedade do Maranhão?",
    options: ["Os pregadores e homens de bem, que devem dar 'choques' de luz e verdade", "Os perigos letais que espreitam nos rios", "Os cobradores de impostos que roubam o povo", "Os escravos que se rebelam contra os senhores"],
    correctAnswer: "Os pregadores e homens de bem, que devem dar 'choques' de luz e verdade",
    points: 100
  },
  {
    id: 6,
    type: 'quiz',
    question: "O polvo é o grande símbolo de hipocrisia e traição porque...",
    options: ["Se camufla e liberta tinta, tal como Judas que era amigo de Cristo", "Vive nas profundezas e foge da luz de Deus", "Muda de tamanho conforme a necessidade (avareza)", "Tem muitos braços, representando a luxúria"],
    correctAnswer: "Se camufla e liberta tinta, tal como Judas que era amigo de Cristo",
    points: 100
  },
  {
    id: 7,
    type: 'quiz',
    question: "O Quatro-olhos vigia cima e baixo (céu e inferno/mar). Esta virtude representa...",
    options: ["A Prudência de olhar para o Céu e para o Inferno em simultâneo", "A avareza de contar todo o dinheiro", "A covardia militar, evitando o perigo de todos os lados", "A visão divina onipresente que tudo julga"],
    correctAnswer: "A Prudência de olhar para o Céu e para o Inferno em simultâneo",
    points: 100
  },
  {
    id: 8,
    type: 'quiz',
    question: "No Sermão, a audiência verdadeira de Santo António são afinal...",
    options: ["Os homens de São Luís do Maranhão, através da alegoria aos peixes", "Apenas os peixes do maranhão", "As aves do céu que sobrevoam a terra", "Os reis nativos das Américas"],
    correctAnswer: "Os homens de São Luís do Maranhão, através da alegoria aos peixes",
    points: 100
  }
];
