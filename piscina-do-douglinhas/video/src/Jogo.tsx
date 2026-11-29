import React from "react";
import { Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import gameplay from "./gameplay.json";
import { BATIDA, cor, pixel } from "./tema";

type Quadro = { x: number; y: number; ev: string[]; mode: string };
const DADOS = gameplay as Record<string, Quadro[]>;

const NATIVO_W = 1600, NATIVO_H = 900, ESCALA = 2.5;   // captura = 2,5× a tela lógica 640×360

// eventos do jogo que viram efeito no vídeo
const FX: Record<string, { txt: string; cor: string; tremor: number; grande?: boolean }> = {
  stomp: { txt: "POW!", cor: cor.amarelo, tremor: 14 },
  "item:cafe": { txt: "TURBO!", cor: cor.amarelo, tremor: 8 },
  "item:gartic": { txt: "ESCUDO!", cor: cor.ciano, tremor: 8 },
  "item:rollback": { txt: "+1 VIDA", cor: cor.rosa, tremor: 6 },
  "item:hotfix": { txt: "HOTFIX!", cor: cor.verde, tremor: 18 },
  block: { txt: "TRAVOU!", cor: cor.rosa, tremor: 16 },
  giant: { txt: "CORRIGIDO!", cor: cor.verde, tremor: 44, grande: true },
};
const DURA_FX = 22;

const quadroJpg = (id: string, i: number) => staticFile(`gameplay/${id}/${String(i).padStart(4, "0")}.jpg`);

/* Janela com o gameplay capturado: segue o Douglinhas, dá soco de zoom e glitch no corte,
 * treme e solta "POW!"/"HOTFIX!" nos eventos reais do jogo (gameplay.json). */
export const Jogo: React.FC<{
  id: string; centroY: number; centroX?: number; largura?: number; inicio?: number; zoom?: number; cam?: number; alerta?: number; esconder?: number;
}> = ({ id, centroY, centroX = 540, largura = 1000, inicio = 0, zoom = 1, cam, alerta = 0, esconder = 0 }) => {
  const JANELA_W = largura;
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const q = DADOS[id];
  const i = Math.min(q.length - 1, inicio + f);
  const imgW = NATIVO_W * zoom, imgH = NATIVO_H * zoom;
  const jx = (k: number) => (q[Math.max(0, Math.min(q.length - 1, k))].x + 15) * ESCALA * zoom;

  // câmera: média de ±8 quadros para não tremer com o personagem
  let esq: number;
  if (cam !== undefined) esq = cam * zoom;
  else {
    let soma = 0;
    for (let k = -8; k <= 8; k++) soma += jx(i + k);
    esq = soma / 17 - JANELA_W * 0.36;
  }
  esq = Math.max(0, Math.min(imgW - JANELA_W, esq));

  // efeitos dos eventos recentes
  const fx: React.ReactNode[] = [];
  let tremor = 0;
  for (let j = Math.max(inicio, i - DURA_FX); j <= i; j++) {
    q[j].ev.forEach((e, n) => {
      const d = FX[e];
      if (!d) return;
      const idade = i - j;
      tremor += d.tremor * Math.max(0, 1 - idade / 12);
      const s = spring({ frame: idade, fps, config: { damping: 8, stiffness: 220 } });
      const alpha = interpolate(idade, [DURA_FX - 6, DURA_FX], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const px = d.grande ? JANELA_W / 2 : (q[j].x + 15) * ESCALA * zoom - esq;
      const py = d.grande ? imgH * 0.35 : q[j].y * ESCALA * zoom - 20 - idade * 3;
      const tam = d.grande ? 64 : 54;
      fx.push(
        <div key={`${j}-${n}`} style={{ position: "absolute", left: px, top: py, opacity: alpha,
          transform: `translate(-50%,-50%) scale(${s}) rotate(${(random(`r${j}`) - 0.5) * 16}deg)` }}>
          <div style={{ position: "absolute", left: "50%", top: "50%", width: tam * 5.2, height: tam * 3.4, background: d.cor,
            transform: "translate(-50%,-50%)", opacity: 0.9,
            clipPath: "polygon(50% 0,61% 28%,92% 12%,76% 42%,100% 55%,72% 64%,84% 96%,55% 76%,38% 100%,34% 72%,4% 84%,22% 56%,0 34%,30% 32%,22% 4%)" }} />
          <div style={{ position: "relative", fontFamily: pixel, fontSize: tam, color: "#fff", whiteSpace: "nowrap",
            WebkitTextStroke: `${tam / 6}px ${cor.noite}`, paintOrder: "stroke fill" }}>{d.txt}</div>
        </div>,
      );
    });
  }

  // corte: soco de zoom + glitch nos primeiros quadros
  const soco = 1 + 0.14 * (1 - spring({ frame: f, fps, config: { damping: 12, stiffness: 160 } }));
  tremor += Math.max(0, 1 - f / 8) * 18;
  const tx = (random(`tx${f}`) - 0.5) * tremor, ty = (random(`ty${f}`) - 0.5) * tremor;
  const pulso = interpolate((f % BATIDA) / BATIDA, [0, 0.4], [1, 0], { extrapolateRight: "clamp" });
  const glitch = f < 7;
  const saida = interpolate(esconder, [0, 1], [0, 1]);

  const img = (estilo: React.CSSProperties = {}) => (
    <Img src={quadroJpg(id, i)} style={{ position: "absolute", left: -esq, top: 0, width: imgW, height: imgH, ...estilo }} />
  );

  return (
    <div style={{ position: "absolute", left: centroX - JANELA_W / 2, top: centroY - imgH / 2, width: JANELA_W, height: imgH,
      transform: `translate(${tx}px, ${ty + saida * 1400}px) scale(${soco * (1 - saida * 0.4)}) rotate(${saida * 8}deg)`,
      borderRadius: 26, overflow: "hidden", background: cor.noite,
      boxShadow: `0 0 0 10px #fff, 0 0 0 20px ${alerta > 0 ? cor.vermelho : cor.noite}, 0 0 ${40 + pulso * 50}px ${20 + pulso * 25}px ${alerta > 0 ? "rgba(255,59,59,.8)" : "rgba(157,230,250,.55)"}, 0 30px 0 20px rgba(6,38,61,.5)` }}>
      {img()}
      {glitch && [0, 1, 2, 3, 4, 5].map(k => {
        const y0 = random(`g${f}-${k}`) * 90, h = 4 + random(`h${f}-${k}`) * 12;
        return <div key={k} style={{ position: "absolute", inset: 0, clipPath: `inset(${y0}% 0 ${Math.max(0, 100 - y0 - h)}% 0)`,
          transform: `translateX(${(random(`d${f}-${k}`) - 0.5) * 120}px)`, filter: `hue-rotate(${random(`c${f}-${k}`) * 360}deg) saturate(2)` }}>{img()}</div>;
      })}
      {/* linhas de TV de tubo */}
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,.10) 0 2px, transparent 2px 5px)" }} />
      <div style={{ position: "absolute", inset: 0, background: cor.vermelho, mixBlendMode: "multiply", opacity: alerta * (0.25 + pulso * 0.25) }} />
      <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: interpolate(f, [0, 6], [0.9, 0], { extrapolateRight: "clamp" }) }} />
      {fx}
    </div>
  );
};
