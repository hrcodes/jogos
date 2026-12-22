# Batalha das Torres para Android

O mesmo jogo do site (`../../batalha-das-torres`), empacotado com [Capacitor](https://capacitorjs.com) para a Play Store.

- **Grátis até a fase 11** (o Jardim e a entrada das Terras Geladas, com a transição de mundo). Da fase 12 em diante, uma **compra única** (`jogo_completo`, R$ 4,99) libera as 89 fases restantes.
- Tudo vai dentro do app e funciona sem internet. Sem Umami e sem anúncios. Os únicos links para fora são o Instagram e o YouTube da HRO Games (no menu e no final), sempre atrás da trava para adultos; o Android abre o app deles fora do jogo.
- Ícone, ícone redondo, splash e `loja/icone-512.png` saem de `bash scripts/icone-android.sh` (o desenho vem do `video/scripts/icone.mjs` do jogo).
- A compra usa o Google Play Billing via `@capgo/native-purchases`, que já confirma a compra. Reinstalou ou trocou de celular: a compra volta sozinha ou pelo botão "Já comprei".
- O botão voltar do Android abre o menu na partida e sai do app no menu.
- No site nada muda: sem `window.Loja`, o jogo continua todo liberado.

## Como gerar o app

Precisa de Node 22+ e do Android Studio.

```bash
cd apps/batalha-das-torres
npm install
npm run sync      # monta www/ a partir do jogo do site e copia para android/
npm run abre      # abre no Android Studio
```

No Android Studio: **Build > Generate Signed App Bundle**, crie uma chave de upload (guarde a senha e o arquivo fora do repositório) e gere o `.aab`.

Mudou o jogo do site? Rode `npm run sync` de novo antes de gerar outro `.aab`, e aumente `versionCode` em `android/app/build.gradle`.

## Na Play Console

1. Criar o app "Batalha das Torres" (jogo, grátis) com o pacote `io.github.hrcodes.batalhadastorres`. Esse nome não muda depois.
2. **Monetizar > Produtos > Produtos no app:** criar o produto `jogo_completo` e definir o preço.
3. Página da loja: ícone 512x512, imagem de destaque 1024x500, pelo menos 2 capturas de tela e o vídeo de `../../batalha-das-torres/video`.
4. Política de privacidade: [privacidade.html](privacidade.html), que fica no ar pelo GitHub Pages depois do merge.
5. Classificação etária, público-alvo e "Segurança dos dados" (o app não coleta dados).
6. Teste fechado com 12 testadores por 14 dias seguidos (conta pessoal criada depois de 13/11/2023), depois pedir acesso à produção.

## Testes

`npm test`: monta o `www/` e confere que saiu sem Umami e sem convite, com a loja antes do jogo, e que só o mundo 1 fica livre.
Os testes do jogo continuam em `node --test batalha-das-torres/tests/*.test.js` na raiz.
