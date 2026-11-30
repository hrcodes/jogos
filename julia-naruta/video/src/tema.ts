import { loadFont } from "@remotion/google-fonts/PressStart2P";

export const FPS = 30;
export const DURACAO = 30 * FPS;                    // 30 s = 20 compassos da trilha

// trilha (scripts/musica-wav.mjs): passo de 0,1875 s, 8 passos por compasso = 1,5 s = 45 quadros
export const COMPASSO = 45;
export const BATIDA = COMPASSO / 4;                 // 11,25 quadros
export const compasso = (n: number) => (n - 1) * COMPASSO;

export const { fontFamily: pixel } = loadFont("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] });

// paleta do jogo (amarelo e laranja, as cores da Julia)
export const cor = {
  contorno: "#5a2008",
  marrom: "#8a3300",
  laranja: "#ff6b00",
  laranjaClaro: "#ff9f1c",
  amarelo: "#ffd23f",
  sol: "#fff3b0",
  creme: "#fff8e7",
  roxo: "#7b3fa0",
  roxoEscuro: "#2a1240",
  azul: "#6fc3ff",
  rosa: "#ff7aa2",
  verde: "#8fe36b",
  verdeAgua: "#6fe0c8",
  branco: "#ffffff",
};
