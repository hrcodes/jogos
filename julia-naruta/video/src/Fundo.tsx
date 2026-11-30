import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { BATIDA, cor } from "./tema";

/* Fundo de pôr do sol ninja: céu laranja→amarelo, sol com raios girando, silhueta das árvores,
 * folhas de outono caindo, shurikens cruzando e um pulso de brilho a cada batida.
 * roxo = 0..1 deixa tudo na fumaça roxa do Hebizō. */
export const Fundo: React.FC<{ roxo?: number }> = ({ roxo = 0 }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const pulso = interpolate((f % BATIDA) / BATIDA, [0, 0.35], [1, 0], { extrapolateRight: "clamp" });
  const solX = width * 0.5, solY = height * 0.36, solR = Math.min(width, height) * 0.2;

  const folhas = Array.from({ length: 30 }, (_, i) => {
    const vel = 2.5 + random(`v${i}`) * 4, tam = 12 + random(`t${i}`) * 18;
    const y = -60 + ((f * vel + random(`y${i}`) * (height + 120)) % (height + 120));
    const x = random(`x${i}`) * width + Math.sin((f + i * 20) / 16) * 40;
    return <div key={i} style={{ position: "absolute", left: x, top: y, width: tam, height: tam * 0.6,
      background: i % 3 === 0 ? cor.amarelo : i % 3 === 1 ? cor.laranja : "#e8641c", borderRadius: "60% 0",
      transform: `rotate(${f * (3 + i % 5) + i * 40}deg)`, opacity: 0.85 }} />;
  });

  // shuriken que cruza a tela de vez em quando
  const shurikens = [0, 1, 2].map(i => {
    const ciclo = 150, t = ((f + i * 50) % ciclo) / ciclo, lado = i % 2 ? -1 : 1;
    const x = lado > 0 ? -120 + t * (width + 240) : width + 120 - t * (width + 240);
    const y = height * (0.15 + 0.3 * random(`sy${i}-${Math.floor((f + i * 50) / ciclo)}`));
    return (
      <svg key={i} width={70} height={70} viewBox="-10 -10 20 20" style={{ position: "absolute", left: x - 35, top: y - 35,
        transform: `rotate(${f * 24}deg)`, opacity: 0.5 }}>
        <path d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2Z" fill={cor.marrom} />
        <circle r={1.6} fill={cor.sol} />
      </svg>
    );
  });

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${cor.laranja} 0%, ${cor.laranjaClaro} 45%, ${cor.amarelo} 100%)` }}>
      {/* raios do sol girando */}
      <AbsoluteFill style={{ opacity: 0.22 + pulso * 0.1,
        background: `repeating-conic-gradient(from ${f * 0.6}deg at ${solX}px ${solY}px, ${cor.sol} 0deg 9deg, transparent 9deg 24deg)` }} />
      <div style={{ position: "absolute", left: solX - solR, top: solY - solR, width: solR * 2, height: solR * 2, borderRadius: "50%",
        background: cor.sol, boxShadow: `0 0 0 ${24 + pulso * 14}px rgba(255,243,176,.35), 0 0 160px 40px rgba(255,243,176,.7)` }} />
      {/* árvores ao longe */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: height * 0.22, background: cor.marrom, opacity: 0.55,
        clipPath: `polygon(${Array.from({ length: 25 }, (_, i) => `${(i / 24) * 100}% ${i % 2 ? 0 : 38 + random(`a${i}`) * 30}%`).join(",")},100% 100%,0 100%)` }} />
      {shurikens}
      {folhas}
      <AbsoluteFill style={{ background: cor.roxo, mixBlendMode: "multiply", opacity: roxo * (0.65 + pulso * 0.2) }} />
      <AbsoluteFill style={{ background: "#fff", opacity: pulso * 0.06 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(90,32,8,.55) 100%)" }} />
    </AbsoluteFill>
  );
};
