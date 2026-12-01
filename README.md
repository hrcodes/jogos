# Jogos

Espaço global de jogos do Helder. Cada jogo tem a sua pasta na raiz; jogos de um tema
específico ficam numa subpasta do tema (`<tema>/<jogo>/`).

```
<jogo>/            # index.html + assets do jogo
<tema>/<jogo>/     # jogos agrupados por tema
```

Jogos de apresentação (ex.: CBM) continuam no repo `apresentacoes`, junto da aula.

## Publicação (público)

Esta pasta é o repositório **público** [hrcodes/jogos](https://github.com/hrcodes/jogos),
publicado pelo GitHub Pages em **https://hrcodes.github.io/jogos/**.
Tudo o que entra aqui fica público; não coloque dado pessoal nem segredo. Exceção: o
contato do Helder (WhatsApp, Instagram, LinkedIn, e-mail) na página inicial, que virou portfólio de
vendas (decisão dele, 2026-11-29). Também a foto dele (`img/helder.jpg`) e o preço: **R$ 79,90** o
jogo personalizado a partir da foto (decisão dele, 2026-11-29).

- Cada `index.html` vira um link: `https://hrcodes.github.io/jogos/<caminho da pasta>/`.
- A página inicial (`index.html` na raiz) lista os jogos; acrescente um card ao publicar um novo.
- Recado do criador (2026-12-01): começa fechado (só foto, nome e "Recado do criador"), para os jogos
  aparecerem logo; aberto mostra a oferta inteira e o botão "Encomende o seu". Apresentação: "Olá, eu sou o
  Helder!" e "Liderança e Desenvolvimento de Sistemas há mais de 20 anos" (não "dev"; 2026-12-01).
- Card com vídeo (2026-11-29, Piscina do Douglinhas): prévia muda em loop (mp4 pequeno, não GIF) e
  botão "▶ Ver vídeo" que abre o vídeo completo com som numa janela — só baixa no clique; em pé no
  celular, deitado no PC. Os arquivos ficam na pasta do jogo (`<jogo>/video/saida/`). Um só player
  (`<dialog id="video">`) para todos os cards: cada card diz a pasta em `data-video`.

## Jogos

| Jogo | Pasta | Status |
|---|---|---|
| Piscina do Douglinhas | `piscina-do-douglinhas/` | completo (5 fases) |
| Julia-Naruta | `julia-naruta/` | completo (2026-11-30): história dos amigos, 5 fases com 5 chefes e o final; vídeo de propaganda |

**Julia-Naruta** — prévia do vídeo de propaganda ([em pé](julia-naruta/video/saida/propaganda.mp4) · [deitado](julia-naruta/video/saida/propaganda-16x9.mp4)):

![Prévia do vídeo da Julia-Naruta](julia-naruta/video/saida/previa.gif)

## Licença

© 2026 Helder Oliveira. Todos os direitos reservados — ver [LICENSE](LICENSE). O rodapé da página inicial diz o mesmo.
