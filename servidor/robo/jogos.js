// Robô do Instagram da HRO Games X: o que ele responde para cada palavra.
// Para ligar uma palavra nova, acrescente um jogo nesta lista (ou uma palavra em `palavras`).
// A ordem importa: o primeiro jogo cuja palavra aparecer no texto vence. JOGAR fica por último,
// porque é a palavra geral: nela vale o jogo do próprio post, lido pela legenda (`legenda`).

const UTM = 'utm_source=instagram&utm_medium=direct&utm_content=robo';
export const SITE = 'https://hrogamesx.com.br';
export const LINK_TODOS = `${SITE}/?${UTM}`;
const link = (caminho) => `${SITE}/${caminho}/?${UTM}`;

export const JOGOS = [
  { id: 'barquinho', nome: 'Barquinho 3D', caminho: 'barquinho-3d', palavras: ['kraken'], legenda: ['kraken', 'barquinho', 'barquinho 3d'],
    botao: '⚔️ Enfrentar Kraken', abertura: 'Oi! O Kraken está te esperando no sétimo mar! 🐙 Aqui está o link do jogo, sem baixar nada e sem anúncios! 😄' },
  { id: 'monstros', nome: 'Ataque dos Monstros', caminho: 'ataque-dos-monstros', palavras: ['monstro', 'monstros'], legenda: ['ataque dos monstros', 'monstros', 'monstro'],
    botao: '🧸 Salvar a criança', abertura: 'Oi! Os monstros estão chegando na cama! 👀 Aqui está o link do Ataque dos Monstros, as 10 primeiras fases são grátis e sem baixar nada! 😄' },
  { id: 'cobra', nome: 'Cobra', caminho: 'cobra', palavras: ['cobra', 'cobrinha'], legenda: ['cobra', 'cobrinha', 'hrogamesx.com.br/cobra'],
    botao: '🐍 Jogar a Cobra', abertura: 'Oi! Aqui está o jogo da cobrinha em 3D! 🐍 Grátis, sem baixar nada e sem anúncios. Será que você passa de 55 maçãs? 😏' },
  { id: 'capivara', nome: 'Capivara Street', caminho: 'capivara-street', palavras: ['capivara', 'capivaras'], legenda: ['capivara', 'capivaras', 'capivara street'],
    botao: '🦫 Jogar Capivara', abertura: 'Oi! Aqui está o Capivara Street! 🦫 Grátis, sem baixar nada e sem anúncios! 😄' },
  { id: 'ninja', nome: 'Ninja das Sombras', caminho: 'ninja-das-sombras', palavras: ['ninja', 'ninjas'], legenda: ['ninja', 'ninjas', 'ninja das sombras'],
    botao: '🥷 Jogar Ninja', abertura: 'Oi! Aqui está o Ninja das Sombras! 🥷 Grátis, sem baixar nada e sem anúncios! 😄' },
  { id: 'torre', nome: 'Torre', caminho: 'torre', palavras: ['torre'], legenda: ['comenta torre', 'jogo da torre', 'hrogamesx.com.br/torre', 'andares'],
    botao: '🏗️ Jogar a Torre', abertura: 'Oi! Aqui está a Torre! 🏗️ Grátis, sem baixar nada e sem anúncios. Até quantos andares você chega? 😏' },
  { id: 'conta', nome: 'Conta Relâmpago', caminho: 'conta-relampago', palavras: ['conta', 'contas'], legenda: ['conta relampago', 'comenta conta', 'hrogamesx.com.br/conta-relampago'],
    botao: '⚡ Jogar a Conta', abertura: 'Oi! Aqui está a Conta Relâmpago! ⚡ Grátis, sem baixar nada e sem anúncios. Certa ou errada, antes do tempo acabar? 😏' },
  // a palavra geral: no post de outro jogo, vale o jogo da legenda
  { id: 'batalha', nome: 'Batalha das Torres', caminho: 'batalha-das-torres', palavras: ['jogar'], geral: true,
    botao: '🎮 Jogar agora', abertura: 'Oi! Aqui está o link do seu jogo, sem baixar nada e sem anúncios! 😄' },
].map((j) => ({ ...j, link: link(j.caminho) }));

export const RESPOSTA_COMENTARIO = 'Te mandei o link no direct! 🎮';
