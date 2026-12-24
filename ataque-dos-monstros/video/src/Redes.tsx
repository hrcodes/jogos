import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, fonte, Letreiro } from "./Propaganda";
import redes from "./redes.json";

/* Vídeos curtos para Instagram, TikTok e YouTube Shorts. Roteiro em redes.json.
 * Os aplicativos cobrem o pé (~20%) e a beirada direita: letreiro sempre do alto até 78% da altura. */
type CenaRede = { id: string; quadros: number; falas?: string[]; cor?: string; selo?: string; nome?: string; extra?: string; treme?: number };
export type Rede = { id: string; titulo?: string; cenas: CenaRede[] };
export const FIM = 90;
export const REDES = redes as Rede[];
export const duracao = (v: Rede) => v.cenas.reduce((s, c) => s + c.quadros, FIM);

const Selo: React.FC<{ t: string }> = ({ t }) => {
  const s = spring({ frame: useCurrentFrame() + 3, fps: 30, config: { damping: 10, stiffness: 220, mass: 0.6 } });
  return <div style={{ position: "absolute", left: 0, right: 0, top: "10.5%", textAlign: "center", fontFamily: fonte }}>
    <span style={{ display: "inline-block", padding: "10px 54px 16px", borderRadius: 36, background: C.luz, color: C.tinta, fontSize: 128, lineHeight: 1.1, boxShadow: "0 12px 0 #b98a00", transform: `scale(${s})` }}>{t}</span>
  </div>;
};

const CenaDaRede: React.FC<{ c: CenaRede; gancho: boolean; titulo?: string }> = ({ c, gancho, titulo }) => {
  const f = useCurrentFrame(), falas = c.falas ?? [], parte = Math.floor(c.quadros / Math.max(1, falas.length));
  const tremor = c.treme ? Math.sin(f * 2.3) * Math.max(0, c.treme - f) : 0, zoom = gancho ? 1 : interpolate(f, [0, 8], [1.08, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Img src={staticFile(`gameplay/em-pe/${c.id}/${String(f).padStart(3, "0")}.jpg`)} style={{ width: "100%", height: "100%", transform: `translateX(${tremor}px) scale(${zoom + Math.abs(tremor) / 500})` }} />
      <AbsoluteFill style={{ background: `linear-gradient(${C.tinta}b0, ${C.tinta}00 32%)` }} />
      {c.selo && <Selo t={c.selo} />}
      {/* o primeiro letreiro do vídeo já nasce pronto: é ele que segura o dedo, e serve de capa */}
      {falas.map((t, i) => <Sequence key={t} from={i * parte} durationInFrames={i === falas.length - 1 ? c.quadros - i * parte : parte} layout="none"><Letreiro t={t} y={c.selo ? "20.5%" : "11%"} tam={c.selo ? 104 : 142} cor={c.cor} atraso={gancho && !i ? -60 : 0} /></Sequence>)}
      {titulo && c.nome && <Letreiro t={c.nome} y={c.extra ? "68%" : "71%"} tam={132} atraso={-4} />}
      {c.extra && <Letreiro t={c.extra} y="76%" tam={92} cor={C.luz} atraso={14} />}
    </AbsoluteFill>
  );
};

const Fim: React.FC<{ fundo: CenaRede }> = ({ fundo }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), s = spring({ frame: f - 10, fps, config: { damping: 12 } }), pulso = 1 + Math.sin(f / 5) * 0.025;
  return (
    <AbsoluteFill style={{ fontFamily: fonte, color: C.branco, textAlign: "center" }}>
      <Img src={staticFile(`gameplay/em-pe/${fundo.id}/${String(fundo.quadros - 1).padStart(3, "0")}.jpg`)} style={{ width: "100%", height: "100%", filter: "blur(9px)", transform: "scale(1.06)" }} />
      <AbsoluteFill style={{ background: `${C.tinta}b8` }} />
      <Letreiro t="Ataque" y="15%" tam={230} atraso={-3} />
      <Letreiro t="dos Monstros" y="27.5%" tam={160} cor={C.luz} />
      <div style={{ position: "absolute", left: 0, right: 0, top: "42%", opacity: s, transform: `translateY(${(1 - s) * 60}px)` }}>
        <div style={{ fontSize: 70, marginBottom: 34 }}>10 fases grátis, sem baixar nada</div>
        <div style={{ display: "inline-block", padding: "16px 70px 22px", borderRadius: 40, background: C.rosa, fontSize: 112, lineHeight: 1.2, boxShadow: `0 14px 0 ${C.rosaEscuro}`, transform: `scale(${pulso})` }}>Jogue grátis</div>
        <div style={{ fontSize: 84, marginTop: 52, color: C.luz }}>link na bio</div>
        <div style={{ fontSize: 48, marginTop: 10 }}>hrcodes.github.io/jogos</div>
        <div style={{ fontSize: 58, marginTop: 70 }}>HRO Games X</div>
        <div style={{ fontSize: 46, marginTop: 2, opacity: 0.85 }}>@hrogamesx</div>
      </div>
    </AbsoluteFill>
  );
};

export const VideoDeRede: React.FC<{ id: string }> = ({ id }) => {
  const v = REDES.find(x => x.id === id)!, total = duracao(v);
  let de = 0;
  return (
    <AbsoluteFill style={{ background: C.tinta, textWrap: "balance" }}>
      <Audio src={staticFile(`redes/${v.id}.wav`)} />
      {v.cenas.map((c, i) => { const ini = de; de += c.quadros; return <Sequence key={c.id} from={ini} durationInFrames={c.quadros}><CenaDaRede c={c} gancho={!i} titulo={v.titulo} /></Sequence>; })}
      {v.titulo && <Sequence durationInFrames={total - FIM} layout="none"><Letreiro t={v.titulo} y="10%" tam={132} cor={C.luz} atraso={-60} /></Sequence>}
      <Sequence from={total - FIM} durationInFrames={FIM}><Fim fundo={v.cenas[v.cenas.length - 1]} /></Sequence>
    </AbsoluteFill>
  );
};
