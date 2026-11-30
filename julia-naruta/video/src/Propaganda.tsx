import React from "react";
import { AbsoluteFill, Img, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { Fundo } from "./Fundo";
import { Jogo } from "./Jogo";
import { Letreiro } from "./Letreiro";
import { BATIDA, compasso, COMPASSO, cor, DURACAO, pixel } from "./tema";

/* Roteiro (30 s = 20 compassos de 45 quadros, cortes no tempo da trilha):
 *   1      piquenique: "5 AMIGOS. 1 PIQUENIQUE."
 *   2–3    o Hebizō enfeitiça os amigos (fundo roxo)
 *   4–5    a Julia se transforma em ninja
 *   6      logo JULIA-NARUTA!
 *   7–14   montagem: as 5 fases e os chefes, um corte por compasso
 *   15–17  chefão final Hebizō (Rabluegan)
 *   18     "AMIGOS DE VOLTA!"
 *   19–20  logo + "JOGUE AGORA!" + link
 * Os tempos são os mesmos nos dois formatos; só o layout (L) muda. */

const c = compasso;
type Sprite = "julia-frente" | "julia-ninja" | "yorukage" | "momohana" | "iwaashi" | "ginkaze" | "hebizo";
type Corte = { id: string; fase: number; linhas: string[]; cor: string; de: number; sprite: Sprite };
const MONTAGEM: Corte[] = [
  { id: "floresta", fase: 1, linhas: ["PULE ENTRE", "OS GALHOS!"], cor: cor.amarelo, de: c(7), sprite: "julia-ninja" },
  { id: "yorukage", fase: 1, linhas: ["DERROTE A", "YORUKAGE!"], cor: cor.azul, de: c(8), sprite: "yorukage" },
  { id: "mar", fase: 2, linhas: ["CORRA SOBRE", "O MAR!"], cor: cor.azul, de: c(9), sprite: "julia-ninja" },
  { id: "momohana", fase: 2, linhas: ["ENGANE A", "MOMOHANA!"], cor: cor.rosa, de: c(10), sprite: "momohana" },
  { id: "terra", fase: 3, linhas: ["FUJA DAS", "PEDRAS!"], cor: cor.creme, de: c(11), sprite: "julia-ninja" },
  { id: "iwaashi", fase: 3, linhas: ["DEFENDA", "E SOQUE!"], cor: cor.verde, de: c(12), sprite: "iwaashi" },
  { id: "tronco", fase: 4, linhas: ["SOLTE-SE", "DO TRONCO!"], cor: cor.verdeAgua, de: c(13), sprite: "ginkaze" },
  { id: "ruinas", fase: 5, linhas: ["FUJA DA", "COBRA GIGANTE!"], cor: cor.verde, de: c(14), sprite: "julia-ninja" },
];
const HEBIZO = { de: c(15), ate: c(18) };
const AMIGOS = { de: c(18), ate: c(19) };
const FINAL = { de: c(19), jogue: c(20) };

// ---------- layouts ----------
type Janela = { cx: number; cy: number; largura: number };
type Coluna = { esq: number; larg: number; caixa: number };
export type Layout = {
  W: number; H: number;
  jogo: Janela; final: Janela;
  texto: Coluna & { y: number; max: number };
  fases: Coluna & { top: number };
  faixas: [number, number];
  sprite: { x: number; y: number; escala: number } | null;     // personagem fora da janela (só deitado)
  fim: Coluna & { logo: number; logoMax: number; info: number; infoMax: number; botao: number; botaoTam: number };
};

export const EM_PE: Layout = {
  W: 1080, H: 1920,
  jogo: { cx: 540, cy: 1040, largura: 740 },
  final: { cx: 540, cy: 1420, largura: 500 },
  texto: { esq: 0, larg: 1080, caixa: 960, y: 78, max: 92 },
  fases: { esq: 0, larg: 1080, caixa: 960, top: 1762 },
  faixas: [302, 1700],
  sprite: null,
  fim: { esq: 0, larg: 1080, caixa: 960, logo: 110, logoMax: 84, info: 320, infoMax: 40, botao: 500, botaoTam: 58 },
};

// deitado: a janela do jogo (em pé) no meio-esquerda, o personagem do corte à esquerda, letreiros à direita
const COL: Coluna = { esq: 960, larg: 900, caixa: 840 };
export const DEITADO: Layout = {
  W: 1920, H: 1080,
  jogo: { cx: 640, cy: 540, largura: 520 },
  final: { cx: 640, cy: 540, largura: 520 },
  texto: { ...COL, y: 250, max: 74 },
  fases: { ...COL, top: 780 },
  faixas: [6, 1000],
  sprite: { x: 210, y: 600, escala: 4 },
  fim: { ...COL, logo: 150, logoMax: 66, info: 340, infoMax: 30, botao: 520, botaoTam: 50 },
};

const Flash: React.FC<{ forca?: number; dur?: number; corFlash?: string }> = ({ forca = 0.85, dur = 7, corFlash = "#fff" }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: corFlash, opacity: interpolate(f, [0, dur], [forca, 0], { extrapolateRight: "clamp" }) }} />;
};

// tremor de tela inteira no começo de cada Sequence
const Tremor: React.FC<{ forca: number; children: React.ReactNode }> = ({ forca, children }) => {
  const f = useCurrentFrame();
  const a = Math.max(0, 1 - f / 10) * forca;
  return <AbsoluteFill style={{ transform: `translate(${(random(`a${f}`) - 0.5) * a}px, ${(random(`b${f}`) - 0.5) * a}px)` }}>{children}</AbsoluteFill>;
};

// personagem em pixel art (1º quadro da folha, 64×104), entra de baixo e pula no tempo
const Personagem: React.FC<{ L: Layout; nome: Sprite }> = ({ L, nome }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!L.sprite) return null;
  const { x, y, escala } = L.sprite;
  const entra = spring({ frame: f, fps, config: { damping: 9, stiffness: 160 } });
  const pulo = Math.abs(Math.sin((f * Math.PI) / (BATIDA * 2))) * 26;
  const w = 64 * escala, h = 104 * escala;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: interpolate(entra, [0, 1], [L.H + 40, y - h / 2]) - pulo, width: w, height: h,
      overflow: "hidden", filter: `drop-shadow(0 18px 0 rgba(90,32,8,.45))` }}>
      <Img src={staticFile(`sprites/${nome}.png`)} style={{ position: "absolute", left: 0, top: 0, height: h, imageRendering: "pixelated" }} />
    </div>
  );
};

// 5 quadradinhos da fase atual
const Fases: React.FC<{ fase: number; L: Layout }> = ({ fase, L }) => (
  <div style={{ position: "absolute", top: L.fases.top, left: L.fases.esq, width: L.fases.larg, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, fontFamily: pixel }}>
    <div style={{ display: "flex", gap: 18 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <div key={n} style={{ width: 70, height: 70, borderRadius: 10, display: "grid", placeItems: "center", fontSize: 28,
          background: n === fase ? cor.amarelo : n < fase ? cor.laranja : "rgba(90,32,8,.55)", color: cor.contorno,
          border: `5px solid ${n === fase ? "#fff" : cor.contorno}`, transform: `scale(${n === fase ? 1.15 : 1})` }}>{n}</div>
      ))}
    </div>
    <div style={{ fontSize: 30, color: cor.creme, WebkitTextStroke: `6px ${cor.contorno}`, paintOrder: "stroke fill" }}>JULIA-NARUTA</div>
  </div>
);

// faixa de perigo rolando (roxa: o Hebizō)
const Faixa: React.FC<{ y: number; dir: number }> = ({ y, dir }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: -40, right: -40, top: y, height: 74, transform: `rotate(${dir * -2}deg)`,
      backgroundImage: `repeating-linear-gradient(45deg, ${cor.roxo} 0 40px, ${cor.roxoEscuro} 40px 80px)`,
      backgroundPosition: `${dir * f * 6}px 0`, border: `6px solid ${cor.roxoEscuro}` }} />
  );
};

const janela = (j: Janela) => ({ cx: j.cx, cy: j.cy, largura: j.largura });
const col = (k: Coluna) => ({ esq: k.esq, larg: k.larg, caixa: k.caixa });

// texto do corte: 2 linhas na faixa de cima (em pé) ou na coluna da direita (deitado)
const Texto: React.FC<{ L: Layout; linhas: string[]; corT: string; atraso?: number; max?: number; onda?: number }> = ({ L, linhas, corT, atraso, max, onda }) => (
  <Letreiro linhas={linhas} cor={corT} y={L.texto.y} max={max ?? L.texto.max} atraso={atraso} onda={onda} {...col(L.texto)} />
);

// um trecho de gameplay com texto que troca no meio (pares [quadro, linhas, cor])
const Cena: React.FC<{ L: Layout; id: string; textos: [number, string[], string][]; sprite: Sprite; roxo?: number; flashEm?: number[] }> = ({ L, id, textos, sprite, roxo = 0, flashEm = [] }) => (
  <AbsoluteFill>
    <Fundo roxo={roxo} />
    <Personagem L={L} nome={sprite} />
    <Jogo id={id} {...janela(L.jogo)} roxo={roxo} />
    {textos.map(([de, linhas, corT], k) => (
      <Sequence key={k} from={de} durationInFrames={k < textos.length - 1 ? textos[k + 1][0] - de : undefined} layout="none">
        <Tremor forca={26}><Texto L={L} linhas={linhas} corT={corT} /></Tremor>
      </Sequence>
    ))}
    {flashEm.map(q => <Sequence key={q} from={q} layout="none"><Flash forca={0.8} dur={8} /></Sequence>)}
  </AbsoluteFill>
);

const Hebizo: React.FC<{ L: Layout }> = ({ L }) => {
  const f = useCurrentFrame();
  const pisca = Math.floor(f / 4) % 2 === 0;
  return (
    <AbsoluteFill>
      <Fundo roxo={1} />
      <Faixa y={L.faixas[0]} dir={1} />
      <Faixa y={L.faixas[1]} dir={-1} />
      <Personagem L={L} nome="hebizo" />
      <Jogo id="hebizo" {...janela(L.jogo)} roxo={1} />
      <Sequence durationInFrames={COMPASSO} layout="none">
        <Tremor forca={36}>
          <Texto L={L} linhas={["CHEFE FINAL:", "HEBIZO!"]} corT={pisca ? cor.rosa : cor.creme} onda={0} />
        </Tremor>
        <Flash forca={0.9} dur={10} corFlash={cor.roxo} />
      </Sequence>
      <Sequence from={COMPASSO} layout="none">
        <Tremor forca={30}><Texto L={L} linhas={["CARREGUE O", "RABLUEGAN!"]} corT={cor.azul} /></Tremor>
      </Sequence>
      <Fases fase={5} L={L} />
    </AbsoluteFill>
  );
};

const Final: React.FC<{ L: Layout }> = ({ L }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const F = L.fim;
  const jogue = FINAL.jogue - FINAL.de;
  const bt = spring({ frame: f - jogue, fps, config: { damping: 8, stiffness: 200 } });
  const pulso = 1 + Math.max(0, 1 - ((f % BATIDA) / BATIDA) * 3) * 0.06;
  const confete = f >= jogue ? Array.from({ length: 60 }, (_, i) => {
    const t = f - jogue, x = random(`cx${i}`) * L.W + Math.sin((t + i * 9) / 7) * 30;
    const y = -60 + t * (9 + random(`cv${i}`) * 10) - random(`cy${i}`) * 300;
    const cores = [cor.laranja, cor.amarelo, cor.azul, cor.verde, cor.rosa];
    return <div key={i} style={{ position: "absolute", left: x, top: y, width: 18, height: 26, background: cores[i % 5],
      transform: `rotate(${t * (8 + i)}deg)` }} />;
  }) : null;
  return (
    <AbsoluteFill>
      <Fundo />
      <Personagem L={L} nome="julia-ninja" />
      <Jogo id="fim" {...janela(L.final)} />
      <Letreiro linhas={["JULIA-NARUTA"]} cor={cor.amarelo} y={F.logo} max={F.logoMax} {...col(F)} />
      <Letreiro linhas={["5 FASES · 5 CHEFES", "3 MODOS"]} cor={cor.creme} y={F.info} max={F.infoMax} atraso={10} onda={0.3} {...col(F)} />
      {f >= jogue ? (
        <div style={{ position: "absolute", left: F.esq, width: F.larg, top: F.botao, display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <div style={{ fontFamily: pixel, fontSize: F.botaoTam, color: cor.contorno, background: cor.amarelo, padding: `${F.botaoTam * 0.55}px ${F.botaoTam * 0.65}px`, borderRadius: 18,
            border: `8px solid ${cor.contorno}`, boxShadow: `0 14px 0 ${cor.contorno}, 0 0 60px 10px rgba(255,243,176,.8)`,
            transform: `scale(${bt * pulso}) rotate(${(1 - bt) * -12}deg)` }}>JOGUE AGORA!</div>
          <div style={{ fontFamily: pixel, fontSize: Math.round(F.botaoTam * 0.52), color: cor.creme, WebkitTextStroke: `7px ${cor.contorno}`, paintOrder: "stroke fill",
            opacity: interpolate(f - jogue, [6, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>hrcodes.github.io/jogos</div>
        </div>
      ) : null}
      {confete}
      <Sequence layout="none" durationInFrames={10}><Flash forca={0.7} /></Sequence>
      <Sequence from={jogue} layout="none"><Flash forca={0.8} dur={9} /></Sequence>
    </AbsoluteFill>
  );
};

export const Propaganda: React.FC<{ L: Layout }> = ({ L }) => (
  <AbsoluteFill style={{ background: cor.contorno }}>
    <Audio src={staticFile("trilha.wav")} />
    <Sequence durationInFrames={COMPASSO}>
      <Cena L={L} id="piquenique" sprite="julia-frente" textos={[[0, ["5 AMIGOS.", "1 PIQUENIQUE."], cor.amarelo]]} />
    </Sequence>
    <Sequence from={c(2)} durationInFrames={COMPASSO * 2}>
      <Cena L={L} id="feitico" sprite="hebizo" roxo={1} textos={[[0, ["ATE QUE O", "HEBIZO..."], cor.rosa], [COMPASSO, ["TRANSFORMA", "OS AMIGOS!"], cor.creme]]} />
    </Sequence>
    <Sequence from={c(4)} durationInFrames={COMPASSO * 2}>
      <Cena L={L} id="transformacao" sprite="julia-frente" flashEm={[63]}
        textos={[[0, ["SOBROU", "A JULIA..."], cor.creme], [COMPASSO, ["QUE VIRA", "NINJA!"], cor.amarelo]]} />
    </Sequence>
    <Sequence from={c(6)} durationInFrames={COMPASSO}>
      <Cena L={L} id="titulo" sprite="julia-ninja" flashEm={[0]} textos={[[0, ["JULIA-", "NARUTA!"], cor.amarelo]]} />
    </Sequence>
    {MONTAGEM.map(m => (
      <Sequence key={m.id} from={m.de} durationInFrames={COMPASSO}>
        <Cena L={L} id={m.id} sprite={m.sprite} textos={[[0, m.linhas, m.cor]]} />
        <Fases fase={m.fase} L={L} />
      </Sequence>
    ))}
    <Sequence from={HEBIZO.de} durationInFrames={HEBIZO.ate - HEBIZO.de}><Hebizo L={L} /></Sequence>
    <Sequence from={AMIGOS.de} durationInFrames={AMIGOS.ate - AMIGOS.de}>
      <Cena L={L} id="amigos" sprite="julia-ninja" flashEm={[0]} textos={[[0, ["AMIGOS", "DE VOLTA!"], cor.amarelo]]} />
    </Sequence>
    <Sequence from={FINAL.de} durationInFrames={DURACAO - FINAL.de}><Final L={L} /></Sequence>
  </AbsoluteFill>
);
