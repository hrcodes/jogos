import React from "react";
import { Audio } from "@remotion/media";
import { loadFont as lilita } from "@remotion/google-fonts/LilitaOne";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import cenas from "./cenas.json";

export const fonte = lilita("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] }).fontFamily;
export const C = { branco: "#ffffff", tinta: "#1a1244", luz: "#ffd83a", rosa: "#ef3d78", rosaEscuro: "#9c1b4b" };
type Formato = "em-pe" | "deitado";

// cada cena tem 2 compassos (90 quadros): um letreiro, ou dois (um por compasso)
const FALAS: Record<string, string[]> = {
  dormir: ["Hora de dormir…"], armario: ["Mas tem algo", "no armário!"], brinquedos: ["Chame os brinquedos!"], monstros: ["15 monstros", "querem a cama!"],
  foguete: ["Lá vai o Foguete!"], evolui: ["Seus brinquedos", "evoluem!"], susto: ["Não deixe", "ela acordar!"], rei: ["Vença o", "Rei Papão!"],
};
const COR: Record<string, string> = { armario: "#b6ff7a", brinquedos: C.luz, monstros: "#c9b4ff", foguete: "#ffb06a", evolui: C.luz, susto: "#ff9dbb", rei: "#e0a8ff" };

/* Letreiro: as palavras entram com mola, com contorno escuro e sombra de botão. */
export const Letreiro: React.FC<{ t: string; y: string; tam: number; cor?: string; atraso?: number }> = ({ t, y, tam, cor = C.branco, atraso = 0 }) => {
  const f = useCurrentFrame() - atraso, { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: "4%", right: "4%", top: y, textAlign: "center", fontFamily: fonte, fontSize: tam, lineHeight: 1.05, color: cor,
      WebkitTextStroke: `${tam * 0.09}px ${C.tinta}`, paintOrder: "stroke fill", textShadow: `0 ${tam * 0.07}px 0 ${C.tinta}, 0 ${tam * 0.12}px ${tam * 0.25}px #000a` }}>
      {t.split(" ").map((p, i) => {
        const s = spring({ frame: f - i * 3, fps, config: { damping: 11, stiffness: 190, mass: 0.6 } });
        return <span key={i} style={{ display: "inline-block", margin: "0 .13em", transform: `translateY(${(1 - s) * 60}px) scale(${s}) rotate(${(1 - s) * -8}deg)` }}>{p}</span>;
      })}
    </div>
  );
};

const Cena: React.FC<{ id: string; n: number; formato: Formato }> = ({ id, n, formato }) => {
  const f = useCurrentFrame(), emPe = formato === "em-pe", falas = FALAS[id] ?? [], fim = id === "manha" && f >= 90, tam = emPe ? 138 : 122, y = emPe ? "9%" : "5%";
  const zoom = interpolate(f, [0, 10], [id === "dormir" ? 1 : 1.07, 1], { extrapolateRight: "clamp" }), tremor = id === "rei" ? Math.sin(f * 2.3) * Math.max(0, 14 - f) : 0;
  return (
    <AbsoluteFill style={{ opacity: id === "dormir" ? Math.min(1, f / 10) : 1 }}>
      <Img src={staticFile(`gameplay/${formato}/${id}/${String(Math.min(f, n - 1)).padStart(3, "0")}.jpg`)} style={{ width: "100%", height: "100%", transform: `translateX(${tremor}px) scale(${zoom + Math.abs(tremor) / 700})`, filter: fim ? `blur(${Math.min(7, (f - 90) / 2)}px)` : undefined }} />
      {falas.map((t, i) => <Sequence key={t} from={i * 45} durationInFrames={falas.length > 1 ? 45 : 90} layout="none"><Letreiro t={t} y={y} tam={tam} cor={COR[id]} /></Sequence>)}
      {id === "manha" && !fim && <Letreiro t="Bom dia!" y={y} tam={emPe ? 190 : 160} cor={C.luz} />}
      {fim && <Fim emPe={emPe} />}
    </AbsoluteFill>
  );
};

const Fim: React.FC<{ emPe: boolean }> = ({ emPe }) => {
  const f = useCurrentFrame() - 90, { fps } = useVideoConfig(), s = spring({ frame: f - 20, fps, config: { damping: 11 } }), pulso = 1 + Math.sin(f / 5) * 0.025;
  return (
    <AbsoluteFill style={{ fontFamily: fonte, color: C.branco, textAlign: "center" }}>
      <AbsoluteFill style={{ background: `linear-gradient(${C.tinta}e8, ${C.tinta}80 45%, ${C.tinta}80 58%, ${C.tinta}f4)`, opacity: Math.min(1, f / 8) }} />
      <Letreiro t="Ataque" y={emPe ? "9%" : "5%"} tam={emPe ? 230 : 190} atraso={90} />
      <Letreiro t="dos Monstros" y={emPe ? "21.5%" : "23%"} tam={emPe ? 166 : 170} cor={C.luz} atraso={94} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: emPe ? "11%" : "6%", opacity: s, transform: `translateY(${(1 - s) * 70}px)` }}>
        <div style={{ fontSize: emPe ? 58 : 52, marginBottom: 26 }}>Comece grátis, direto no navegador</div>
        <div style={{ display: "inline-block", padding: "16px 64px 20px", borderRadius: 36, background: C.rosa, fontSize: emPe ? 92 : 76, lineHeight: 1.2, boxShadow: `0 12px 0 ${C.rosaEscuro}`, transform: `scale(${pulso})` }}>Jogue agora!</div>
        <div style={{ fontSize: emPe ? 56 : 48, marginTop: 38, color: C.luz }}>hrcodes.github.io/jogos</div>
      </div>
    </AbsoluteFill>
  );
};

export const Propaganda: React.FC<{ formato: Formato }> = ({ formato }) => {
  let de = 0;
  return (
    <AbsoluteFill style={{ background: C.tinta }}>
      <Audio src={staticFile("trilha.wav")} />
      {cenas.map(c => { const ini = de; de += c.quadros; return <Sequence key={c.id} from={ini} durationInFrames={c.quadros}><Cena id={c.id} n={c.quadros} formato={formato} /></Sequence>; })}
    </AbsoluteFill>
  );
};
