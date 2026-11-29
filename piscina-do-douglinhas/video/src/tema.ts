import { loadFont } from "@remotion/google-fonts/PressStart2P";

export const FPS = 30;
export const LARGURA = 1080;
export const ALTURA = 1920;
export const DURACAO = 30 * FPS;                    // 30 s = os 16 compassos da música tema

// música tema: 128 BPM, 4 batidas por compasso (src/musica.js do jogo)
export const BATIDA = (FPS * 60) / 128;             // 14,0625 quadros
export const compasso = (n: number) => Math.round((n - 1) * BATIDA * 4);

export const { fontFamily: pixel } = loadFont("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] });

// paleta do jogo
export const cor = {
  noite: "#06263d",
  agua: "#1b8fd1",
  aguaClara: "#56c8ee",
  espuma: "#9de6fa",
  amarelo: "#ffd166",
  rosa: "#ff7aa2",
  verde: "#7CFC9A",
  ciano: "#4fd1ff",
  vermelho: "#ff3b3b",
  branco: "#ffffff",
};
