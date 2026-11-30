import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { cor as paleta, pixel } from "./tema";

/* Letreiro de fliperama: cada letra entra com mola (escala + giro), depois as letras
 * ondulam. Tamanho se ajusta à linha mais comprida para caber em `caixa` px. */
export const Letreiro: React.FC<{
  linhas: string[]; cor: string; y: number; max?: number; atraso?: number; onda?: number; esq?: number; larg?: number; caixa?: number;
}> = ({ linhas, cor, y, max = 96, atraso = 0, onda = 1, esq = 0, larg = 1080, caixa = 960 }) => {
  const f = useCurrentFrame() - atraso;
  const { fps } = useVideoConfig();
  if (f < 0) return null;
  const maior = Math.max(...linhas.map(l => l.length));
  const tam = Math.min(max, Math.floor(caixa / maior));
  const total = linhas.join("").length, passo = Math.min(1.1, 14 / total);   // todas as letras em ~14 quadros
  let n = 0;
  return (
    <div style={{ position: "absolute", left: esq, width: larg, top: y, display: "flex", flexDirection: "column",
      alignItems: "center", gap: tam * 0.38, fontFamily: pixel, fontSize: tam, lineHeight: 1 }}>
      {linhas.map((l, li) => (
        <div key={li} style={{ display: "flex", whiteSpace: "pre" }}>
          {[...l].map((ch, ci) => {
            const i = n++;
            const s = spring({ frame: f - i * passo, fps, config: { damping: 9, stiffness: 180, mass: 0.6 } });
            const giro = interpolate(s, [0, 1], [-35, 0]);
            const dy = Math.sin((f + i * 3) / 5) * 5 * onda;
            return (
              <span key={ci} style={{ display: "inline-block", color: cor, transform: `translateY(${dy}px) scale(${s}) rotate(${giro}deg)`,
                WebkitTextStroke: `${Math.round(tam / 7)}px ${paleta.contorno}`, paintOrder: "stroke fill",
                textShadow: `0 ${Math.round(tam / 9)}px 0 ${paleta.contorno}` }}>{ch}</span>
            );
          })}
        </div>
      ))}
    </div>
  );
};
