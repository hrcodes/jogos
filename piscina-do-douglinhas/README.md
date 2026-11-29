# Piscina do Douglinhas

Status: fases 1 (Daily) e 2 (Reunião) jogáveis; fases 3–5 em breve.

Jogar: https://hrcodes.github.io/jogos/piscina-do-douglinhas/

Jogo de plataforma com tela rolando (estilo jogos antigos). O Douglinhas, tech lead,
atravessa 5 fases de obstáculos do dia a dia de dev; cada fase dá uma peça do traje de
banho e, com o traje completo, ele pula na piscina. Água sempre limpa.

## Decisões (2026-11-28)
- Repo público. Sem nome de empresa nos obstáculos: só "PR".
- Roda em celular e desktop: no desktop a tela é maior; no celular, controles na tela.
- Itens: café (corre mais), Rollback (vida extra), Gartic (escudo). Pontos = story points.
- Obstáculos: PR, Deploy, Pacote quebrado, Fortify, Erro de agendamento, Bug caindo do céu, POC,
  Reunião que podia ser um e-mail, Merge conflict, Homologação fora do ar,
  Code review com 47 comentários, Daily de 1 hora; chefão "Bug em produção" na fase 5.
- 2026-11-28 (entrega 2): fase 1 estava fácil → mais difícil. Sem Chamado: no lugar,
  Bug caindo do céu (e mais vezes). Na daily do cenário, o horário é 10h30.
- Dificuldade (2026-11-28): a fase 2 ficou "bem difícil" e é para manter — ela é a
  régua das próximas fases (não aliviar; fases 3–5 no mesmo nível ou um pouco acima).
- Personagem em pixel art feito a partir de foto. A foto original não entra no repo; só a
  versão pixelizada (`arte/douglas-pixel.png`, gerada por `arte/foto_pixel.py`), que abre
  ao clicar no Douglinhas na tela inicial (decisão do Helder, 2026-11-28).
  aprovar a arte antes de implementar. Leve: canvas 2D, sem biblioteca.

## Arte
- `arte/sprite_douglinhas.py` gera `arte/previa-douglinhas.png`
  (`uv run --with pillow python arte/sprite_douglinhas.py`).

## Como funciona
- `index.html` + `src/logic.js` (física, colisão, itens, progresso — sem DOM, testado),
  `src/levels.js` (dados das fases), `src/main.js` (desenho, controles, sons, telas).
- Sem build e sem biblioteca: abre direto no navegador. Progresso salvo no `localStorage`.
- Tela lógica 640×360 que escala para a tela; no celular aparecem botões ◀ ▶ ▼ ▲.
- Controles: setas/WASD, espaço pula (segurar = pulo mais alto), P pausa, M som.
- 3 vidas, checkpoint "Commit salvo" no meio da fase; sem vidas, volta do último commit.

Obstáculos:
- **Caixa PR:** dá para subir em cima; bater do lado machuca.
- **Bug:** cai do céu quando você chega perto e depois anda na sua direção (sobe em
  caixa, dá meia-volta na parede). Pisar nele mata o bug e dá 1 SP.
- **Deploy:** foguete na altura da cabeça (abaixe) ou rente ao chão (pule).
- **Reunião que podia ser um e-mail** (fase 2): envelope que flutua subindo e descendo e
  puxa você para ele; segurar para frente sempre vence o puxão.
- **Daily de 1 hora** (fase 2): zona roxa de sono — pulo mais baixo e passo lento.
- **Code review com 47 comentários** (fase 2): monitor que atira "nit:" baixo (pule) e
  alto (abaixe); dá para subir nele.

Dificuldade: rolagem mais rápida (fase 2 ainda 6% mais), invencibilidade curta depois
de um hit, combos (caixa + foguete chegando junto, chuva de bugs, escada de 3 caixas).

## Testes
`node --test tests/` — lógica pura. `tests/robot.js` é um robô que planeja os
comandos simulando ~0,7 s à frente; o teste exige que ele zere cada fase jogável **sem
levar dano** (prova que é justo) e que um jogador "só pulando caixa" morra na fase 1
(prova que não é passeio). `node tests/robot.js` mostra o resultado por fase.

## Rodar local
`python3 -m http.server` na pasta `Jogos/` e abrir `/piscina-do-douglinhas/`
(`?debug` expõe `window.__pdd` para testes de tela).
