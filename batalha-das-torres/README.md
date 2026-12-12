# Batalha das Torres

Jogo de estratégia rápida em 3D: ligue seus castelos aos prédios vizinhos e as tropas marcham para conquistar a ilha.

- **Arraste** de um castelo azul até outro prédio para abrir um caminho. Se o prédio for seu, as tropas reforçam; se não for, atacam.
- **Deslize o dedo** sobre um caminho seu para cortá-lo.
- O castelo sem caminho cresce sozinho. O nível define quantos caminhos ele abre: 1 abaixo de 10, 2 de 10 a 29 e 3 a partir de 30.
- Castelo no máximo (64) repassa as tropas amigas, mais rápidas e com armadura.
- **Prédios especiais:** torre (atira nas tropas e prédios inimigos e evolui em 10, 30 e 64), fábrica de tanques, artilharia (arraste dela até um inimigo para mirar) e base aérea (aviões voam por cima de tudo).
- **Ajuda, uma por fase:** 💣 bombardeio (metade do nível de um prédio inimigo), 💪 +10 em todos os seus castelos, ou ❄️ congelar os inimigos por 8 s.
- **100 fases em 10 mundos**, um a cada 10 fases: Jardim, Terras Geladas, Dunas do Sol, Noite de Lua, Mar de Coral, Bosque de Outono, Pântano Sombrio, Terra do Fogo, Tempestade e Cidadela nas Nuvens.

Tudo é desenhado no código (Three.js r170 em `lib/`): sem imagens nem servidor. A lógica fica em `src/logica.js`, os mundos em `src/biomas.js` e o desenho em `src/main.js`. Vídeo de propaganda em `video/` (ver o README de lá).

## Testes

`node --test batalha-das-torres/tests/` na raiz do repositório: regras, ajudas, ambientes e um robô que vence as fases.
