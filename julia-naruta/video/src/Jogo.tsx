import React from "react";
import { Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import gameplay from "./gameplay.json";
import { BATIDA, cor, pixel } from "./tema";

type Quadro = { ev: string[] };
const DADOS = gameplay as Record<string, Quadro[]>;

// eventos do jogo que viram efeito no vídeo (o jogo já desenha os "POW!" pequenos; aqui é o soco na tela)
const FX: Record<string, { txt?: string; cor?: string; tremor: number }> = {
  "boss-hit:": { txt: "ACERTOU!", cor: cor.amarelo, tremor: 26 },
  block: { tremor: 12 },
  "t-rope": { tremor: 10 },
  "t-free": { txt: "SOLTA!", cor: cor.amarelo, tremor: 30 },
  "boss-start": { tremor: 24 },
  "boss-win": { tremor: 40 },
  curva: { tremor: 8 },
  lamen: { txt: "+1 VIDA", cor: cor.rosa, tremor: 6 },
};
const DURA_FX = 22;

const quadroJpg = (id: string, i: number) => staticFile(`gameplay/${id}/${String(i).padStart(4, "0")}.jpg`);

/* Janela em pé (9:16) com o gameplay capturado: soco de zoom e glitch no corte, treme e solta
 * letreiro nos eventos reais do jogo (gameplay.json). */
export const Jogo: React.FC<{ id: string; cx: number; cy: number; largura: number; inicio?: number; roxo?: number }> = ({
  id, cx, cy, largura, inicio = 0, roxo = 0,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const q = DADOS[id];
  const i = Math.min(q.length - 1, inicio + f);
  const W = largura, H = Math.round((largura * 16) / 9);

  const fx: React.ReactNode[] = [];
  let tremor = 0;
  for (let j = Math.max(inicio, i - DURA_FX); j <= i; j++) {
    q[j].ev.forEach((e, n) => {
      const d = FX[e];
      if (!d) return;
      const idade = i - j;
      tremor += d.tremor * Math.max(0, 1 - idade / 12);
      if (!d.txt) return;
      const s = spring({ frame: idade, fps, config: { damping: 8, stiffness: 220 } });
      const alpha = interpolate(idade, [DURA_FX - 6, DURA_FX], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const tam = Math.round(W * 0.085);
      fx.push(
        <div key={`${j}-${n}`} style={{ position: "absolute", left: W / 2, top: H * 0.3 - idade * 2, opacity: alpha,
          transform: `translate(-50%,-50%) scale(${s}) rotate(${(random(`r${j}`) - 0.5) * 16}deg)` }}>
          <div style={{ position: "absolute", left: "50%", top: "50%", width: tam * 7, height: tam * 3.6, background: d.cor,
            transform: "translate(-50%,-50%)", opacity: 0.92,
            clipPath: "polygon(50% 0,61% 28%,92% 12%,76% 42%,100% 55%,72% 64%,84% 96%,55% 76%,38% 100%,34% 72%,4% 84%,22% 56%,0 34%,30% 32%,22% 4%)" }} />
          <div style={{ position: "relative", fontFamily: pixel, fontSize: tam, color: "#fff", whiteSpace: "nowrap",
            WebkitTextStroke: `${tam / 6}px ${cor.contorno}`, paintOrder: "stroke fill" }}>{d.txt}</div>
        </div>,
      );
    });
  }

  // corte: soco de zoom + glitch nos primeiros quadros
  const soco = 1 + 0.12 * (1 - spring({ frame: f, fps, config: { damping: 12, stiffness: 160 } }));
  tremor += Math.max(0, 1 - f / 8) * 18;
  const tx = (random(`tx${f}`) - 0.5) * tremor, ty = (random(`ty${f}`) - 0.5) * tremor;
  const pulso = interpolate((f % BATIDA) / BATIDA, [0, 0.4], [1, 0], { extrapolateRight: "clamp" });
  const glitch = f < 6;
  const img = (estilo: React.CSSProperties = {}) => (
    <Img src={quadroJpg(id, i)} style={{ position: "absolute", inset: 0, width: W, height: H, ...estilo }} />
  );
  const borda = Math.max(6, Math.round(W / 90));

  return (
    <div style={{ position: "absolute", left: cx - W / 2, top: cy - H / 2, width: W, height: H,
      transform: `translate(${tx}px, ${ty}px) scale(${soco})`, borderRadius: Math.round(W / 22), overflow: "hidden", background: cor.contorno,
      boxShadow: `0 0 0 ${borda}px ${cor.creme}, 0 0 0 ${borda * 2}px ${roxo > 0 ? cor.roxo : cor.contorno}, 0 0 ${40 + pulso * 50}px ${20 + pulso * 25}px ${roxo > 0 ? "rgba(123,63,160,.8)" : "rgba(255,243,176,.6)"}, 0 ${borda * 3}px 0 ${borda * 2}px rgba(90,32,8,.45)` }}>
      {img()}
      {glitch && [0, 1, 2, 3, 4, 5].map(k => {
        const y0 = random(`g${f}-${k}`) * 90, h = 4 + random(`h${f}-${k}`) * 12;
        return <div key={k} style={{ position: "absolute", inset: 0, clipPath: `inset(${y0}% 0 ${Math.max(0, 100 - y0 - h)}% 0)`,
          transform: `translateX(${(random(`d${f}-${k}`) - 0.5) * W * 0.12}px)`, filter: `hue-rotate(${random(`c${f}-${k}`) * 360}deg) saturate(2)` }}>{img()}</div>;
      })}
      <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: interpolate(f, [0, 6], [0.85, 0], { extrapolateRight: "clamp" }) }} />
      {fx}
    </div>
  );
};
