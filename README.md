# 🏋️ Treino Hipertrofia

Um app gratuito que guia o seu treino de musculação na academia, **de segunda a domingo**, na ordem certa para ganhar massa muscular.

Você abre, vê o treino do dia e vai marcando série por série. Funciona **sem internet**, instala no iPhone pela tela de início (sem App Store) e guarda seus dados **só no seu aparelho**.

### 👉 [Abrir o app](https://leandroapaiva.github.io/treino-hipertrofia/)

<p align="center">
  <img src="docs/tela-treino.webp" width="200" alt="Tela do treino do dia: Pernas A, com a semana e o aquecimento">
  <img src="docs/tela-exercicio.webp" width="200" alt="Cartões de exercício com ilustração, séries para marcar e campo de carga">
  <img src="docs/tela-criar-treino.webp" width="200" alt="Criar treino: escolha dos músculos Peito, Ombros e Tríceps">
  <img src="docs/tela-semana.webp" width="200" alt="Montar a semana: um treino para cada dia, com o botão Salvar semana fixo no rodapé">
</p>

---

## Feito para usar de verdade na academia

- **Letras grandes, botões grandes e contraste alto.** O app foi pensado também para quem enxerga pouco e para usar com uma mão só, entre uma série e outra.
- **Funciona offline.** Sinal fraco na academia não atrapalha.
- **Sem cadastro, sem anúncios, sem rastreamento.** Nada sai do seu celular.

## O que ele faz

**No treino**
- Abre direto no treino do dia, sempre na mesma ordem: aquecimento → exercícios pesados → isolados → abdômen → cardio leve → alongamento.
- Você toca em cada série para marcar; o **cronômetro de descanso** começa sozinho e avisa com bipe quando acabar.
- **Trocar**: aparelho ocupado? Cada exercício tem de 1 a 3 alternativas para o mesmo músculo.
- **Pular**: qualquer exercício pode ser pulado (e desfeito).
- **Carga única ou pirâmide**, com a última carga usada sempre à vista.
- **"Como foi?"**: depois do exercício, o app sugere se é hora de subir a carga.
- Ilustração de cada um dos **120 exercícios e alternativas**.

**Do seu jeito**
- **Criar treino**: escolha os músculos (peito, costas, ombros, braços, pernas, abdômen…) e o app monta a lista de exercícios. Dá para tirar, incluir e mudar a ordem.
- **Montar a semana**: escolha o treino de cada dia, do plano ou criado por você, com aviso se faltar descanso.
- **Nível** iniciante, intermediário ou avançado.

**Acompanhamento**
- Evolução de força, frequência, sequência de treinos e calendário.
- Séries por músculo na semana, peso e medidas, semana de descarga.
- Resumo para mostrar ao seu personal e backup dos dados.
- Envio da duração do treino ao **app Saúde** do iPhone (via Atalhos).

## Como instalar no celular

**iPhone**
1. Abra o [link do app](https://leandroapaiva.github.io/treino-hipertrofia/) no **Safari**.
2. Toque em **Compartilhar** (quadrado com a seta para cima).
3. Toque em **Adicionar à Tela de Início** → **Adicionar**.

**Android**: abra o link no **Chrome**, toque em **⋮** e depois em **Adicionar à tela inicial**.

O app se atualiza sozinho quando há versão nova.

---

## Quer melhorar o app? Venha junto! 🙌

O projeto é **aberto e gratuito**: qualquer pessoa pode baixar, usar, adaptar para o seu treino e mandar melhorias (só não pode ser usado para fins comerciais, veja a [licença](#licença)). Não precisa ser especialista: correção de texto, ideia de exercício e relato de problema também ajudam muito.

### Rodar no seu computador

Não tem instalação nem etapa de build: é HTML, CSS e JavaScript puros.

```bash
git clone https://github.com/leandroapaiva/treino-hipertrofia.git
cd treino-hipertrofia
python -m http.server 5317
```

Abra http://localhost:5317 no navegador. Para ver como fica no celular, use o modo de dispositivo do navegador (F12 → ícone de celular, largura 375 px).

### Ter a sua própria versão online

1. Clique em **Fork** no topo desta página.
2. No seu fork: **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**.
3. Em cerca de um minuto, o app estará em `https://SEU-USUARIO.github.io/treino-hipertrofia/`.

### Como o código está organizado

| Arquivo | O que tem |
|---|---|
| `plano.js` | O plano de treino: dias, exercícios, séries, repetições, descanso, dicas e alternativas. **Comece por aqui para mudar o treino.** |
| `musculos.js` | Grupos musculares, volume semanal recomendado e sugestões do "Criar treino". |
| `equipamento.js` | Equipamento de cada exercício. |
| `app.js` | Toda a lógica: telas, cronômetro, progresso e dados salvos no aparelho (`localStorage`). |
| `styles.css` | O visual (tema escuro, tamanhos grandes). |
| `index.html`, `manifest.webmanifest`, `icons/` | Página e instalação como app. |
| `sw.js` | Service worker: funcionamento offline e atualização automática. |
| `imagens/`, `imagens.js` | As ilustrações dos exercícios (WebP). |
| `tools/` | Scripts em Python para gerar ícones e ilustrações. |
| [`LEIA-ME.md`](LEIA-ME.md) | Guia detalhado de uso e de como gerar as ilustrações. |

### Passo a passo para contribuir

1. Faça um **fork** e crie uma branch: `git checkout -b minha-melhoria`.
2. Faça a mudança e teste no navegador, também na largura de celular (375 px).
3. Se mudou arquivos do app, **aumente a versão** em `sw.js` (`CACHE = 'treino-vNN'`) e em `app.js` (`APP_VERSION`), com o mesmo número. É isso que faz o app instalado se atualizar.
4. Abra um **Pull Request** contando o que mudou e como testou. Prints da tela ajudam muito.

Achou um problema ou teve uma ideia? [Abra uma issue](https://github.com/leandroapaiva/treino-hipertrofia/issues).

### Combinados do projeto

- **Acessibilidade em primeiro lugar.** Não diminuir letras nem botões (textos com pelo menos 15 px, botões com pelo menos 44 px de altura), manter contraste alto e não depender só de cor para passar informação.
- **Simples de abrir.** Sem frameworks, dependências ou etapa de build.
- **Privacidade.** Os dados ficam só no aparelho: nada de contas, servidores ou rastreamento.
- **Português do Brasil**, com textos curtos e diretos.
- **Treino com base em evidência.** Ao mudar séries, volume ou exercícios, explique o motivo no Pull Request.
- **Nunca envie chaves de API** (o arquivo `.env` já fica fora do Git).

### Ideias para começar

- Opção de **tamanho de letra** e tema claro de alto contraste.
- **Leitura em voz alta** do próximo exercício e do fim do descanso.
- **Tradução** para inglês e espanhol.
- Plano para **treinar em casa** (halteres, elásticos, peso do corpo).
- Exportar o histórico em **planilha (CSV)**.
- **Testes automáticos** das telas principais.
- Testar e ajustar no **Android**.

---

> ⚠️ Plano orientativo. Não substitui a orientação de um profissional de educação física ou de saúde.

## Licença

Copyright © 2026 leandroapaiva. Código, textos, plano de treino e ilustrações estão sob a licença [Creative Commons Atribuição-NãoComercial-CompartilhaIgual 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br) (CC BY-NC-SA 4.0). Veja o arquivo [LICENSE](LICENSE).

- ✅ **Pode:** usar, copiar e distribuir **de graça**, e modificar como quiser.
- ✅ **Precisa:** dar o crédito, com o link para este projeto, e manter a mesma licença nas versões modificadas que distribuir.
- 🚫 **Não pode:** uso comercial, como vender o app, cobrar pelo acesso ou incluí-lo em um produto ou serviço pago.

Quer usar comercialmente? [Abra uma issue](https://github.com/leandroapaiva/treino-hipertrofia/issues) para conversar com o autor.

Ao enviar um Pull Request, você concorda que a sua contribuição seja publicada sob a mesma licença.
