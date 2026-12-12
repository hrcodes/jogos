import React from "react";
import { Audio } from "@remotion/media";
import { loadFont as fredoka } from "@remotion/google-fonts/Fredoka";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import cenas from "./cenas.json";

const fonte = fredoka("normal", { weights: ["600", "700"], subsets: ["latin", "latin-ext"] }).fontFamily;
const C = { branco: "#ffffff", azul: "#3d8bfd", azulEscuro: "#1f5fd1", tinta: "#22304a", sol: "#ffe066" };
type Formato = "em-pe" | "deitado";

// roteiro: o que você FAZ no jogo (os mundos só aparecem de fundo). Cada cena tem 2 compassos (90 quadros):
// um letreiro por cena, ou dois (um por compasso)
const FALAS: Record<string, string[]> = {
  ligar: ["Ligue suas torres", "e mande as tropas!"], conquista: ["Conquiste as bases!"], cores: ["Vença as outras cores!"],
  estrategia: ["Use estratégia:", "ache a jogada certa!"], bomba: ["Chame o avião!", "Bombardeio!"],
  congela: ["Pare o tempo", "dos inimigos!"], reforco: ["Reforço na hora:", "+10 em cada torre!"], desafio: ["Cada fase,", "um desafio novo!"],
};
// cada cena com a sua cor no letreiro (combina com o mundo do fundo)
const COR: Record<string, string> = { conquista: "#8fd8ff", cores: "#ffc96a", estrategia: "#b8c4ff", bomba: "#ffe066", congela: "#8fd8ff", reforco: "#9dffb0", desafio: "#ffc0dd" };

/* Letreiro: as palavras entram com mola, com contorno escuro e sombra de botão. */
const Letreiro: React.FC<{ t: string; y: string; tam: number; cor?: string; atraso?: number }> = ({ t, y, tam, cor = C.branco, atraso = 0 }) => {
  const f = useCurrentFrame() - atraso, { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: "5%", right: "5%", top: y, textAlign: "center", fontFamily: fonte, fontWeight: 700, fontSize: tam, lineHeight: 1.08, color: cor,
      WebkitTextStroke: `${tam * 0.05}px ${C.tinta}`, paintOrder: "stroke fill", textShadow: `0 ${tam * 0.07}px 0 ${C.tinta}, 0 ${tam * 0.12}px ${tam * 0.25}px #000a` }}>
      {t.split(" ").map((p, i) => {
        const s = spring({ frame: f - i * 3, fps, config: { damping: 11, stiffness: 190, mass: 0.6 } });
        return <span key={i} style={{ display: "inline-block", marginRight: ".24em", transform: `translateY(${(1 - s) * 60}px) scale(${s}) rotate(${(1 - s) * -8}deg)` }}>{p}</span>;
      })}
    </div>
  );
};

const Cena: React.FC<{ id: string; n: number; formato: Formato }> = ({ id, n, formato }) => {
  const f = useCurrentFrame(), emPe = formato === "em-pe", falas = FALAS[id] ?? [], fim = id === "festa" && f >= 90;
  // deitado: a ilha é em pé, então aproxima um pouco para encher a tela
  const zoom = interpolate(f, [0, 10], [1.07, 1], { extrapolateRight: "clamp" }) * (emPe ? 1 : 1.18), tam = emPe ? 112 : 104;
  return (
    <AbsoluteFill>
      {fim
        ? <Img src={staticFile(`gameplay/${formato}/ligar/060.jpg`)} style={{ width: "100%", height: "100%", transform: `scale(${zoom * (1.04 + (f - 90) / 900)})`, filter: `blur(${Math.min(8, (f - 90) / 2)}px)` }} />
        : <Img src={staticFile(`gameplay/${formato}/${id}/${String(Math.min(f, n - 1)).padStart(3, "0")}.jpg`)} style={{ width: "100%", height: "100%", transform: `scale(${zoom})` }} />}
      {falas.map((t, i) => (
        <Sequence key={t} from={i * 45} durationInFrames={falas.length > 1 ? 45 : 90} layout="none"><Letreiro t={t} y={emPe ? "9%" : "5%"} tam={tam} cor={COR[id]} /></Sequence>
      ))}
      {id === "festa" && !fim && <Letreiro t="Vitória!" y={emPe ? "9%" : "5%"} tam={emPe ? 190 : 160} cor={C.sol} />}
      {fim && <Fim emPe={emPe} />}
    </AbsoluteFill>
  );
};

const Fim: React.FC<{ emPe: boolean }> = ({ emPe }) => {
  const f = useCurrentFrame() - 90, { fps } = useVideoConfig(), s = spring({ frame: f - 22, fps, config: { damping: 11 } }), pulso = 1 + Math.sin(f / 5) * 0.025;
  return (
    <AbsoluteFill style={{ fontFamily: fonte, fontWeight: 600, color: C.branco, textAlign: "center" }}>
      <AbsoluteFill style={{ background: `linear-gradient(${C.tinta}e8, ${C.tinta}90 42%, ${C.tinta}90 60%, ${C.tinta}f4)`, opacity: Math.min(1, f / 8) }} />
      <Letreiro t="Batalha das Torres" y={emPe ? "7%" : "6%"} tam={emPe ? 150 : 150} cor={C.sol} atraso={90} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: emPe ? "11%" : "7%", opacity: s, transform: `translateY(${(1 - s) * 70}px)` }}>
        <div style={{ fontSize: emPe ? 54 : 48, marginBottom: 26 }}>100 fases, 10 mundos, grátis</div>
        <div style={{ display: "inline-block", padding: "16px 60px", borderRadius: 34, background: C.azul, fontWeight: 700, fontSize: emPe ? 84 : 70, lineHeight: 1.25, boxShadow: `0 12px 0 ${C.azulEscuro}`, transform: `scale(${pulso})` }}>Jogue agora!</div>
        <div style={{ fontSize: emPe ? 52 : 46, marginTop: 38, color: C.sol }}>hrcodes.github.io/jogos</div>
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
