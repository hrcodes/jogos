# Ataque dos Tomates (protótipo)

Jogo 3D de navegador, de defesa em linhas: você planta pessoas no quintal (5 linhas × 9 colunas),
pega as estrelas que caem do céu para ganhar energia e segura os tomates que vêm da horta, na
direita, antes que eles cheguem na casa, na esquerda.

Status: protótipo local, ainda não está publicado nem tem card na página inicial.
Prévia: `arte/previa-jogo.png` e `arte/previa-menu.png`. Para abrir já no meio de uma partida: `index.html?demo`.

## Como jogar
- Clique numa carta (ou aperte 1, 2 ou 3) e depois num quadrado do quintal. Botão direito ou Esc cancela.
- Clique nas estrelas para pegar energia. A Coletora também solta estrelas.
- Pá (P): tira um defensor do quintal. Espaço: pausa. F: velocidade 2×.

## Personagens (tema atual)
| Defensor | Custo | O que faz |
|---|---|---|
| Coletora | 50 | solta uma estrela de tempos em tempos |
| Atirador | 100 | atira sementes nos tomates da linha dele |
| Grandão | 50 | aguenta muito tempo apanhando (começa recarregando) |

Invasores: Tomate (normal), Tomate-cereja (rápido e fraco) e Tomatão (lento, forte, de panela na cabeça).
3 fases; a última onda de cada fase é a onda gigante, com aviso.

## Trocar os personagens
Os personagens ficam em **`src/tema.js`**: nomes, números (custo, vida, velocidade, tiro), o boneco 3D de
cada um, a energia, as fases, os textos das telas e as cores de suco e mancha. Para outro tema, copie
o arquivo, mude o que quiser e aponte o `<script>` do `index.html` para a cópia. As regras e o jogo
não mudam; um teste garante que o `main.js` não tem nada de tomate escrito direto.
- A ordem importa só no `?demo` e no menu: 1º defensor = o que gera energia, 2º = o que atira, 3º = barreira.
- O **cenário** (casa, cerca, horta à direita) não está no tema: fica em `src/cenario.js`.
- O boneco é feito por código com um kit de peças (`K.bola`, `K.cano`, `K.caixa`, `K.cone`, `K.olhos`).
- Partes com nome ganham animação sozinhas: `corpo` respira, `braco` dá o tranco do tiro, `pe-e`/`pe-d` andam, `brilho` pisca.
- As fotinhos das cartas são tiradas dos próprios bonecos 3D, então mudam junto.

## Como é feito
- `src/tema.js`: o tema (acima).
- `src/logica.js`: regras, sem desenho (grade, energia, tiros, mordidas, ondas). O sorteio usa semente.
- `src/cenario.js`: kit de peças, quintal, casa, horta, estrela e as fotinhos das cartas.
- `src/main.js`: desenho, efeitos, som (bipes gerados na hora), cliques, HUD e telas.
- Desempenho (2026-12-11): cada boneco é fundido em 2–4 peças (uma por parte animada) e o cenário parado
  vira poucas peças grandes (`funde()` em `cenario.js`); a nitidez começa em 1,5× e baixa sozinha até 1× se
  o aparelho fizer menos de ~45 quadros por segundo. O `?demo` caiu de 776 para 199 desenhos por quadro.
- Usa o Three.js que já está em `../barquinho-3d/lib/` (biblioteca gratuita de 3D, MIT).
- Testes: `node --test ataque-dos-tomates/tests/`. Um robô joga as 3 fases e precisa vencer; parado, precisa perder.
