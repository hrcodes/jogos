import React from "react";
import { Composition } from "remotion";
import { Propaganda } from "./Propaganda";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Propaganda" component={Propaganda} durationInFrames={900} fps={30} width={1080} height={1920} defaultProps={{ formato: "em-pe" as const }} />
    <Composition id="PropagandaDeitada" component={Propaganda} durationInFrames={900} fps={30} width={1920} height={1080} defaultProps={{ formato: "deitado" as const }} />
  </>
);
