import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { BATIDA, cor } from "./tema";

/* Fundo de piscina: azulejo, reflexo de luz (cáustica) mexendo, bolhas subindo e um pulso
 * de brilho a cada batida da música. alerta = 0..1 deixa tudo vermelho (chefão). */
export const Fundo: React.FC<{ alerta?: number }> = ({ alerta = 0 }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const naBatida = (f % BATIDA) / BATIDA;
  const pulso = interpolate(naBatida, [0, 0.35], [1, 0], { extrapolateRight: "clamp" });
  const bolhas = Array.from({ length: 26 }, (_, i) => {
    const vel = 3 + random(`v${i}`) * 5, tam = 10 + random(`t${i}`) * 26;
    const y = height + 60 - ((f * vel + random(`y${i}`) * height) % (height + 180));
    const x = random(`x${i}`) * width + Math.sin((f + i * 20) / 18) * 14;
    return <div key={i} style={{ position: "absolute", left: x, top: y, width: tam, height: tam, borderRadius: "50%",
      border: `3px solid ${cor.espuma}`, background: "rgba(255,255,255,.12)", opacity: 0.55 }} />;
  });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${cor.aguaClara} 0%, ${cor.agua} 45%, ${cor.noite} 100%)` }}>
      {/* azulejo da piscina */}
      <AbsoluteFill style={{ opacity: 0.22,
        backgroundImage: "linear-gradient(rgba(255,255,255,.7) 4px, transparent 4px), linear-gradient(90deg, rgba(255,255,255,.7) 4px, transparent 4px)",
        backgroundSize: "90px 90px", backgroundPosition: `${Math.sin(f / 40) * 12}px ${Math.cos(f / 50) * 12}px` }} />
      {/* cáustica: manchas de luz que ondulam */}
      <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.35 + pulso * 0.15,
        background: [0, 1, 2, 3, 4].map(i => {
          const x = 50 + Math.sin(f / (30 + i * 7) + i * 2) * 45, y = 15 + i * 20 + Math.cos(f / (25 + i * 5) + i) * 8;
          return `radial-gradient(ellipse 340px 120px at ${x}% ${y}%, rgba(157,230,250,.55), transparent 70%)`;
        }).join(",") }} />
      {bolhas}
      <AbsoluteFill style={{ background: cor.vermelho, mixBlendMode: "multiply", opacity: alerta * (0.55 + pulso * 0.3) }} />
      <AbsoluteFill style={{ background: "#fff", opacity: pulso * 0.06 }} />
      {/* vinheta */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(6,38,61,.65) 100%)" }} />
    </AbsoluteFill>
  );
};
