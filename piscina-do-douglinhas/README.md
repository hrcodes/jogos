# Piscina do Douglinhas

Status: em definição — arte do personagem aguardando aprovação.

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
