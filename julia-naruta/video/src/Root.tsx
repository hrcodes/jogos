import React from "react";
import { Composition } from "remotion";
import { DEITADO, EM_PE, Propaganda } from "./Propaganda";
import { DURACAO, FPS } from "./tema";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Propaganda" component={Propaganda} durationInFrames={DURACAO} fps={FPS} width={1080} height={1920} defaultProps={{ L: EM_PE }} />
    <Composition id="PropagandaDeitada" component={Propaganda} durationInFrames={DURACAO} fps={FPS} width={1920} height={1080} defaultProps={{ L: DEITADO }} />
  </>
);
