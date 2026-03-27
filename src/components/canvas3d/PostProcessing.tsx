import { EffectComposer, SSAO, Bloom, Vignette } from '@react-three/postprocessing';
import { useSceneStore } from '../../store/sceneStore';

function SSAOEffect() {
  return (
    <SSAO
      samples={21}
      radius={0.15}
      intensity={25}
      luminanceInfluence={0.5}
    />
  );
}

function BloomEffect() {
  return (
    <Bloom
      luminanceThreshold={0.9}
      luminanceSmoothing={0.4}
      intensity={0.3}
      mipmapBlur
    />
  );
}

export function PostProcessing() {
  const ssaoEnabled = useSceneStore((s) => s.ssaoEnabled);
  const bloomEnabled = useSceneStore((s) => s.bloomEnabled);

  if (!ssaoEnabled && !bloomEnabled) return null;

  return (
    <EffectComposer multisampling={4}>
      {ssaoEnabled ? <SSAOEffect /> : <Vignette darkness={0} offset={0} />}
      {bloomEnabled ? <BloomEffect /> : <Vignette darkness={0} offset={0} />}
      <Vignette darkness={0.3} offset={0.5} />
    </EffectComposer>
  );
}
