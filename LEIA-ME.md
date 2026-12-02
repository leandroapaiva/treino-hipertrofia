# Treino Hipertrofia — app para iPhone

App que guia o treino na academia de **segunda a domingo**, na ordem certa, para ganho de massa.

## Como é o plano

| Dia | Treino | Foco |
|-----|--------|------|
| Segunda | Empurrar A | Peito · Ombros · Tríceps |
| Terça | Puxar A | Costas (largura) · Bíceps · Ombro posterior |
| Quarta | Pernas A | Quadríceps · Glúteos · Panturrilha |
| Quinta | Empurrar B | Ombros · Peito · Tríceps |
| Sexta | Puxar B | Costas (espessura) · Trapézio · Bíceps |
| Sábado | Pernas B | Posterior de coxa · Glúteos · Panturrilha |
| Domingo | Descanso | Recuperação (caminhada leve, alongamento, sono, alimentação) |

Cada dia segue sempre a mesma ordem: **aquecimento → exercícios pesados → isolados → abdômen → cardio leve → alongamento**.

A tabela acima é a ordem padrão. Para começar por outro treino (ex.: fez peito no sábado e hoje quer costas e bíceps), toque em **⇄ Trocar treino** no topo do dia: os dias seguintes continuam a sequência Empurrar → Puxar → Pernas e o domingo segue como descanso. A ordem atual aparece em **Dicas → Sua semana**.

## O que o app faz

- Abre direto no treino do dia e destaca com **AGORA** o próximo passo.
- Toque em cada série para marcar; o **cronômetro de descanso** começa sozinho e apita no fim.
- **Trocar**: cada exercício tem 1–3 derivações (para quando o aparelho estiver ocupado).
- **Pular**: cada exercício (e o aquecimento/alongamento) pode ser pulado e desfeito.
- **Criar treino**: em **⇄ Trocar treino → Criar treino**, escolha os músculos (peito, ombros, tríceps, costas, bíceps, quadríceps, glúteos, panturrilha…). O app sugere os exercícios, pesados → leves, e dá para tirar, incluir e reordenar. O treino criado aparece na troca de treino e pode ser editado depois (**✎ Editar treino**).
- **Minha semana**: em **Dicas → Sua semana → Montar minha semana** (ou na troca de treino), escolha o treino de cada dia, de segunda a domingo — do plano, criado por você ou descanso.
- **Carga**: anote o peso usado; o app mostra a última carga e a evolução na aba Progresso.
- **Dicas**: progressão de carga, alimentação (calculadora de proteína/água), sono e ajuste de nível (iniciante / intermediário / avançado).
- Funciona **offline** depois de instalado. Os dados ficam salvos só no próprio iPhone.

## Como instalar no iPhone (sem conta de desenvolvedor Apple)

É um *web app* (PWA): o iPhone instala pela tela de início, com ícone próprio e em tela cheia, sem App Store e sem expirar.

O iPhone precisa abrir o app por um endereço **https**, então os arquivos têm de ser hospedados uma vez em algum serviço gratuito.

**Opção A — GitHub Pages** (gratuito e permanente)
1. Crie uma conta em github.com (se ainda não tiver).
2. Faça um **Fork** deste repositório (ou crie um repositório público e envie todos os arquivos do projeto, incluindo as pastas `icons/` e `imagens/`).
3. No repositório: **Settings → Pages → Branch: main / (root) → Save**.
4. Em ~1 minuto o endereço fica pronto: `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

**Opção B — Netlify Drop**
1. Acesse app.netlify.com/drop e crie uma conta gratuita.
2. Arraste a pasta do projeto para a página.
3. Use o endereço `https://….netlify.app` que aparecer.

**No iPhone:**
1. Abra o endereço no **Safari**.
2. Toque em **Compartilhar** (quadrado com a seta para cima).
3. Toque em **Adicionar à Tela de Início** → **Adicionar**.
4. Abra o app pelo ícone **Treino** na tela de início.

## Editar o treino

Os exercícios estão em `plano.js` (séries, repetições, descanso, dicas e derivações).
Depois de alterar e publicar de novo, aumente a versão em `sw.js` (`treino-v15` → `treino-v16`) e em `app.js` (`APP_VERSION`, mesmo número) para o iPhone baixar a atualização.

Para testar no computador: `python -m http.server 5317` nesta pasta e abra http://localhost:5317.

Ícones: `python tools/gerar_icones.py`.

## Ilustrações dos exercícios

1. Abra `tools/prompts-imagens.html` (ou no site: `/tools/prompts-imagens.html`), copie o prompt de cada exercício e gere a imagem no ChatGPT.
2. Salve com o número do cartão (ex.: `016.png`) na pasta `imagens-chatgpt/` (fica fora do GitHub).
3. Rode `python tools/importar_imagens.py`: converte para WebP em `imagens/` e atualiza `imagens.js`.
4. Aumente a versão em `sw.js` e publique. O app mostra a miniatura no cartão e a imagem ampliada ao tocar; exercícios sem imagem continuam com o número.

**Robô (automático):** `python tools/rpa_chatgpt.py` faz os passos 1–2 sozinho, cartão por cartão (a partir do 035; use `--inicio`, `--fim` ou `--so N`). Ele abre um Chrome separado: faça login no ChatGPT nessa janela, abra a conversa das ilustrações e aperte Enter no terminal. Cada imagem é salva como `NNN.png` e o cartão é marcado como Feito na página de prompts dessa janela. Cartões que já têm imagem são pulados, então pode parar (Ctrl+C) e continuar depois. Registro em `imagens-chatgpt/rpa.log`.

---

Plano orientativo. Não substitui a orientação de um profissional de educação física ou de saúde.
