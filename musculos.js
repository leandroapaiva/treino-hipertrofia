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
  }
};
