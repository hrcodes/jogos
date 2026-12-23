# Batalha das Torres para Android

O mesmo jogo do site (`../../batalha-das-torres`), empacotado com [Capacitor](https://capacitorjs.com) para a Play Store.

- **Grátis até a fase 11** (o Jardim e a entrada das Terras Geladas, com a transição de mundo). Da fase 12 em diante, uma **compra única** (`jogo_completo`, R$ 4,90) libera o jogo todo até a fase 100. O cartão diz isso com todas as letras: "É uma cobrança só de R$ 4,90 para liberar o jogo todo, até a fase 100. Paga uma vez, sem anúncios." (o preço mostrado é o que a Play devolver; sem rede, aparece R$ 4,90).
- **Duas edições**, escolhidas na hora de montar (`scripts/monta-www.js`, que grava `www/edicao.js`):
  - **loja** (padrão, `npm run sync`): a de cima, versão 1.3.0 (versionCode 6).
  - **teste** (`npm run sync:teste`, versão 1.2.0-teste, versionCode 5): sem compra, joga até a fase 90; a 91 mostra "Fim do teste!". Ao abrir e ao voltar para o app, pergunta à Play Store se há versão maior (`atualiza.js`, com `@capawesome/capacitor-app-update`). Se houver, trava o jogo na tela "Tem versão nova! Você tem que atualizar…", com o botão Atualizar. O número da versão nova fica salvo, então a trava continua mesmo sem internet, até instalar a versão nova. Se a Play depois disser que não há versão nova (lançamento pausado, aparelho fora do teste), a trava sai sozinha. A trava só existe depois que o app consultou a Play pelo menos uma vez com a versão nova já no ar. Só funciona com o app instalado pela Play (teste interno/fechado); em APK instalado à mão a Play responde com erro e o jogo segue sem travar.
- Tudo vai dentro do app e funciona sem internet. Sem Umami e sem anúncios. Os únicos links para fora são o Instagram e o YouTube da HRO Games X (no menu e no final), sempre atrás da trava para adultos; o Android abre o app deles fora do jogo.
- Ícone, ícone redondo, splash e `loja/icone-512.png` saem de `bash scripts/icone-android.sh` (o desenho vem do `video/scripts/icone.mjs` do jogo).
- A compra usa o Google Play Billing via `@capgo/native-purchases`, que já confirma a compra. Reinstalou ou trocou de celular: a compra volta sozinha ou pelo botão "Já comprei".
- O botão voltar do Android abre o menu na partida e sai do app no menu (e na tela "Atualizar").
- No site nada muda: sem `window.Loja`, o jogo continua todo liberado.

## Como gerar o app

Precisa de Node 22+ e do Android Studio.

```bash
cd apps/batalha-das-torres
npm install
npm run sync      # monta www/ (edição da loja) a partir do jogo do site e copia para android/
npm run sync:teste  # o mesmo, edição de teste (até a fase 90, trava pedindo atualização)
npm run abre      # abre no Android Studio
```

No Android Studio: **Build > Generate Signed App Bundle**, crie uma chave de upload (guarde a senha e o arquivo fora do repositório) e gere o `.aab`.

Mudou o jogo do site? Rode `npm run sync` de novo antes de gerar outro `.aab`. A versão (versionCode e versionName) de cada edição fica em `EDICOES`, no `scripts/monta-www.js`. O `build.gradle` lê de lá, pelo `edicao.js` que o sync copia, então a edição e o número sempre andam juntos. Para uma versão nova, aumente o `versaoCodigo` ali. O teste sempre fica abaixo da loja, para a Play oferecer a atualização a quem está no teste.

```bash
npm run sync:teste && (cd android && ./gradlew clean assembleDebug)   # edição de teste; bundleRelease para a Play
npm run sync && (cd android && ./gradlew clean assembleDebug)         # edição da loja
```

## Na Play Console

1. Criar o app "Batalha das Torres" (jogo, grátis) com o pacote `io.github.hrcodes.batalhadastorres`. Esse nome não muda depois.
2. **Monetizar > Produtos > Produtos no app:** criar o produto `jogo_completo` e definir o preço.
3. Página da loja: ícone 512x512, imagem de destaque 1024x500, pelo menos 2 capturas de tela e o vídeo de `../../batalha-das-torres/video`.
4. Política de privacidade: [privacidade.html](privacidade.html), que fica no ar pelo GitHub Pages depois do merge.
5. Classificação etária, público-alvo e "Segurança dos dados" (o app não coleta dados).
6. Teste fechado com 12 testadores por 14 dias seguidos (conta pessoal criada depois de 13/11/2023), depois pedir acesso à produção.

## Testes

`npm test`: monta o `www/` e confere que saiu sem Umami e sem convite, com a loja antes do jogo; que a edição da loja libera até a fase 11 e fala dos R$ 4,90; que a de teste vai até a fase 90; e que a trava de atualização entra com versão nova na Play, continua sem internet, some depois de atualizar e não trava sem rede ou fora da Play.
Os testes do jogo continuam em `node --test batalha-das-torres/tests/*.test.js` na raiz.
