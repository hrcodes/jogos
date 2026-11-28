# Piscina do Douglinhas

Status: fase 1 (Daily) jogável; fases 2–5 em breve.

Jogar: https://hrcodes.github.io/jogos/piscina-do-douglinhas/

Jogo de plataforma com tela rolando (estilo jogos antigos). O Douglinhas, tech lead,
atravessa 5 fases de obstáculos do dia a dia de dev; cada fase dá uma peça do traje de
banho e, com o traje completo, ele pula na piscina. Água sempre limpa.

## Decisões (2026-11-28)
- Repo público. Sem nome de empresa nos obstáculos: só "PR".
- Roda em celular e desktop: no desktop a tela é maior; no celular, controles na tela.
- Itens: café (corre mais), Rollback (vida extra), Gartic (escudo). Pontos = story points.
- Obstáculos: PR, Deploy, Pacote quebrado, Fortify, Erro de agendamento, Chamado, POC,
  Reunião que podia ser um e-mail, Merge conflict, Homologação fora do ar,
  Code review com 47 comentários, Daily de 1 hora; chefão "Bug em produção" na fase 5.
- Personagem em pixel art feito a partir de foto (a foto não entra no jogo);
  aprovar a arte antes de implementar. Leve: canvas 2D, sem biblioteca.

## Arte
- `arte/sprite_douglinhas.py` gera `arte/previa-douglinhas.png`
  (`uv run --with pillow python arte/sprite_douglinhas.py`).

## Como funciona (entrega 1)
- `index.html` + `src/logic.js` (física, colisão, itens, progresso — sem DOM, testado),
  `src/levels.js` (dados das fases), `src/main.js` (desenho, controles, sons, telas).
- Sem build e sem biblioteca: abre direto no navegador. Progresso salvo no `localStorage`.
- Tela lógica 640×360 que escala para a tela; no celular aparecem botões ◀ ▶ ▼ ▲.
- Controles: setas/WASD, espaço pula (segurar = pulo mais alto), P pausa, M som.
- Caixa PR: dá para subir em cima; bater do lado machuca. Chamado cai do teto quando
  você chega perto. Deploy vem voando na altura da cabeça: abaixe.
- 3 vidas, checkpoint "Commit salvo" no meio da fase; sem vidas, volta do último commit.

## Testes
`node --test tests/` — lógica pura, inclui um robô que zera a fase 1 sem morrer.

## Rodar local
`python3 -m http.server` na pasta `Jogos/` e abrir `/piscina-do-douglinhas/`
(`?debug` expõe `window.__pdd` para testes de tela).
