/*
 * Plano semanal de hipertrofia — divisão Empurrar / Puxar / Pernas (2× por semana).
 * Ordem de cada dia: aquecimento → compostos (pesados) → isolados → abdômen → cardio leve → alongamento.
 *
 * Os 6 treinos formam uma sequência (Empurrar A → Puxar A → Pernas A → Empurrar B → Puxar B → Pernas B)
 * distribuída de segunda a sábado; domingo é descanso. No app, “Trocar treino” muda por qual treino
 * a semana começa — os dias seguintes continuam a sequência.
 *
 * Campos dos exercícios:
 *   id      identificador único (não mude depois de usar — o histórico depende dele)
 *   nome    exercício principal do plano
 *   musc    músculo-alvo
 *   series  séries de trabalho (nível intermediário; o app ajusta para iniciante/avançado)
 *   reps    faixa de repetições
 *   desc    descanso entre séries, em segundos
 *   dicas   pontos-chave da execução
 *   alts    derivações: { nome, nota } — use quando o aparelho estiver ocupado ou para variar
 *   carga   false quando não faz sentido anotar carga (peso corporal / tempo)
 */
window.PLANO = {
  treinos: [
    /* ───────────────────────────── SEGUNDA ───────────────────────────── */
    {
      key: 'empA', tag: 'Peito',
      titulo: 'Empurrar A', foco: 'Peito · Ombros · Tríceps', duracao: '60–70 min',
      aquecimento: [
        { nome: 'Cardio leve', det: '5 min de bike ou elíptico em ritmo leve' },
        { nome: 'Mobilidade de ombros', det: 'Rotação com bastão ou elástico — 2 × 15' },
        { nome: 'Séries de aproximação', det: 'No supino: 1 × 15 bem leve e 1 × 8 com ~60% da carga de trabalho' }
      ],
      exercicios: [
        {
          id: 'seg-supino-reto', nome: 'Supino reto com barra', musc: 'Peitoral',
          series: 4, reps: '6–8', desc: 150,
          dicas: ['Escápulas “encaixadas” para trás e pés firmes no chão', 'Desça a barra até a linha do mamilo em 2–3 s', 'Cotovelos a ~45–60° do tronco, não totalmente abertos'],
          alts: [
            { nome: 'Supino reto com halteres', nota: 'Mais amplitude — boa opção se a barra estiver ocupada' },
            { nome: 'Supino reto na máquina', nota: 'Mais seguro para treinar pesado sem parceiro' },
            { nome: 'Supino reto no Smith', nota: 'Trajetória guiada — bom para iniciantes' }
          ]
        },
        {
          id: 'seg-supino-incl-halter', nome: 'Supino inclinado com halteres', musc: 'Peitoral superior',
          series: 3, reps: '8–10', desc: 90,
          dicas: ['Banco inclinado a 30–45°', 'Desça os halteres até a linha do peito, alongando bem', 'Suba aproximando os halteres, sem bater um no outro'],
          alts: [
            { nome: 'Supino inclinado com barra', nota: 'Permite usar mais carga' },
            { nome: 'Supino inclinado na máquina', nota: 'Mais estável; ótimo para chegar perto da falha' },
            { nome: 'Supino inclinado no Smith', nota: 'Trajetória guiada' }
          ]
        },
        {
          id: 'seg-voador', nome: 'Crucifixo na máquina (voador)', musc: 'Peitoral',
          series: 3, reps: '10–12', desc: 75,
          dicas: ['Cotovelos levemente flexionados e fixos', 'Segure 1 s com as mãos juntas', 'Volte devagar sentindo o peito alongar'],
          alts: [
            { nome: 'Crossover (polia alta)', nota: 'Tensão constante durante todo o movimento' },
            { nome: 'Crucifixo com halteres no banco reto', nota: 'Quando não houver máquina livre' }
          ]
        },
        {
          id: 'seg-desenv-halter', nome: 'Desenvolvimento com halteres (sentado)', musc: 'Ombros',
          series: 3, reps: '8–10', desc: 90,
          dicas: ['Encosto do banco a ~80–90°', 'Desça até os halteres ficarem na altura das orelhas', 'Não trave totalmente os cotovelos no topo'],
          alts: [
            { nome: 'Desenvolvimento na máquina', nota: 'Mais estável' },
            { nome: 'Desenvolvimento no Smith', nota: 'Trajetória guiada, permite mais carga' },
            { nome: 'Arnold press', nota: 'Maior amplitude, mais ênfase na parte da frente do ombro' }
          ]
        },
        {
          id: 'seg-elev-lateral', nome: 'Elevação lateral com halteres', musc: 'Ombro (lateral)',
          series: 3, reps: '12–15', desc: 60,
          dicas: ['Suba até a altura dos ombros, cotovelos levemente flexionados', 'Lidere o movimento com os cotovelos, não com as mãos', 'Sem balançar o tronco — carga moderada'],
          alts: [
            { nome: 'Elevação lateral na polia (unilateral)', nota: 'Tensão constante, inclusive embaixo' },
            { nome: 'Elevação lateral na máquina', nota: 'Fácil de manter a técnica' }
          ]
        },
        {
          id: 'seg-triceps-pulley', nome: 'Tríceps na polia (barra)', musc: 'Tríceps',
          series: 3, reps: '10–12', desc: 60,
          dicas: ['Cotovelos colados ao corpo', 'Estenda totalmente e contraia 1 s', 'Volte até ~90° sem mexer os ombros'],
          alts: [
            { nome: 'Tríceps na polia com corda', nota: 'Abra a corda no final para contrair mais' },
            { nome: 'Tríceps na máquina', nota: 'Mais estável' },
            { nome: 'Mergulho no banco', nota: 'Sem polia livre — use o peso do corpo' }
          ]
        },
        {
          id: 'seg-triceps-frances', nome: 'Tríceps francês com halter', musc: 'Tríceps (cabeça longa)',
          series: 3, reps: '10–12', desc: 60,
          dicas: ['Segure um halter com as duas mãos acima da cabeça', 'Desça atrás da cabeça alongando bem o tríceps', 'Cotovelos apontando para a frente'],
          alts: [
            { nome: 'Tríceps overhead na polia (corda)', nota: 'Tensão constante no alongamento' },
            { nome: 'Tríceps testa com barra W', nota: 'Clássico; cuidado com os cotovelos' }
          ]
        }
      ],
      abdomen: [
        {
          id: 'seg-prancha', nome: 'Prancha', musc: 'Core', series: 3, reps: '30–45 s', desc: 45, carga: false,
          dicas: ['Corpo alinhado da cabeça aos calcanhares', 'Contraia abdômen e glúteos', 'Não deixe o quadril cair'],
          alts: [
            { nome: 'Prancha com joelhos apoiados', nota: 'Para iniciantes' },
            { nome: 'Roda abdominal (ab wheel)', nota: 'Versão avançada' }
          ]
        }
      ],
      cardio: { nome: 'Cardio leve (opcional)', det: '10 min de caminhada na esteira inclinada ou bike, ritmo leve. Para ganhar massa, evite cardio longo e intenso.' },
      alongamento: [
        { nome: 'Peitoral na parede', det: '30 s cada lado' },
        { nome: 'Ombro (braço cruzado à frente)', det: '30 s cada lado' },
        { nome: 'Tríceps atrás da cabeça', det: '30 s cada lado' }
      ]
    },

    /* ───────────────────────────── TERÇA ───────────────────────────── */
    {
      key: 'puxA', tag: 'Costas',
      titulo: 'Puxar A', foco: 'Costas (largura) · Bíceps · Ombro posterior', duracao: '60–70 min',
      aquecimento: [
        { nome: 'Cardio leve', det: '5 min de remo ergômetro ou elíptico' },
        { nome: 'Abertura com elástico', det: 'Band pull-apart — 2 × 15' },
        { nome: 'Pendurar na barra', det: '2 × 20 s, relaxando os ombros' },
        { nome: 'Séries de aproximação', det: 'Na puxada: 1 × 12 leve antes das séries de trabalho' }
      ],
      exercicios: [
        {
          id: 'ter-puxada-aberta', nome: 'Puxada frontal aberta', musc: 'Dorsais',
          series: 4, reps: '8–10', desc: 120,
          dicas: ['Peito para cima, leve inclinação do tronco para trás', 'Puxe a barra até o alto do peito, levando os cotovelos para baixo', 'Suba controlando até alongar as costas'],
          alts: [
            { nome: 'Barra fixa (ou graviton)', nota: 'Mais difícil — use o graviton se não fizer 6 repetições' },
            { nome: 'Puxada com triângulo (pegada neutra)', nota: 'Mais confortável para os ombros' },
            { nome: 'Puxada unilateral na polia', nota: 'Ajuda a corrigir diferença entre os lados' }
          ]
        },
        {
          id: 'ter-remada-curvada', nome: 'Remada curvada com barra', musc: 'Costas (meio)',
          series: 4, reps: '6–8', desc: 120,
          dicas: ['Tronco inclinado ~45°, coluna neutra', 'Puxe a barra em direção ao umbigo', 'Aperte as escápulas no topo'],
          alts: [
            { nome: 'Remada cavalinho (T-bar)', nota: 'Pegada mais firme, permite carga alta' },
            { nome: 'Remada na máquina com apoio no peito', nota: 'Poupa a lombar' },
            { nome: 'Remada curvada com halteres', nota: 'Maior amplitude' }
          ]
        },
        {
          id: 'ter-remada-baixa', nome: 'Remada baixa sentado (triângulo)', musc: 'Costas',
          series: 3, reps: '10–12', desc: 90,
          dicas: ['Tronco firme, sem balançar', 'Puxe o triângulo até o abdômen', 'Na volta, deixe as escápulas se afastarem para alongar'],
          alts: [
            { nome: 'Remada sentada na máquina', nota: 'Mais estável' },
            { nome: 'Remada unilateral com halter (serrote)', nota: 'Sem polia livre' }
          ]
        },
        {
          id: 'ter-pullover', nome: 'Pullover na polia alta (braços estendidos)', musc: 'Dorsais',
          series: 3, reps: '12–15', desc: 60,
          dicas: ['Braços quase estendidos o tempo todo', 'Leve a barra/corda até as coxas usando as costas', 'Volte devagar até sentir o alongamento'],
          alts: [
            { nome: 'Pullover com halter no banco', nota: 'Quando a polia estiver ocupada' }
          ]
        },
        {
          id: 'ter-crucifixo-inverso', nome: 'Crucifixo inverso na máquina', musc: 'Ombro (posterior)',
          series: 3, reps: '12–15', desc: 60,
          dicas: ['Pegada neutra, braços quase estendidos', 'Abra os braços até a linha do corpo', 'Carga leve, foco na contração'],
          alts: [
            { nome: 'Face pull na polia (corda)', nota: 'Também fortalece o manguito rotador' },
            { nome: 'Crucifixo inverso com halteres (inclinado)', nota: 'Sem máquina' }
          ]
        },
        {
          id: 'ter-rosca-direta', nome: 'Rosca direta com barra', musc: 'Bíceps',
          series: 3, reps: '8–10', desc: 75,
          dicas: ['Cotovelos fixos ao lado do corpo', 'Sem jogar o tronco para trás', 'Desça controlando até quase estender'],
          alts: [
            { nome: 'Rosca direta com barra W', nota: 'Mais confortável para os punhos' },
            { nome: 'Rosca na polia baixa', nota: 'Tensão constante' },
            { nome: 'Rosca alternada com halteres', nota: 'Um braço de cada vez' }
          ]
        },
        {
          id: 'ter-rosca-martelo', nome: 'Rosca martelo com halteres', musc: 'Bíceps e antebraço',
          series: 3, reps: '10–12', desc: 60,
          dicas: ['Pegada neutra (palmas viradas uma para a outra)', 'Suba sem girar o punho', 'Controle a descida'],
          alts: [
            { nome: 'Rosca martelo na polia com corda', nota: 'Tensão constante' },
            { nome: 'Rosca cruzada (cross body)', nota: 'Halter cruza em direção ao ombro oposto' }
          ]
        }
      ],
      abdomen: [
        {
          id: 'ter-abd-infra', nome: 'Elevação de pernas (abdominal infra)', musc: 'Abdômen inferior',
          series: 3, reps: '12–15', desc: 45, carga: false,
          dicas: ['Deitado no chão ou apoiado nas paralelas', 'Suba as pernas “enrolando” o quadril', 'Desça devagar sem arquear a lombar'],
          alts: [
            { nome: 'Abdominal infra no banco declinado', nota: 'Mais fácil de controlar' },
            { nome: 'Elevação de joelhos na barra fixa', nota: 'Versão avançada' }
          ]
        }
      ],
      cardio: { nome: 'Cardio leve (opcional)', det: '10 min de caminhada na esteira inclinada ou bike, ritmo leve.' },
      alongamento: [
        { nome: 'Dorsais (segurando no pilar/barra)', det: '30 s cada lado' },
        { nome: 'Bíceps na parede', det: '30 s cada lado' },
        { nome: 'Gato-camelo (coluna)', det: '10 repetições lentas' }
      ]
    },

    /* ───────────────────────────── QUARTA ───────────────────────────── */
    {
      key: 'perA', tag: 'Pernas',
      titulo: 'Pernas A', foco: 'Quadríceps · Glúteos · Panturrilha', duracao: '65–75 min',
      aquecimento: [
        { nome: 'Bike', det: '5–8 min em ritmo leve' },
        { nome: 'Agachamento sem peso', det: '2 × 15' },
        { nome: 'Afundo dinâmico', det: '10 passos com cada perna' },
        { nome: 'Séries de aproximação', det: 'No agachamento: 1 × 10 só com a barra e 1 × 6 com ~60% da carga' }
      ],
      exercicios: [
        {
          id: 'qua-agachamento', nome: 'Agachamento livre com barra', musc: 'Quadríceps e glúteos',
          series: 4, reps: '6–8', desc: 180,
          dicas: ['Pés na largura dos ombros, pontas levemente para fora', 'Desça com o peito aberto até a coxa ficar paralela ao chão (ou abaixo)', 'Joelhos acompanham a direção dos pés'],
          alts: [
            { nome: 'Agachamento no Smith', nota: 'Mais estável — bom para treinar sem parceiro' },
            { nome: 'Agachamento no hack', nota: 'Excelente para quadríceps, poupa a lombar' },
            { nome: 'Agachamento goblet com halter', nota: 'Para iniciantes aprenderem o movimento' }
          ]
        },
        {
          id: 'qua-legpress', nome: 'Leg press 45°', musc: 'Quadríceps',
          series: 4, reps: '10–12', desc: 120,
          dicas: ['Pés no meio da plataforma, na largura do quadril', 'Desça até ~90° no joelho sem tirar o quadril do banco', 'Não trave os joelhos no topo'],
          alts: [
            { nome: 'Leg press horizontal', nota: 'Se o 45° estiver ocupado' },
            { nome: 'Hack machine', nota: 'Mais ênfase em quadríceps' }
          ]
        },
        {
          id: 'qua-afundo', nome: 'Afundo / passada com halteres', musc: 'Quadríceps e glúteos',
          series: 3, reps: '10 cada perna', desc: 90,
          dicas: ['Passo largo, tronco ereto', 'Desça até o joelho de trás quase tocar o chão', 'Empurre o chão com o calcanhar da perna da frente'],
          alts: [
            { nome: 'Agachamento búlgaro', nota: 'Mais intenso — pé de trás apoiado no banco' },
            { nome: 'Afundo no Smith', nota: 'Mais equilíbrio' }
          ]
        },
        {
          id: 'qua-extensora', nome: 'Cadeira extensora', musc: 'Quadríceps',
          series: 3, reps: '12–15', desc: 60,
          dicas: ['Ajuste o encosto para o joelho ficar alinhado ao eixo da máquina', 'Segure 1 s lá em cima', 'Desça em 2–3 s'],
          alts: [
            { nome: 'Cadeira extensora unilateral', nota: 'Uma perna por vez' },
            { nome: 'Agachamento sissy', nota: 'Avançado — sem máquina' }
          ]
        },
        {
          id: 'qua-mesa-flexora', nome: 'Mesa flexora', musc: 'Posterior de coxa',
          series: 3, reps: '10–12', desc: 60,
          dicas: ['Quadril colado no banco', 'Flexione o máximo e segure 1 s', 'Desça controlando'],
          alts: [
            { nome: 'Cadeira flexora', nota: 'Sentado — alonga mais o posterior' },
            { nome: 'Flexora em pé unilateral', nota: 'Uma perna por vez' }
          ]
        },
        {
          id: 'qua-panturrilha-pe', nome: 'Panturrilha em pé (máquina)', musc: 'Panturrilha',
          series: 4, reps: '12–15', desc: 60,
          dicas: ['Desça o calcanhar o máximo e pause 1 s no alongamento', 'Suba na ponta dos pés e contraia 1 s', 'Sem quicar'],
          alts: [
            { nome: 'Panturrilha no leg press', nota: 'Quando a máquina estiver ocupada' },
            { nome: 'Panturrilha no Smith com step', nota: 'Use uma anilha como degrau' }
          ]
        }
      ],
      abdomen: [
        {
          id: 'qua-prancha-lateral', nome: 'Prancha lateral', musc: 'Oblíquos',
          series: 2, reps: '30 s cada lado', desc: 30, carga: false,
          dicas: ['Cotovelo embaixo do ombro', 'Quadril alto, corpo em linha reta', 'Respire normalmente'],
          alts: [
            { nome: 'Prancha lateral com joelhos apoiados', nota: 'Para iniciantes' },
            { nome: 'Pallof press na polia', nota: 'Anti-rotação, ótimo para o core' }
          ]
        }
      ],
      cardio: { nome: 'Cardio leve (opcional)', det: 'Hoje pode pular — o treino de pernas já é bem exigente. Se quiser, 10 min de caminhada leve.' },
      alongamento: [
        { nome: 'Quadríceps em pé', det: '30 s cada perna' },
        { nome: 'Posterior de coxa sentado', det: '30 s' },
        { nome: 'Glúteo (perna cruzada em “4”)', det: '30 s cada lado' },
        { nome: 'Panturrilha na parede', det: '30 s cada perna' }
      ]
    },

    /* ───────────────────────────── QUINTA ───────────────────────────── */
    {
      key: 'empB', tag: 'Ombros',
      titulo: 'Empurrar B', foco: 'Ombros · Peito · Tríceps', duracao: '60–70 min',
      aquecimento: [
        { nome: 'Cardio leve', det: '5 min de bike ou elíptico' },
        { nome: 'Rotação de ombros com elástico', det: '2 × 15' },
        { nome: 'Elevação lateral sem carga', det: '1 × 15 (ou com 1–2 kg)' },
        { nome: 'Séries de aproximação', det: 'No desenvolvimento: 1 × 12 leve' }
      ],
      exercicios: [
        {
          id: 'qui-desenv-smith', nome: 'Desenvolvimento no Smith (sentado)', musc: 'Ombros',
          series: 4, reps: '6–8', desc: 120,
          dicas: ['Barra desce até a altura do queixo', 'Abdômen contraído, sem arquear a lombar', 'Empurre para cima sem travar os cotovelos'],
          alts: [
            { nome: 'Desenvolvimento militar com barra (em pé)', nota: 'Exige mais do core' },
            { nome: 'Desenvolvimento com halteres', nota: 'Maior amplitude' },
            { nome: 'Desenvolvimento na máquina', nota: 'Mais estável' }
          ]
        },
        {
          id: 'qui-supino-halter', nome: 'Supino reto com halteres', musc: 'Peitoral',
          series: 3, reps: '8–10', desc: 90,
          dicas: ['Escápulas para trás e para baixo', 'Desça até alongar bem o peito', 'Suba aproximando os halteres'],
          alts: [
            { nome: 'Supino reto na máquina', nota: 'Mais estável' },
            { nome: 'Supino reto com barra', nota: 'Permite mais carga' },
            { nome: 'Flexão de braço (com anilha nas costas)', nota: 'Sem banco livre' }
          ]
        },
        {
          id: 'qui-elev-lateral-polia', nome: 'Elevação lateral na polia (unilateral)', musc: 'Ombro (lateral)',
          series: 4, reps: '12–15', desc: 60,
          dicas: ['Cabo passando à frente ou atrás do corpo', 'Suba até a altura do ombro', 'Desça devagar mantendo a tensão'],
          alts: [
            { nome: 'Elevação lateral com halteres', nota: 'Clássico' },
            { nome: 'Elevação lateral na máquina', nota: 'Fácil de manter a técnica' }
          ]
        },
        {
          id: 'qui-crossover-baixo', nome: 'Crossover (polia baixa → alta)', musc: 'Peitoral superior',
          series: 3, reps: '12–15', desc: 60,
          dicas: ['Polias na posição mais baixa', 'Suba as mãos em arco até a altura do queixo', 'Contraia 1 s com as mãos juntas'],
          alts: [
            { nome: 'Crucifixo inclinado com halteres', nota: 'Sem polia livre' },
            { nome: 'Voador (peck deck)', nota: 'Mais estável' }
          ]
        },
        {
          id: 'qui-paralelas', nome: 'Mergulho nas paralelas', musc: 'Peito e tríceps',
          series: 3, reps: '8–12', desc: 90,
          dicas: ['Incline o tronco à frente para trabalhar mais o peito', 'Desça até ~90° no cotovelo', 'Ficou fácil? Adicione carga com cinto'],
          alts: [
            { nome: 'Mergulho no graviton (assistido)', nota: 'Se ainda não faz 8 repetições' },
            { nome: 'Mergulho na máquina', nota: 'Carga ajustável' },
            { nome: 'Mergulho no banco', nota: 'Mais leve, foco em tríceps' }
          ]
        },
        {
          id: 'qui-triceps-corda', nome: 'Tríceps na polia com corda', musc: 'Tríceps',
          series: 3, reps: '12–15', desc: 60,
          dicas: ['Cotovelos fixos ao lado do corpo', 'Abra a corda no final do movimento', 'Contraia 1 s embaixo'],
          alts: [
            { nome: 'Tríceps na polia com barra V', nota: 'Permite mais carga' },
            { nome: 'Tríceps unilateral com pegada invertida', nota: 'Um braço por vez' }
          ]
        },
        {
          id: 'qui-triceps-testa', nome: 'Tríceps testa com barra W', musc: 'Tríceps (cabeça longa)',
          series: 3, reps: '10–12', desc: 60,
          dicas: ['Deitado no banco, braços apontando para o teto', 'Desça a barra em direção à testa (ou atrás da cabeça)', 'Mova só os antebraços'],
          alts: [
            { nome: 'Tríceps francês com halter', nota: 'Sentado ou em pé' },
            { nome: 'Tríceps overhead na polia (corda)', nota: 'Tensão constante' }
          ]
        }
      ],
      abdomen: [
        {
          id: 'qui-abd-polia', nome: 'Abdominal na polia (ajoelhado)', musc: 'Abdômen',
          series: 3, reps: '12–15', desc: 45,
          dicas: ['Ajoelhado, corda atrás da cabeça', 'Enrole a coluna levando os cotovelos em direção aos joelhos', 'Não puxe com os braços'],
          alts: [
            { nome: 'Abdominal na máquina', nota: 'Carga ajustável' },
            { nome: 'Abdominal supra no solo', nota: 'Sem equipamento' }
          ]
        }
      ],
      cardio: { nome: 'Cardio leve (opcional)', det: '10 min de caminhada na esteira inclinada ou bike, ritmo leve.' },
      alongamento: [
        { nome: 'Ombro (braço cruzado à frente)', det: '30 s cada lado' },
        { nome: 'Peitoral na parede', det: '30 s cada lado' },
        { nome: 'Tríceps atrás da cabeça', det: '30 s cada lado' }
      ]
    },

    /* ───────────────────────────── SEXTA ───────────────────────────── */
    {
      key: 'puxB', tag: 'Costas',
      titulo: 'Puxar B', foco: 'Costas (espessura) · Trapézio · Bíceps', duracao: '60–70 min',
      aquecimento: [
        { nome: 'Cardio leve', det: '5 min de remo ergômetro ou elíptico' },
        { nome: 'Abertura com elástico', det: 'Band pull-apart — 2 × 15' },
        { nome: 'Pendurar na barra', det: '2 × 20 s' },
        { nome: 'Séries de aproximação', det: '1 × 8 leve na barra fixa ou puxada' }
      ],
      exercicios: [
        {
          id: 'sex-barra-supinada', nome: 'Barra fixa supinada (ou graviton)', musc: 'Dorsais e bíceps',
          series: 4, reps: '6–10', desc: 120,
          dicas: ['Palmas viradas para você, mãos na largura dos ombros', 'Suba até o queixo passar a barra', 'Desça até estender os braços'],
          alts: [
            { nome: 'Puxada supinada na polia', nota: 'Se ainda não faz barra fixa' },
            { nome: 'Graviton (barra assistida)', nota: 'Diminua a ajuda com o tempo' },
            { nome: 'Puxada com triângulo (pegada neutra)', nota: 'Confortável para os ombros' }
          ]
        },
        {
          id: 'sex-remada-cavalinho', nome: 'Remada cavalinho (T-bar)', musc: 'Costas (meio)',
          series: 4, reps: '8–10', desc: 120,
          dicas: ['Tronco firme, coluna neutra', 'Puxe em direção ao abdômen', 'Aperte as escápulas no topo'],
          alts: [
            { nome: 'Remada curvada com barra', nota: 'Clássico' },
            { nome: 'Remada na máquina com apoio no peito', nota: 'Poupa a lombar' }
          ]
        },
        {
          id: 'sex-serrote', nome: 'Remada unilateral com halter (serrote)', musc: 'Dorsais',
          series: 3, reps: '10–12 cada lado', desc: 75,
          dicas: ['Joelho e mão apoiados no banco', 'Puxe o halter em direção ao quadril', 'Alongue bem embaixo'],
          alts: [
            { nome: 'Remada unilateral na máquina', nota: 'Mais estável' },
            { nome: 'Remada baixa unilateral na polia', nota: 'Tensão constante' }
          ]
        },
        {
          id: 'sex-face-pull', nome: 'Face pull na polia (corda)', musc: 'Ombro posterior e manguito',
          series: 3, reps: '15', desc: 60,
          dicas: ['Polia na altura do rosto', 'Puxe a corda em direção à testa, abrindo as mãos', 'Mantenha os cotovelos altos'],
          alts: [
            { nome: 'Crucifixo inverso na máquina', nota: 'Mais estável' },
            { nome: 'Crucifixo inverso com halteres', nota: 'Sem polia livre' }
          ]
        },
        {
          id: 'sex-encolhimento', nome: 'Encolhimento com halteres', musc: 'Trapézio',
          series: 3, reps: '12–15', desc: 60,
          dicas: ['Braços estendidos ao lado do corpo', 'Suba os ombros em direção às orelhas', 'Segure 1–2 s no topo, sem girar os ombros'],
          alts: [
            { nome: 'Encolhimento com barra', nota: 'Permite mais carga' },
            { nome: 'Encolhimento no Smith', nota: 'Mais estável' }
          ]
        },
        {
          id: 'sex-rosca-scott', nome: 'Rosca Scott (barra W ou máquina)', musc: 'Bíceps',
          series: 3, reps: '10–12', desc: 75,
          dicas: ['Axilas apoiadas no topo do banco', 'Não estenda de forma brusca no final', 'Contraia 1 s em cima'],
          alts: [
            { nome: 'Rosca Scott unilateral com halter', nota: 'Um braço por vez' },
            { nome: 'Rosca concentrada', nota: 'Sentado, cotovelo apoiado na coxa' }
          ]
        },
        {
          id: 'sex-rosca-inclinada', nome: 'Rosca inclinada com halteres', musc: 'Bíceps (cabeça longa)',
          series: 3, reps: '10–12', desc: 60,
          dicas: ['Banco a ~45°, braços pendurados atrás do corpo', 'Suba sem trazer os cotovelos para a frente', 'Desça até alongar totalmente'],
          alts: [
            { nome: 'Rosca na polia de costas (bayesian)', nota: 'Alongamento máximo com tensão constante' },
            { nome: 'Rosca alternada com halteres', nota: 'Clássico' }
          ]
        }
      ],
      abdomen: [
        {
          id: 'sex-prancha', nome: 'Prancha', musc: 'Core', series: 3, reps: '45–60 s', desc: 45, carga: false,
          dicas: ['Corpo alinhado da cabeça aos calcanhares', 'Contraia abdômen e glúteos', 'Não deixe o quadril cair'],
          alts: [
            { nome: 'Prancha com joelhos apoiados', nota: 'Para iniciantes' },
            { nome: 'Roda abdominal (ab wheel)', nota: 'Versão avançada' }
          ]
        }
      ],
      cardio: { nome: 'Cardio leve (opcional)', det: '10 min de caminhada na esteira inclinada ou bike, ritmo leve.' },
      alongamento: [
        { nome: 'Dorsais (segurando no pilar/barra)', det: '30 s cada lado' },
        { nome: 'Bíceps na parede', det: '30 s cada lado' },
        { nome: 'Trapézio (inclinar a cabeça para o lado)', det: '30 s cada lado' }
      ]
    },

    /* ───────────────────────────── SÁBADO ───────────────────────────── */
    {
      key: 'perB', tag: 'Glúteos',
      titulo: 'Pernas B', foco: 'Posterior de coxa · Glúteos · Panturrilha', duracao: '60–70 min',
      aquecimento: [
        { nome: 'Bike', det: '5–8 min em ritmo leve' },
        { nome: 'Ponte de glúteo sem peso', det: '2 × 15' },
        { nome: 'Mobilidade de quadril', det: '“Bom dia” sem peso — 2 × 10' },
        { nome: 'Séries de aproximação', det: 'No stiff: 1 × 10 leve' }
      ],
      exercicios: [
        {
          id: 'sab-stiff', nome: 'Stiff com barra', musc: 'Posterior de coxa e glúteos',
          series: 4, reps: '8–10', desc: 120,
          dicas: ['Joelhos levemente flexionados e fixos', 'Leve o quadril para trás com a barra rente às pernas', 'Desça até sentir o posterior alongar, coluna sempre neutra'],
          alts: [
            { nome: 'Stiff com halteres', nota: 'Mais fácil de aprender' },
            { nome: 'Levantamento terra romeno no Smith', nota: 'Mais estável' }
          ]
        },
        {
          id: 'sab-hip-thrust', nome: 'Elevação pélvica (hip thrust) com barra', musc: 'Glúteos',
          series: 4, reps: '8–12', desc: 90,
          dicas: ['Costas apoiadas no banco na altura das escápulas', 'Suba até o quadril alinhar com o tronco', 'Contraia os glúteos 1 s no topo, queixo para baixo'],
          alts: [
            { nome: 'Elevação pélvica na máquina', nota: 'Montagem rápida' },
            { nome: 'Elevação pélvica no Smith', nota: 'Mais estável' },
            { nome: 'Ponte de glúteo com halter', nota: 'Para iniciantes' }
          ]
        },
        {
          id: 'sab-legpress-alto', nome: 'Leg press com pés altos', musc: 'Glúteos e posterior',
          series: 3, reps: '10–12', desc: 90,
          dicas: ['Pés no alto da plataforma, um pouco mais afastados', 'Desça fundo sem tirar o quadril do banco', 'Empurre com os calcanhares'],
          alts: [
            { nome: 'Agachamento sumô com halter', nota: 'Sem leg press livre' },
            { nome: 'Agachamento búlgaro', nota: 'Mais ênfase em glúteo' }
          ]
        },
        {
          id: 'sab-cadeira-flexora', nome: 'Cadeira flexora', musc: 'Posterior de coxa',
          series: 3, reps: '10–12', desc: 60,
          dicas: ['Ajuste o rolo logo acima dos calcanhares', 'Flexione o máximo e segure 1 s', 'Volte controlando'],
          alts: [
            { nome: 'Mesa flexora', nota: 'Deitado' },
            { nome: 'Flexora em pé unilateral', nota: 'Uma perna por vez' }
          ]
        },
        {
          id: 'sab-abdutora', nome: 'Cadeira abdutora', musc: 'Glúteo médio',
          series: 3, reps: '15–20', desc: 60,
          dicas: ['Incline levemente o tronco à frente para focar no glúteo', 'Abra as pernas e segure 1 s', 'Volte devagar'],
          alts: [
            { nome: 'Abdução na polia (em pé)', nota: 'Uma perna por vez' },
            { nome: 'Abdução com mini band', nota: 'Sem máquina' }
          ]
        },
        {
          id: 'sab-panturrilha-sentado', nome: 'Panturrilha sentado', musc: 'Panturrilha (sóleo)',
          series: 4, reps: '15–20', desc: 45,
          dicas: ['Pausa de 1 s embaixo, no alongamento', 'Suba o máximo e contraia', 'Ritmo controlado'],
          alts: [
            { nome: 'Panturrilha no leg press', nota: 'Quando a máquina estiver ocupada' },
            { nome: 'Panturrilha em pé', nota: 'Mais ênfase no gastrocnêmio' }
          ]
        }
      ],
      abdomen: [
        {
          id: 'sab-abd-supra', nome: 'Abdominal supra (crunch)', musc: 'Abdômen',
          series: 3, reps: '15–20', desc: 45, carga: false,
          dicas: ['Lombar apoiada no chão', 'Suba enrolando a coluna, sem puxar o pescoço', 'Expire ao subir'],
          alts: [
            { nome: 'Abdominal na máquina', nota: 'Carga ajustável' },
            { nome: 'Abdominal na polia (ajoelhado)', nota: 'Carga progressiva' }
          ]
        }
      ],
      cardio: { nome: 'Cardio leve (opcional)', det: '10 min de caminhada leve ou bike.' },
      alongamento: [
        { nome: 'Posterior de coxa sentado', det: '30 s' },
        { nome: 'Glúteo (perna cruzada em “4”)', det: '30 s cada lado' },
        { nome: 'Flexor do quadril (posição de afundo)', det: '30 s cada lado' },
        { nome: 'Panturrilha na parede', det: '30 s cada perna' }
      ]
    },

    /* ───────────────────────────── DOMINGO ───────────────────────────── */
    {
      key: 'desc', tag: 'Folga',
      titulo: 'Descanso', foco: 'Recuperação — é aqui que o músculo cresce', duracao: 'Dia livre',
      descanso: true,
      itens: [
        { nome: 'Sem musculação hoje', det: 'O músculo cresce durante a recuperação, não durante o treino.' },
        { nome: 'Caminhada leve (opcional)', det: '20–30 min ao ar livre ou na esteira.' },
        { nome: 'Alongamento e mobilidade', det: '10 min: quadril, ombros e coluna.' },
        { nome: 'Bater a proteína do dia', det: '1,6–2,2 g por kg de peso corporal (veja a calculadora em Dicas).' },
        { nome: 'Dormir 7–9 horas', det: 'Sono é quando o corpo libera mais hormônio de crescimento.' },
        { nome: 'Planejar as refeições da semana', det: 'Deixe marmitas e lanches prontos para não pular refeição.' }
      ]
    }
  ]
};
