import React from "react";
import { Composition } from "remotion";
import { Propaganda } from "./Propaganda";
import { ALTURA, DURACAO, FPS, LARGURA } from "./tema";

export const RemotionRoot: React.FC = () => (
  <Composition id="Propaganda" component={Propaganda} durationInFrames={DURACAO} fps={FPS} width={LARGURA} height={ALTURA} />
);
