import React from "react";
import { Audio } from "@remotion/media";
import { loadFont as baloo } from "@remotion/google-fonts/Baloo2";
import { loadFont as shrikhand } from "@remotion/google-fonts/Shrikhand";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import cenas from "./cenas.json";

const titulo = shrikhand("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] }).fontFamily;
const texto = baloo("normal", { weights: ["700"], subsets: ["latin", "latin-ext"] }).fontFamily;
const C = { creme: "#fff4dc", vermelho: "#d92f2b", marinho: "#12344d", sol: "#ffc52e" };
type Formato = "em-pe" | "deitado";

// roteiro: cada cena tem 2 compassos (90 quadros); um letreiro por cena, ou dois (um por compasso)
const FALAS: Record<string, string[]> = {
  menu: ["Um pato capitão.", "Um barquinho."], poder: ["Pegue moedas", "e poderes!"],
  tubaroes: ["Fuja dos tubarões!"], gelo: ["Escape do gelo!"], piratas: ["Drible os piratas!"], vulcao: ["Cruze o mar de fogo!"], kraken: ["Encare o Kraken!"], canhao: ["E acabe com ele!"],
};

/* Letreiro do jogo: as palavras entram com mola; o tamanho se ajusta para caber na largura. */
const Letreiro: React.FC<{ t: string; y: string; tam: number; cor?: string; atraso?: number }> = ({ t, y, tam, cor = C.creme, atraso = 0 }) => {
  const f = useCurrentFrame() - atraso, { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: "5%", right: "5%", top: y, textAlign: "center", fontFamily: titulo, fontSize: tam, lineHeight: 1.08, color: cor,
      textShadow: [.03, .06].map(k => `0 ${k}em 0 ${C.vermelho}`).concat([.09, .12].map(k => `0 ${k}em 0 ${C.marinho}`), `0 .14em .3em ${C.marinho}99`).join(",") }}>
      {t.split(" ").map((p, i) => {
        const s = spring({ frame: f - i * 3, fps, config: { damping: 11, stiffness: 190, mass: 0.6 } });
        return <span key={i} style={{ display: "inline-block", marginRight: ".24em", transform: `translateY(${(1 - s) * 60}px) scale(${s}) rotate(${(1 - s) * -10}deg)` }}>{p}</span>;
      })}
    </div>
  );
};

const Cena: React.FC<{ id: string; n: number; formato: Formato }> = ({ id, n, formato }) => {
  const f = useCurrentFrame(), emPe = formato === "em-pe", falas = FALAS[id] ?? [], fim = id === "festa" && f >= 90;
  const zoom = interpolate(f, [0, 10], [1.07, 1], { extrapolateRight: "clamp" }), tam = emPe ? 118 : 132;
  return (
    <AbsoluteFill>
      <Img src={staticFile(`gameplay/${formato}/${id}/${String(Math.min(f, n - 1)).padStart(3, "0")}.jpg`)} style={{ width: "100%", height: "100%", transform: `scale(${zoom})` }} />
      {falas.map((t, i) => (
        <Sequence key={t} from={i * 45} durationInFrames={falas.length > 1 ? 45 : 90} layout="none"><Letreiro t={t} y={id === "kraken" || id === "canhao" ? "81%" : emPe ? "13%" : "8%"} tam={tam} /></Sequence>
      ))}
      {id === "festa" && !fim && <Letreiro t="Chegou!" y={emPe ? "11%" : "7%"} tam={emPe ? 210 : 200} />}
      {fim && <Fim emPe={emPe} />}
    </AbsoluteFill>
  );
};

const Fim: React.FC<{ emPe: boolean }> = ({ emPe }) => {
  const f = useCurrentFrame() - 90, { fps } = useVideoConfig(), s = spring({ frame: f - 22, fps, config: { damping: 11 } }), pulso = 1 + Math.sin(f / 5) * 0.025;
  return (
    <AbsoluteFill style={{ fontFamily: texto, color: C.creme, textAlign: "center" }}>
      <AbsoluteFill style={{ background: `linear-gradient(${C.marinho}d0, ${C.marinho}00 42%, ${C.marinho}00 60%, ${C.marinho}e0)`, opacity: Math.min(1, f / 8) }} />
      <Letreiro t="Barquinho 3D" y={emPe ? "9%" : "6%"} tam={emPe ? 142 : 190} atraso={90} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: emPe ? "11%" : "7%", opacity: s, transform: `translateY(${(1 - s) * 70}px)` }}>
        {emPe && <div style={{ fontSize: 50, marginBottom: 26 }}>7 mares, 3 dificuldades, grátis</div>}
        <div style={{ display: "inline-block", padding: "16px 60px", borderRadius: 34, background: C.vermelho, fontSize: emPe ? 84 : 70, lineHeight: 1.25, boxShadow: "0 12px 0 #8f1a1b", transform: `scale(${pulso})` }}>Jogue agora!</div>
        <div style={{ fontSize: emPe ? 52 : 46, marginTop: 38, color: C.sol }}>hrcodes.github.io/jogos</div>
      </div>
    </AbsoluteFill>
  );
};

export const Propaganda: React.FC<{ formato: Formato }> = ({ formato }) => {
  let de = 0;
  return (
    <AbsoluteFill style={{ background: C.marinho }}>
      <Audio src={staticFile("trilha.wav")} />
      {cenas.map(c => { const ini = de; de += c.quadros; return <Sequence key={c.id} from={ini} durationInFrames={c.quadros}><Cena id={c.id} n={c.quadros} formato={formato} /></Sequence>; })}
    </AbsoluteFill>
  );
};
