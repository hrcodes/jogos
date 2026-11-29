import React from "react";
import { AbsoluteFill, Img, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { Fundo } from "./Fundo";
import { Jogo } from "./Jogo";
import { Letreiro } from "./Letreiro";
import { BATIDA, compasso, cor, DURACAO, pixel } from "./tema";

/* Roteiro (30 s, cortes no tempo da música tema — 1 compasso = 56,25 quadros):
 *   compassos 1–2   abertura: "UM TECH LEAD. 5 FASES DE CAOS. 1 PISCINA." + logo
 *   compassos 3–10  montagem de gameplay, um obstáculo por corte (meio compasso no fim)
 *   compassos 11–14 alerta: chefão "Bug em produção" até o "DEPLOY SALVO!"
 *   compasso 15     mergulho na piscina
 *   compasso 16     logo + "JOGUE AGORA!" no prato final
 * Os tempos são os mesmos nos dois formatos; só o layout (L) muda. */

type Corte = { id: string; fase: number; linhas: string[]; cor: string; de: number; ate: number };
const c = compasso;
const meio = (n: number) => Math.round(c(n) + BATIDA * 2);
const MONTAGEM: Corte[] = [
  { id: "bug", fase: 1, linhas: ["PISE NOS", "BUGS!"], cor: cor.verde, de: c(3), ate: c(4) },
  { id: "deploy", fase: 1, linhas: ["DESVIE DO", "DEPLOY", "DE SEXTA!"], cor: cor.amarelo, de: c(4), ate: c(5) },
  { id: "email", fase: 2, linhas: ["A REUNIÃO QUE", "PODIA SER", "UM E-MAIL"], cor: cor.rosa, de: c(5), ate: c(6) },
  { id: "review", fase: 2, linhas: ["47 COMENTÁRIOS", "NO CODE", "REVIEW"], cor: cor.ciano, de: c(6), ate: c(7) },
  { id: "daily", fase: 2, linhas: ["SOBREVIVA", "À DAILY", "DE 1 HORA"], cor: "#c9b6ff", de: c(7), ate: c(8) },
  { id: "fortify", fase: 3, linhas: ["PASSE PELO", "LASER DO", "FORTIFY"], cor: cor.rosa, de: c(8), ate: c(9) },
  { id: "merge", fase: 4, linhas: ["MERGE", "CONFLICT!"], cor: cor.rosa, de: c(9), ate: meio(9) },
  { id: "card", fase: 5, linhas: ["CARD", "BLOQUEADO!"], cor: cor.amarelo, de: meio(9), ate: c(10) },
  { id: "gate", fase: 3, linhas: ["HOMOLOGAÇÃO", "DEMORADA..."], cor: cor.ciano, de: c(10), ate: meio(10) },
  { id: "cafe", fase: 1, linhas: ["CAFÉ =", "TURBO!"], cor: cor.amarelo, de: meio(10), ate: c(11) },
];
const CHEFAO = { de: c(11), ate: c(14), inicio: 20 };   // "giant" (chefão derrotado) cai em ~ate-20
const MERGULHO = { de: c(14), ate: c(15) };
const FINAL = { de: c(15), jogue: c(16) };
const SPLASH = MERGULHO.de + 41;                          // quadro do splash dentro do clipe

// ---------- layouts ----------
type Janela = { cx: number; cy: number; largura: number; zoom: number; cam?: number };
type Coluna = { esq: number; larg: number; caixa: number };
export type Layout = {
  W: number; H: number;
  jogo: Janela; chefao: Janela; mergulho: Janela; final: Janela;
  texto: Coluna & { y2: number; y3: number; max: number };   // letreiro dos cortes (2 ou 3 linhas)
  fases: Coluna & { top: number };
  faixas: [number, number];
  abertura: Coluna & { y: number; max: number; doug: { x: number; y: number; escala: number }; agua: number };
  fim: Coluna & { logo: number; logoMax: number; info: number; infoMax: number; botao: number; botaoTam: number };
  gotas: { x: number; y: number };
};

export const EM_PE: Layout = {
  W: 1080, H: 1920,
  jogo: { cx: 540, cy: 1060, largura: 1000, zoom: 1 },
  chefao: { cx: 540, cy: 1100, largura: 1000, zoom: 0.625 },
  mergulho: { cx: 540, cy: 1060, largura: 1000, zoom: 1, cam: 420 },
  final: { cx: 540, cy: 1430, largura: 1000, zoom: 0.625 },
  texto: { esq: 0, larg: 1080, caixa: 960, y2: 180, y3: 120, max: 96 },
  fases: { esq: 0, larg: 1080, caixa: 960, top: 1590 },
  faixas: [60, 1500],
  abertura: { esq: 0, larg: 1080, caixa: 960, y: 330, max: 118, doug: { x: 540, y: 940, escala: 7 }, agua: 1600 },
  fim: { esq: 0, larg: 1080, caixa: 960, logo: 150, logoMax: 92, info: 440, infoMax: 44, botao: 700, botaoTam: 62 },
  gotas: { x: 540, y: 1250 },
};

// deitado: jogo inteiro à esquerda (sem corte), letreiros numa coluna à direita
const J_DEITADO: Janela = { cx: 610, cy: 540, largura: 1100, zoom: 0.6875 };
const COL: Coluna = { esq: 1190, larg: 700, caixa: 640 };
export const DEITADO: Layout = {
  W: 1920, H: 1080,
  jogo: J_DEITADO, chefao: J_DEITADO, mergulho: J_DEITADO, final: J_DEITADO,
  texto: { ...COL, y2: 250, y3: 200, max: 76 },
  fases: { ...COL, top: 760 },
  faixas: [10, 996],
  abertura: { esq: 0, larg: 1300, caixa: 1180, y: 300, max: 118, doug: { x: 1560, y: 260, escala: 6.2 }, agua: 900 },
  fim: { ...COL, logo: 150, logoMax: 64, info: 370, infoMax: 30, botao: 560, botaoTam: 46 },
  gotas: { x: 610, y: 780 },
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

const Douglinhas: React.FC<{ x: number; y: number; escala: number; atraso?: number }> = ({ x, y, escala, atraso = 0 }) => {
  const f = useCurrentFrame() - atraso;
  const { fps } = useVideoConfig();
  const queda = spring({ frame: f, fps, config: { damping: 7, stiffness: 120 } });
  const pulo = Math.abs(Math.sin((f * Math.PI) / (BATIDA * 2))) * 40;
  const amassa = 1 + Math.max(0, 1 - ((f % (BATIDA * 2)) / 4)) * 0.12;
  // folha com 7 poses de 64×100; a última é o traje completo
  return (
    <div style={{ position: "absolute", left: x - 32 * escala, top: interpolate(queda, [0, 1], [-900, y]) - pulo, width: 64 * escala, height: 100 * escala,
      overflow: "hidden", transform: `scale(${2 - amassa}, ${amassa})`, transformOrigin: "bottom center", filter: "drop-shadow(0 18px 0 rgba(6,38,61,.45))" }}>
      <Img src={staticFile("douglinhas-frente.png")} style={{ position: "absolute", left: -6 * 64 * escala, top: 0, width: 448 * escala, height: 100 * escala, imageRendering: "pixelated" }} />
    </div>
  );
};

// 5 quadradinhos da fase atual
const Fases: React.FC<{ fase: number; L: Layout }> = ({ fase, L }) => (
  <div style={{ position: "absolute", top: L.fases.top, left: L.fases.esq, width: L.fases.larg, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, fontFamily: pixel }}>
    <div style={{ display: "flex", gap: 18 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <div key={n} style={{ width: 70, height: 70, borderRadius: 10, display: "grid", placeItems: "center", fontSize: 28,
          background: n === fase ? cor.amarelo : n < fase ? cor.verde : "rgba(6,38,61,.55)", color: cor.noite,
          border: `5px solid ${n === fase ? "#fff" : cor.noite}`, transform: `scale(${n === fase ? 1.15 : 1})` }}>{n}</div>
      ))}
    </div>
    <div style={{ fontSize: 30, color: "#fff", WebkitTextStroke: `6px ${cor.noite}`, paintOrder: "stroke fill" }}>PISCINA DO DOUGLINHAS</div>
  </div>
);

// faixa zebrada de perigo rolando
const Faixa: React.FC<{ y: number; dir: number }> = ({ y, dir }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: -40, right: -40, top: y, height: 74, transform: `rotate(${dir * -2}deg)`,
      backgroundImage: `repeating-linear-gradient(45deg, ${cor.amarelo} 0 40px, ${cor.noite} 40px 80px)`,
      backgroundPosition: `${dir * f * 6}px 0`, border: `6px solid ${cor.noite}` }} />
  );
};

const janela = (j: Janela) => ({ centroX: j.cx, centroY: j.cy, largura: j.largura, zoom: j.zoom, cam: j.cam });
const col = (k: Coluna) => ({ esq: k.esq, larg: k.larg, caixa: k.caixa });

const Abertura: React.FC<{ L: Layout }> = ({ L }) => {
  const f = useCurrentFrame();
  const A = L.abertura;
  const textos: [number, string[], string][] = [
    [0, ["UM TECH", "LEAD."], cor.amarelo],
    [Math.round(BATIDA * 2), ["5 FASES", "DE CAOS."], cor.rosa],
    [Math.round(BATIDA * 4), ["1 PISCINA."], cor.ciano],
  ];
  const logo = Math.round(BATIDA * 6);
  return (
    <AbsoluteFill>
      <Fundo />
      {textos.map(([de, linhas, corT], k) => (
        <Sequence key={k} from={de} durationInFrames={(k < 2 ? textos[k + 1][0] : logo) - de} layout="none">
          <Tremor forca={30}><Letreiro linhas={linhas} cor={corT} y={A.y} max={A.max} {...col(A)} /></Tremor>
          <Flash forca={0.5} dur={5} />
        </Sequence>
      ))}
      <Sequence from={logo} layout="none">
        <Tremor forca={40}><Letreiro linhas={["PISCINA DO", "DOUGLINHAS"]} cor={cor.amarelo} y={A.y - 30} max={A.max - 18} {...col(A)} /></Tremor>
        <Flash forca={0.8} dur={8} />
      </Sequence>
      <Douglinhas x={A.doug.x} y={A.doug.y} escala={A.doug.escala} atraso={4} />
      {/* ondinha da piscina no pé */}
      <div style={{ position: "absolute", left: 0, right: 0, top: A.agua, height: 400, background: cor.aguaClara, opacity: 0.85,
        clipPath: `polygon(${Array.from({ length: 13 }, (_, i) => `${(i / 12) * 100}% ${20 + Math.sin(i * 1.3 + f / 5) * 14}%`).join(",")},100% 100%,0 100%)` }} />
    </AbsoluteFill>
  );
};

const Chefao: React.FC<{ L: Layout }> = ({ L }) => {
  const f = useCurrentFrame();
  const dur = CHEFAO.ate - CHEFAO.de;
  const derrota = dur - 20;
  const piscaAlerta = Math.floor(f / 4) % 2 === 0;
  const T = L.texto;
  return (
    <AbsoluteFill>
      <Fundo alerta={f < derrota ? 1 : 0} />
      <Jogo id="chefao" {...janela(L.chefao)} inicio={CHEFAO.inicio} alerta={f < derrota ? 1 : 0} />
      <Faixa y={L.faixas[0]} dir={1} />
      <Faixa y={L.faixas[1]} dir={-1} />
      <Sequence durationInFrames={Math.round(BATIDA * 4)} layout="none">
        <Tremor forca={36}>
          <Letreiro linhas={["ALERTA!"]} cor={piscaAlerta ? cor.vermelho : "#fff"} y={T.y2 + 20} max={T.max + 14} onda={0} {...col(T)} />
          <Letreiro linhas={["BUG EM", "PRODUÇÃO"]} cor={cor.amarelo} y={T.y2 + 20 + (T.max + 14) * 1.6} max={Math.round(T.max * 0.75)} atraso={6} {...col(T)} />
        </Tremor>
        <Flash forca={0.9} dur={10} corFlash={cor.vermelho} />
      </Sequence>
      <Sequence from={Math.round(BATIDA * 4)} durationInFrames={derrota - Math.round(BATIDA * 4)} layout="none">
        <Letreiro linhas={["PEGUE OS", "HOTFIX!"]} cor={cor.verde} y={T.y2 + 20} max={T.max + 4} {...col(T)} />
      </Sequence>
      <Sequence from={derrota} layout="none">
        <Tremor forca={50}><Letreiro linhas={["DEPLOY", "SALVO!"]} cor={cor.verde} y={T.y2 + 20} max={T.max + 14} {...col(T)} /></Tremor>
        <Flash forca={1} dur={10} />
      </Sequence>
      <Fases fase={5} L={L} />
    </AbsoluteFill>
  );
};

const Mergulho: React.FC<{ L: Layout }> = ({ L }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = SPLASH - MERGULHO.de;
  const T = L.texto;
  const gotas = f >= sp ? Array.from({ length: 34 }, (_, i) => {
    const t = (f - sp) / fps, a = random(`ga${i}`) * Math.PI - Math.PI, v = 900 + random(`gv${i}`) * 1300;
    return <div key={i} style={{ position: "absolute", left: L.gotas.x + Math.cos(a) * v * t, top: L.gotas.y + Math.sin(a) * v * t + 2400 * t * t,
      width: 26, height: 26, background: i % 3 ? cor.espuma : "#fff", border: `4px solid ${cor.noite}` }} />;
  }) : null;
  return (
    <AbsoluteFill>
      <Fundo />
      <Jogo id="mergulho" {...janela(L.mergulho)} />
      <Sequence durationInFrames={sp} layout="none">
        <Letreiro linhas={["TRAJE", "COMPLETO..."]} cor={cor.amarelo} y={T.y2 + 20} max={T.max + 4} {...col(T)} />
      </Sequence>
      <Sequence from={sp} layout="none">
        <Tremor forca={60}><Letreiro linhas={["SPLASH!"]} cor={cor.espuma} y={T.y2 + 50} max={Math.round(T.max * 1.55)} {...col(T)} /></Tremor>
        <Flash forca={0.9} dur={9} corFlash={cor.espuma} />
      </Sequence>
      {gotas}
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
    const cores = [cor.vermelho, cor.amarelo, cor.ciano, cor.verde, cor.rosa];
    return <div key={i} style={{ position: "absolute", left: x, top: y, width: 18, height: 26, background: cores[i % 5],
      transform: `rotate(${t * (8 + i)}deg)` }} />;
  }) : null;
  return (
    <AbsoluteFill>
      <Fundo />
      <Jogo id="mergulho" {...janela(L.final)} inicio={MERGULHO.ate - MERGULHO.de} />
      <Letreiro linhas={["PISCINA DO", "DOUGLINHAS"]} cor={cor.amarelo} y={F.logo} max={F.logoMax} {...col(F)} />
      <Letreiro linhas={["5 FASES · 3 MODOS", "1 CHEFÃO"]} cor="#fff" y={F.info} max={F.infoMax} atraso={10} onda={0.3} {...col(F)} />
      {f >= jogue ? (
        <div style={{ position: "absolute", left: F.esq, width: F.larg, top: F.botao, display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <div style={{ fontFamily: pixel, fontSize: F.botaoTam, color: cor.noite, background: cor.verde, padding: `${F.botaoTam * 0.55}px ${F.botaoTam * 0.65}px`, borderRadius: 18,
            border: `8px solid ${cor.noite}`, boxShadow: `0 14px 0 ${cor.noite}, 0 0 60px 10px rgba(124,252,154,.7)`,
            transform: `scale(${bt * pulso}) rotate(${(1 - bt) * -12}deg)` }}>JOGUE AGORA!</div>
          <div style={{ fontFamily: pixel, fontSize: Math.round(F.botaoTam * 0.52), color: "#fff", WebkitTextStroke: `7px ${cor.noite}`, paintOrder: "stroke fill",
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
  <AbsoluteFill style={{ background: cor.noite }}>
    <Audio src={staticFile("tema.wav")} />
    <Sequence durationInFrames={c(3)}><Abertura L={L} /></Sequence>
    {MONTAGEM.map(m => (
      <Sequence key={m.id} from={m.de} durationInFrames={m.ate - m.de}>
        <Fundo />
        <Jogo id={m.id} {...janela(L.jogo)} />
        <Tremor forca={20}><Letreiro linhas={m.linhas} cor={m.cor} y={m.linhas.length > 2 ? L.texto.y3 : L.texto.y2} max={L.texto.max} {...col(L.texto)} /></Tremor>
        <Fases fase={m.fase} L={L} />
      </Sequence>
    ))}
    <Sequence from={CHEFAO.de} durationInFrames={CHEFAO.ate - CHEFAO.de}><Chefao L={L} /></Sequence>
    <Sequence from={MERGULHO.de} durationInFrames={MERGULHO.ate - MERGULHO.de}><Mergulho L={L} /></Sequence>
    <Sequence from={FINAL.de} durationInFrames={DURACAO - FINAL.de}><Final L={L} /></Sequence>
  </AbsoluteFill>
);
