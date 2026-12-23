# Batalha das Torres

Jogo de estratégia rápida em 3D: ligue seus castelos aos prédios vizinhos e as tropas marcham para conquistar a ilha.

- **Fase 1 é o tutorial:** a tela escurece, destaca o que tocar e uma mão mostra o gesto. Ensina a ligar, conquistar, cortar, o nível 10 (2 estradas), o MAX, a torre e as ajudas; depois é a luta contra o vermelho. Dá para pular.
- **Arraste** de um castelo azul até outro prédio para abrir um caminho. Se o prédio for seu, as tropas reforçam; se não for, atacam.
- **Deslize o dedo** sobre um caminho seu para cortá-lo.
- O castelo sem caminho cresce sozinho. O nível define quantos caminhos ele abre: 1 abaixo de 10, 2 de 10 a 29 e 3 a partir de 30.
- Castelo no máximo (64) repassa as tropas amigas, mais rápidas e com armadura.
- **Prédios especiais:** torre (atira nas tropas e prédios inimigos e evolui em 10, 30 e 64), fábrica de tanques, artilharia (arraste dela até um inimigo para mirar) e base aérea (aviões voam por cima de tudo).
- **Ajudas, cada uma uma vez por mundo:** 💣 bombardeio (metade do nível de um prédio inimigo), 💪 +10 em todos os seus castelos e ❄️ congelar os inimigos por 8 s. A ajuda só conta como gasta se você vencer a fase em que usou; perdeu ou recomeçou, ela volta. Fica guardada no aparelho (`torrinhas.ajudas`).
- **Transição de mundo:** a primeira fase de cada mundo começa com a ilha anterior virando o mundo novo (cores, clima e "Bem-vindo às Terras Geladas"). Recomeçar a fase não repete.
- **Abertura:** ao abrir, a câmera desce do céu, atravessa as nuvens e mergulha numa batalha de verdade (o motor do jogo com 5 estradas fixas no Jardim, os exércitos azul e vermelho se chocando no meio): passa pela torre azul, voa baixo sobre soldados, tanques e aviões e sobe até a vista do menu. Som de vento que acompanha a velocidade da câmera e espadas batendo nas brigas (tudo sintetizado, sem arquivo). Dura 8,5 s, um toque pula para o final suave (no navegador, se o som estiver bloqueado, o 1º toque liga o som) e quem usa "reduzir movimento" vai direto ao menu. Sem vídeo; o roteiro fica em `src/abertura.js`.
- **Instagram e YouTube da HRO Games X** no alto do menu e na comemoração da fase 100. Todo link para fora passa pela trava para adultos (uma conta de vezes), em `src/final.js`.
- **100 fases em 10 mundos**, um a cada 10 fases: Jardim, Terras Geladas, Dunas do Sol, Noite de Lua, Mar de Coral, Bosque de Outono, Pântano Sombrio, Terra do Fogo, Tempestade e Cidadela nas Nuvens.

Tudo é desenhado no código (Three.js r170 em `lib/`): sem imagens nem servidor. A lógica fica em `src/logica.js`, os mundos em `src/biomas.js`, as lições do tutorial em `src/tutorial.js` e o desenho em `src/main.js`. Vídeo de propaganda e ícone do app em `video/` (ver o README de lá).

## Testes

`node --test batalha-das-torres/tests/` na raiz do repositório: regras, ajudas, ambientes, o tutorial lição por lição e um robô que vence as fases.
