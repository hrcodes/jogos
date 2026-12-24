import React from "react";
import { Composition } from "remotion";
import { Propaganda } from "./Propaganda";
import { duracao, REDES, VideoDeRede } from "./Redes";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Propaganda" component={Propaganda} durationInFrames={900} fps={30} width={1080} height={1920} defaultProps={{ formato: "em-pe" as const }} />
    <Composition id="PropagandaDeitada" component={Propaganda} durationInFrames={900} fps={30} width={1920} height={1080} defaultProps={{ formato: "deitado" as const }} />
    {REDES.map(v => <Composition key={v.id} id={v.id} component={VideoDeRede} durationInFrames={duracao(v)} fps={30} width={1080} height={1920} defaultProps={{ id: v.id }} />)}
  </>
);
