# Piscina do Douglinhas

Status: as 5 fases jogáveis, com chefão e mergulho final.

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
  Code review com 47 comentários, Daily de 1 hora, Homologação demorada, Bloqueio do card;
  chefão "Bug em produção" na fase 5.
- 2026-11-28 (entrega 2): fase 1 estava fácil → mais difícil. Sem Chamado: no lugar,
  Bug caindo do céu (e mais vezes). Na daily do cenário, o horário é 10h30.
- Dificuldade (2026-11-28): a fase 2 ficou "bem difícil" e é para manter. Fases 3 e 4 no
  mesmo nível da 2; a fase 5 é a mais difícil.
- Modos (2026-11-28): essa dificuldade virou o **Fácil**; há **Normal** e **Impossível**
  ("bem difícil mesmo, mas não impossível" — o robô tem que zerar todos). Chefão mais
  demorado; derrotado, o Douglinhas fica gigante e esmaga ele. No final ele nada na piscina
  e aparece "Parabéns por ter ajudado o Douglinhas!" com troféu (bronze/prata/ouro por modo).
- Tela inicial: Douglinhas fazendo joinha discreto com o braço direito (lado esquerdo da
  tela), com pulseira fininha, como na foto; balão "Clique no avatar para ver a foto!" (2026-12-03, no lugar do "EASTER EGG").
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
- Tela lógica 640×360 que escala para a tela; no celular, direcional (bolinha) à esquerda — lados andam, para baixo abaixa — e botões ▼ ▲ à direita.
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

- **Buraco** (fases 3 e 5): cair tira 1 vida (escudo não salva) e você volta do outro lado.
- **Pacote quebrado** (fase 3): plataforma sobre o buraco que cai logo depois que você pisa.
- **Fortify** (fases 3 e 5): laser que liga e desliga; pisca amarelo antes de ligar.
- **Homologação fora do ar** (fases 3 e 5): trecho de chão "HML" que some de tempos em tempos.
- **Homologação demorada** (fases 3 e 5): cancela que só abre quando carrega 100%; segure para trás e espere.
- **Bloqueio do card** (fases 4 e 5): card pendurado; encostar não tira vida, mas trava os comandos por 1,2 s.
- **Merge conflict** (fases 4 e 5): bloco que bate no chão; a sombra avisa.
- **Erro de agendamento** (fases 4 e 5): calendário que voa em onda.
- **POC** (fases 4 e 5): caixa que vem pulando; dá para pisar.
- **Chefão "Bug em produção"** (fim da fase 5): a tela para; ele joga bugs e erros 500.
  Pegue 4 hotfix para derrubá-lo. Tem um commit logo antes dele.

Modos (`Logic.MODES`), escolhidos na tela inicial e salvos no navegador:

| Modo | Rolagem | Inimigos | Pisca após hit | Ajudas | Vidas do chefão | Troféu |
|---|---|---|---|---|---|---|
| Fácil | 1,00× | 1,00× | 1,05 s | café, Gartic, Rollback | 6 | bronze |
| Normal | 1,12× | 1,20× | 0,84 s | café, Gartic, Rollback | 8 | prata |
| Impossível | 1,30× | 1,45× | 0,53 s | nenhuma | 10 | ouro |

Recorde de story points separado por modo.

Dificuldade (dentro de cada modo): rolagem mais rápida (fase 2 ainda 6% mais), invencibilidade curta depois
de um hit, combos (caixa + foguete chegando junto, chuva de bugs, escada de 3 caixas).
Velocidade por fase: 1 → 1,00; 2 e 3 → 1,06; 4 → 1,08; 5 → 1,15 (a mais difícil).

## Música tema (2026-11-29)
- `src/musica.js`: "surf de sprint", 8-bit (2 quadradas, triângulo e ruído, como console antigo),
  128 BPM, 16 compassos = 30 s. Escrita como texto (nota por semicolcheia) e sintetizada no código,
  sem arquivo de áudio. Toca em loop no menu, jogando e nas cenas; cala pausado, no fim de jogo e
  com SOM: NÃO. É a mesma do vídeo de propaganda.

## Vídeo de propaganda (2026-11-29)
`video/`: 30 s, letreiros + música tema, gameplay real jogado pelo robô. Em `video/saida/`:
`propaganda.mp4` (em pé, 9:16), `propaganda-16x9.mp4` (deitado) e `previa.mp4` (7,5 s muda, para o
card da página inicial dos jogos). Como refazer em `video/README.md`.

## Testes
`node --test tests/` — lógica pura e música (`tests/musica.test.js`). `tests/robot.js` é um robô que planeja os
comandos simulando ~0,7 s à frente; o teste exige que ele zere cada fase jogável **sem
levar dano** (prova que é justo) e que um jogador "só pulando caixa" morra na fase 1
(prova que não é passeio). `node tests/robot.js` mostra o resultado por fase.

## Rodar local
`python3 -m http.server` na pasta `Jogos/` e abrir `/piscina-do-douglinhas/`
(`?debug` expõe `window.__pdd` para testes de tela).
