/* Volume semanal por grupo muscular.
 * faixa = séries de trabalho por semana recomendadas para hipertrofia (referência para quem treina
 * há mais de 6 meses; no nível iniciante o app usa ~70% da faixa).
 * exercicio = grupo principal de cada exercício do plano (as derivações contam para o mesmo grupo). */
window.MUSCULOS = {
  grupos: [
    { key: 'peito', nome: 'Peito', min: 12, max: 20 },
    { key: 'costas', nome: 'Costas', min: 16, max: 28 },
    { key: 'ombros', nome: 'Ombros', min: 12, max: 22 },
    { key: 'biceps', nome: 'Bíceps', min: 8, max: 16 },
    { key: 'triceps', nome: 'Tríceps', min: 8, max: 16 },
    { key: 'quadriceps', nome: 'Quadríceps', min: 12, max: 20 },
    { key: 'posterior', nome: 'Posterior de coxa', min: 10, max: 16 },
    { key: 'gluteos', nome: 'Glúteos', min: 10, max: 20 },
    { key: 'panturrilha', nome: 'Panturrilha', min: 8, max: 16 },
    { key: 'abdomen', nome: 'Abdômen', min: 8, max: 18 }
  ],
  exercicio: {
    // Empurrar A
    'seg-supino-reto': 'peito', 'seg-supino-incl-halter': 'peito', 'seg-voador': 'peito',
    'seg-desenv-halter': 'ombros', 'seg-elev-lateral': 'ombros',
    'seg-triceps-pulley': 'triceps', 'seg-triceps-frances': 'triceps', 'seg-prancha': 'abdomen',
    // Puxar A
    'ter-puxada-aberta': 'costas', 'ter-remada-curvada': 'costas', 'ter-remada-baixa': 'costas', 'ter-pullover': 'costas',
    'ter-crucifixo-inverso': 'ombros', 'ter-rosca-direta': 'biceps', 'ter-rosca-martelo': 'biceps', 'ter-abd-infra': 'abdomen',
    // Pernas A
    'qua-agachamento': 'quadriceps', 'qua-legpress': 'quadriceps', 'qua-afundo': 'quadriceps', 'qua-extensora': 'quadriceps',
    'qua-mesa-flexora': 'posterior', 'qua-panturrilha-pe': 'panturrilha', 'qua-prancha-lateral': 'abdomen',
    // Empurrar B
    'qui-desenv-smith': 'ombros', 'qui-supino-halter': 'peito', 'qui-elev-lateral-polia': 'ombros', 'qui-crossover-baixo': 'peito',
    'qui-paralelas': 'peito', 'qui-triceps-corda': 'triceps', 'qui-triceps-testa': 'triceps', 'qui-abd-polia': 'abdomen',
    // Puxar B
    'sex-barra-supinada': 'costas', 'sex-remada-cavalinho': 'costas', 'sex-serrote': 'costas', 'sex-face-pull': 'ombros',
    'sex-encolhimento': 'costas', 'sex-rosca-scott': 'biceps', 'sex-rosca-inclinada': 'biceps', 'sex-prancha': 'abdomen',
    // Pernas B
    'sab-stiff': 'posterior', 'sab-hip-thrust': 'gluteos', 'sab-legpress-alto': 'gluteos', 'sab-cadeira-flexora': 'posterior',
    'sab-abdutora': 'gluteos', 'sab-panturrilha-sentado': 'panturrilha', 'sab-abd-supra': 'abdomen'
  },

  /* Grupos para montar treinos personalizados (mais detalhados que os de volume).
   * regiao  onde aparece na tela de criação (sup = superiores, inf = inferiores, core)
   * curto   rótulo curto para a faixa de dias
   * peso    quanto do treino o grupo ocupa na sugestão (grupos grandes = mais exercícios)
   * ex      exercícios do plano na ordem de preferência — a sugestão pega os primeiros
   * alongar alongamento sugerido no fim do treino
   * A ordem da lista é a ordem do treino quando há vários grupos (pernas → peito/costas → ombros → braços). */
  alvos: [
    { key: 'quadriceps', nome: 'Quadríceps', curto: 'Quadríc.', regiao: 'inf', peso: 2,
      ex: ['qua-agachamento', 'qua-legpress', 'qua-extensora', 'qua-afundo'],
      alongar: { nome: 'Quadríceps em pé', det: '30 s cada perna' } },
    { key: 'posterior', nome: 'Posterior de coxa', curto: 'Posterior', regiao: 'inf', peso: 2,
      ex: ['sab-stiff', 'qua-mesa-flexora', 'sab-cadeira-flexora'],
      alongar: { nome: 'Posterior de coxa sentado', det: '30 s' } },
    { key: 'gluteos', nome: 'Glúteos', curto: 'Glúteos', regiao: 'inf', peso: 2,
      ex: ['sab-hip-thrust', 'sab-legpress-alto', 'sab-abdutora'],
      alongar: { nome: 'Glúteo (perna cruzada em “4”)', det: '30 s cada lado' } },
    { key: 'peito', nome: 'Peito', curto: 'Peito', regiao: 'sup', peso: 2,
      ex: ['seg-supino-reto', 'seg-supino-incl-halter', 'seg-voador', 'qui-paralelas', 'qui-supino-halter', 'qui-crossover-baixo'],
      alongar: { nome: 'Peitoral na parede', det: '30 s cada lado' } },
    { key: 'costas-largura', nome: 'Costas (largura)', curto: 'Costas', regiao: 'sup', peso: 2,
      ex: ['ter-puxada-aberta', 'sex-barra-supinada', 'ter-pullover'],
      alongar: { nome: 'Dorsais (segurando no pilar/barra)', det: '30 s cada lado' } },
    { key: 'costas-espessura', nome: 'Costas (espessura)', curto: 'Costas', regiao: 'sup', peso: 2,
      ex: ['ter-remada-curvada', 'ter-remada-baixa', 'sex-serrote', 'sex-remada-cavalinho'],
      alongar: { nome: 'Gato-camelo (coluna)', det: '10 repetições lentas' } },
    { key: 'ombros', nome: 'Ombros', curto: 'Ombros', regiao: 'sup', peso: 1.5,
      ex: ['seg-desenv-halter', 'seg-elev-lateral', 'qui-desenv-smith', 'qui-elev-lateral-polia'],
      alongar: { nome: 'Ombro (braço cruzado à frente)', det: '30 s cada lado' } },
    { key: 'trapezio', nome: 'Trapézio', curto: 'Trapézio', regiao: 'sup', peso: 1,
      ex: ['sex-encolhimento'],
      alongar: { nome: 'Trapézio (inclinar a cabeça para o lado)', det: '30 s cada lado' } },
    { key: 'ombro-posterior', nome: 'Ombro posterior', curto: 'Ombros', regiao: 'sup', peso: 1,
      ex: ['sex-face-pull', 'ter-crucifixo-inverso'],
      alongar: { nome: 'Ombro (braço cruzado à frente)', det: '30 s cada lado' } },
    { key: 'triceps', nome: 'Tríceps', curto: 'Tríceps', regiao: 'sup', peso: 1.5,
      ex: ['seg-triceps-pulley', 'qui-triceps-testa', 'seg-triceps-frances', 'qui-triceps-corda'],
      alongar: { nome: 'Tríceps atrás da cabeça', det: '30 s cada lado' } },
    { key: 'biceps', nome: 'Bíceps', curto: 'Bíceps', regiao: 'sup', peso: 1.5,
      ex: ['ter-rosca-direta', 'ter-rosca-martelo', 'sex-rosca-inclinada', 'sex-rosca-scott'],
      alongar: { nome: 'Bíceps na parede', det: '30 s cada lado' } },
    { key: 'panturrilha', nome: 'Panturrilha', curto: 'Panturr.', regiao: 'inf', peso: 1,
      ex: ['qua-panturrilha-pe', 'sab-panturrilha-sentado'],
      alongar: { nome: 'Panturrilha na parede', det: '30 s cada perna' } },
    { key: 'abdomen', nome: 'Abdômen', curto: 'Abdômen', regiao: 'core', peso: 1,
      ex: ['ter-abd-infra', 'sab-abd-supra', 'qui-abd-polia', 'seg-prancha', 'sex-prancha', 'qua-prancha-lateral'],
      alongar: { nome: 'Flexor do quadril (posição de afundo)', det: '30 s cada lado' } }
  ]
};
