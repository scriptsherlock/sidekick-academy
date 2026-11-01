import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { Group, Mesh, OrthographicCamera } from 'three';
import { simulate, frameAt } from '../core/simulation';
import type { Action, Scene, SimulationFrame, SimulationResult } from '../core/types';
import './scene.css';

export interface WorldProps {
  scene: Scene;
  action: Action | null;
  playId: number;
  paused: boolean;
  reducedMotion: boolean;
  lit: number;
  mode?: 'idle' | 'scan' | 'celebrate';
  simpleView?: boolean;
  onComplete?: (result: SimulationResult) => void;
  onPerformance?: (stats: { fps: number; drawCalls: number; triangles: number }) => void;
}

export type PipAnimationState = 'idle' | 'blink' | 'head-tilt' | 'walk' | 'jump' | 'duck' | 'scan' | 'bump' | 'recovery' | 'celebration';

const COLORS = { mint: '#83bfa2', dark: '#294f43', face: '#fff5d9', grass: '#a6bd7d', dirt: '#d7c4a1', stone: '#efe5c9', water: '#b4d6c6', coral: '#cf8264', gold: '#f5c76b' };
const IDLE_FRAME: SimulationFrame = { t: 0, x: -2.8, y: 0, height: 1.2, pose: 'walk' };

function usePlayback(props: WorldProps) {
  // Parents may rebuild scene objects when opening a notebook or pausing. A new
  // object identity must never rewind an in-flight physical action.
  const result = useMemo(() => props.action ? simulate(props.scene, props.action) : null, [props.scene.barrier, props.scene.gap, props.scene.clearance, props.action, props.playId]);
  const elapsed = useRef(0);
  const complete = useRef(false);
  const callback = useRef(props.onComplete);
  callback.current = props.onComplete;
  useEffect(() => { elapsed.current = 0; complete.current = false; }, [result, props.playId]);
  return (delta: number): { frame: SimulationFrame; playing: boolean; result: SimulationResult | null } => {
    if (!result) return { frame: IDLE_FRAME, playing: false, result: null };
    if (!props.paused) elapsed.current = Math.min(result.duration, elapsed.current + Math.min(delta, 0.05));
    const progress = elapsed.current / result.duration;
    if (progress >= 1 && !complete.current) { complete.current = true; callback.current?.(result); }
    return { frame: frameAt(result, progress), playing: progress < 1, result };
  };
}

function Box({ position, size, color, radius = 0.08, rotation }: { position: [number, number, number]; size: [number, number, number]; color: string; radius?: number; rotation?: [number, number, number] }) {
  return <RoundedBox position={position} args={size} radius={Math.min(radius, ...size.map(v => v / 2 - 0.001))} smoothness={2} rotation={rotation} castShadow receiveShadow><meshStandardMaterial color={color} roughness={0.92} /></RoundedBox>;
}

function Tree({ position, scale = 1, shade = '#88a57a' }: { position: [number, number, number]; scale?: number; shade?: string }) {
  return <group position={position} scale={scale}>
    <mesh position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.07, 0.12, 0.85, 7]} /><meshStandardMaterial color="#aa8866" /></mesh>
    <mesh position={[0, 1.03, 0]} castShadow><icosahedronGeometry args={[0.68, 1]} /><meshStandardMaterial color={shade} flatShading /></mesh>
    <mesh position={[0.22, 0.77, 0.13]} castShadow><icosahedronGeometry args={[0.45, 0]} /><meshStandardMaterial color={shade} flatShading /></mesh>
  </group>;
}

function Flower({ position, color = '#f4d8b0' }: { position: [number, number, number]; color?: string }) {
  return <group position={position}>
    <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.015, 0.015, 0.25, 4]} /><meshStandardMaterial color="#77966d" /></mesh>
    <mesh position={[0, 0.28, 0]} rotation={[0.4, 0, 0]}><dodecahedronGeometry args={[0.09, 0]} /><meshStandardMaterial color={color} /></mesh>
  </group>;
}

function Lantern({ position, brightness = 1 }: { position: [number, number, number]; brightness?: number }) {
  return <group position={position}>
    <mesh position={[0, 0.25, 0]} castShadow><cylinderGeometry args={[0.025, 0.035, 0.5, 6]} /><meshStandardMaterial color="#795f45" /></mesh>
    <Box position={[0, 0.55, 0]} size={[0.23, 0.28, 0.23]} color={brightness > 0.5 ? '#f8d68c' : '#b5b5a0'} radius={0.035} />
    <mesh position={[0, 0.72, 0]}><coneGeometry args={[0.2, 0.16, 4]} /><meshStandardMaterial color="#7b8e72" /></mesh>
  </group>;
}

function IslandChunk({ center, width, depth = 3.8 }: { center: number; width: number; depth?: number }) {
  return <group position={[center, 0, 0]}>
    <Box position={[0, -0.37, 0]} size={[width, 0.72, depth]} color={COLORS.dirt} radius={0.28} />
    <Box position={[0, -0.06, 0]} size={[width + 0.04, 0.19, depth + 0.04]} color={COLORS.grass} radius={0.1} />
    <Box position={[0, 0.015, 0.42]} size={[width - 0.03, 0.06, 1.32]} color={COLORS.stone} radius={0.025} />
    <mesh position={[-width / 4, -0.86, 0.6]} rotation={[0.2, 0.3, 0.15]}><dodecahedronGeometry args={[0.7, 0]} /><meshStandardMaterial color="#c1b597" flatShading /></mesh>
    <mesh position={[width / 4, -0.63, -0.5]} rotation={[0.1, 0.4, 0.2]}><dodecahedronGeometry args={[0.6, 0]} /><meshStandardMaterial color="#cdbb9a" flatShading /></mesh>
  </group>;
}

function Course({ scene }: { scene: Scene }) {
  const edge = 3.9;
  const gap = scene.gap;
  return <group position={[0, 0.1, 0]}>
    {gap > 0 ? <><IslandChunk center={-(edge + gap / 2) / 2} width={edge - gap / 2} /><IslandChunk center={(edge + gap / 2) / 2} width={edge - gap / 2} /></> : <IslandChunk center={0} width={edge * 2} />}
    {/* The visible hazard bounds match core/simulation.ts, in metres. */}
    {scene.barrier > 0 && <group position={[0, 0, 0.42]}>
      <Box position={[0, scene.barrier / 2 + 0.05, 0]} size={[0.7, scene.barrier, 1.27]} color="#c98368" radius={0.055} />
      <Box position={[0, scene.barrier + 0.005, 0]} size={[0.7, 0.09, 1.38]} color="#e1b094" radius={0.03} />
      {[0.2, -0.2].map(z => <Box key={z} position={[-0.357, scene.barrier / 2, z]} size={[0.015, Math.max(0.04, scene.barrier - 0.12), 0.018]} color="#e3ae8c" radius={0.002} />)}
      {gap > 0 && [-0.84, 0.84].map(z => <Box key={z} position={[0, scene.barrier / 2 + 0.05, z]} size={[gap + 0.65, 0.13, 0.24]} color="#b88c66" radius={0.025} />)}
    </group>}
    {scene.clearance < 3 && <group position={[0, 0, 0.42]}>
      {[-0.78, 0.78].map(z => <Box key={z} position={[0, (scene.clearance + 0.22) / 2, z]} size={[0.58, scene.clearance + 0.22, 0.2]} color="#a4b79b" radius={0.045} />)}
      <Box position={[0, scene.clearance + 0.23, 0]} size={[1.1, 0.36, 1.8]} color="#789a7a" radius={0.07} />
      <Box position={[0, scene.clearance + 0.46, 0]} size={[1.1, 0.1, 1.88]} color="#b4c394" radius={0.045} />
    </group>}
    <group position={[-3.15, 0.07, -0.55]}><mesh><cylinderGeometry args={[0.2, 0.2, 0.045, 24]} /><meshStandardMaterial color="#e6c278" /></mesh><mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.1, 0.13, 24]} /><meshBasicMaterial color="#fff3cd" /></mesh></group>
    <Lantern position={[2.88, 0.05, -0.6]} brightness={scene.beacon} />
    <Tree position={[-3.1, 0.02, -1.2]} scale={0.9} />
    <Tree position={[2.9, 0.02, -1.22]} scale={0.66} shade="#87a87e" />
    <Tree position={[3.45, 0.02, 1.1]} scale={0.6} shade="#9aae82" />
    <Flower position={[-2.15, 0.04, 1.23]} /><Flower position={[-2.38, 0.04, 1.35]} color="#f0b4a0" />
    <Flower position={[2.07, 0.04, 1.28]} color="#fff0cc" /><Flower position={[2.31, 0.04, 1.4]} color="#f0b4a0" />
    {[-2, -0.7, 1.8].filter(x => Math.abs(x) > gap / 2 + 0.4).map((x, i) => <mesh key={x} position={[x, 0.06, -1.38]} rotation={[0, i, 0]}><dodecahedronGeometry args={[0.14 + i * 0.025, 0]} /><meshStandardMaterial color="#b5b593" flatShading /></mesh>)}
  </group>;
}

function Lighthouse({ lit }: { lit: number }) {
  const on = lit >= 7;
  return <group position={[3.3, -0.08, -4.8]} scale={0.85}>
    <mesh position={[0, -0.4, 0]} receiveShadow><cylinderGeometry args={[1.4, 1.1, 0.65, 9]} /><meshStandardMaterial color="#b6b38f" flatShading /></mesh>
    <mesh position={[0, -0.06, 0]}><cylinderGeometry args={[1.4, 1.4, 0.15, 9]} /><meshStandardMaterial color="#a9bb88" /></mesh>
    <mesh position={[0, 1.25, 0]} castShadow><cylinderGeometry args={[0.5, 0.75, 2.6, 12]} /><meshStandardMaterial color="#f6e9cb" flatShading /></mesh>
    <mesh position={[0, 1.65, 0]} castShadow><cylinderGeometry args={[0.59, 0.63, 0.32, 12]} /><meshStandardMaterial color="#ce8b70" /></mesh>
    <mesh position={[0, 2.7, 0]} castShadow><cylinderGeometry args={[0.7, 0.7, 0.16, 12]} /><meshStandardMaterial color="#8da38c" /></mesh>
    <mesh position={[0, 3.02, 0]}><cylinderGeometry args={[0.45, 0.45, 0.58, 12]} /><meshStandardMaterial color={on ? '#ffdd85' : '#b4c5b0'} emissive={on ? '#ffd36b' : '#000000'} emissiveIntensity={on ? 0.8 : 0} /></mesh>
    {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map(a => <mesh key={a} position={[Math.cos(a) * 0.47, 3, Math.sin(a) * 0.47]}><cylinderGeometry args={[0.045, 0.045, 0.6, 6]} /><meshStandardMaterial color="#6d8c7a" /></mesh>)}
    <mesh position={[0, 3.48, 0]} castShadow><coneGeometry args={[0.8, 0.54, 12]} /><meshStandardMaterial color="#6b8f7b" flatShading /></mesh>
    <mesh position={[0, 0.42, 0.67]}><boxGeometry args={[0.32, 0.75, 0.08]} /><meshStandardMaterial color="#b08461" /></mesh>
    <mesh position={[0, 1.04, 0.7]}><circleGeometry args={[0.12, 12]} /><meshStandardMaterial color="#789b94" /></mesh>
    <Tree position={[-1, 0, -0.2]} scale={0.55} /><Lantern position={[0.85, 0, 0.5]} brightness={on ? 1 : 0} />
    {on && <mesh position={[0, 3.02, 0]}><sphereGeometry args={[0.64, 12, 8]} /><meshBasicMaterial color="#ffdd8c" transparent opacity={0.18} depthWrite={false} /></mesh>}
  </group>;
}

function Background() {
  return <group>
    <mesh position={[0, -1.13, -1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[160, 160]} /><meshStandardMaterial color={COLORS.water} roughness={1} /></mesh>
    {[[-5.1, -3.5, 1.4], [-6, -7, 1.9], [7.8, -7, 1.4]].map(([x, z, size], i) => <group key={i} position={[x, -0.4, z]}>
      <mesh scale={[1.5, 0.5, 1]}><dodecahedronGeometry args={[size, 0]} /><meshStandardMaterial color={i === 1 ? '#aec0a1' : '#9db590'} flatShading /></mesh>
      <Tree position={[0, 0.35, 0]} scale={0.7 + i * 0.1} shade="#93ad88" />
    </group>)}
    <group position={[-4.35, 0, -5.4]} scale={0.6}>
      <Box position={[0, 0.5, 0]} size={[1.2, 1, 1]} color="#eddfbb" />
      <mesh position={[0, 1.19, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[1.05, 0.65, 4]} /><meshStandardMaterial color="#c28c70" flatShading /></mesh>
      <Box position={[0.1, 0.35, 0.51]} size={[0.26, 0.65, 0.03]} color="#83a08b" radius={0.02} />
    </group>
    {[-6, -2.7, 2, 6].map((x, i) => <mesh key={x} position={[x, -1.105, 2 + i % 2 * 1.2]} rotation={[-Math.PI / 2, 0, i * 0.8]} scale={[1, 0.18, 1]}><ringGeometry args={[0.4, 0.42, 24]} /><meshBasicMaterial color="#deebda" transparent opacity={0.6} /></mesh>)}
    <mesh position={[-7.7, 5.4, -13]}><sphereGeometry args={[1.3, 24, 16]} /><meshBasicMaterial color="#f7edbe" /></mesh>
  </group>;
}

function Pip(props: WorldProps) {
  const body = useRef<Group>(null);
  const torso = useRef<Group>(null);
  const eyeL = useRef<Mesh>(null);
  const eyeR = useRef<Mesh>(null);
  const antenna = useRef<Group>(null);
  const leftFoot = useRef<Group>(null);
  const rightFoot = useRef<Group>(null);
  const shadow = useRef<Mesh>(null);
  const rescue = useRef<Mesh>(null);
  const clock = useRef(0);
  const tick = usePlayback(props);
  useFrame((_, delta) => {
    if (!body.current || !torso.current) return;
    if (!props.paused) clock.current += Math.min(delta, 0.05);
    const t = clock.current;
    const { frame, playing, result } = tick(delta);
    const active = !!props.action && playing;
    const motion = props.reducedMotion ? 0 : 1;
    const animation: PipAnimationState = active ? frame.pose
      : props.mode === 'celebrate' || (!!result?.safe && !playing) ? 'celebration'
      : result && !result.safe ? 'recovery'
      : props.mode === 'scan' ? 'scan'
      : motion && t % 5 > 4.82 ? 'blink'
      : motion && t % 8 > 6.5 ? 'head-tilt' : 'idle';
    body.current.userData.animationState = animation;
    const walking = animation === 'walk';
    const bump = animation === 'bump';
    const recovering = animation === 'recovery';
    const celebrating = animation === 'celebration';
    const scanning = animation === 'scan';
    body.current.position.set(frame.x, 0.15 + frame.y, 0.42);
    body.current.rotation.z = bump ? Math.sin(t * 28) * 0.12 * motion : celebrating ? Math.sin(t * 7) * 0.06 * motion : 0;
    body.current.rotation.y = walking || active ? -0.13 : -0.32 + Math.sin(t * 0.7) * 0.035 * motion;
    torso.current.scale.y = frame.height / 1.2;
    torso.current.position.y = celebrating ? Math.abs(Math.sin(t * 5)) * 0.08 * motion : walking ? Math.abs(Math.sin(t * 13)) * 0.025 * motion : Math.sin(t * 2) * 0.014 * motion;
    torso.current.rotation.z = scanning ? Math.sin(t * 2.5) * 0.045 * motion : animation === 'head-tilt' ? 0.075 * motion : 0;
    const blink = animation === 'blink' ? 0.1 : 1;
    if (eyeL.current) eyeL.current.scale.y = blink;
    if (eyeR.current) eyeR.current.scale.y = blink;
    if (antenna.current) antenna.current.rotation.z = frame.pose === 'duck' ? 1.45 : Math.sin(t * 3.6) * (active ? 0.1 : 0.055) * motion;
    if (leftFoot.current) leftFoot.current.rotation.z = walking ? Math.sin(t * 13) * 0.22 * motion : 0;
    if (rightFoot.current) rightFoot.current.rotation.z = walking ? -Math.sin(t * 13) * 0.22 * motion : 0;
    if (shadow.current) { shadow.current.position.x = frame.x; shadow.current.scale.setScalar(Math.max(0.45, 1 - frame.y * 0.22)); shadow.current.visible = !(props.scene.gap > 0 && Math.abs(frame.x) < props.scene.gap / 2); }
    if (rescue.current) rescue.current.visible = recovering;
  });
  return <>
    <mesh ref={shadow} position={[-2.8, 0.152, 0.42]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.39, 24]} /><meshBasicMaterial color="#4b6850" transparent opacity={0.15} depthWrite={false} /></mesh>
    <group ref={body} position={[-2.8, 0.15, 0.42]}>
      <group ref={torso}>
        <group ref={leftFoot} position={[-0.22, 0.1, 0]}><Box position={[0, 0, 0.04]} size={[0.28, 0.2, 0.4]} color="#598e7d" radius={0.08} /></group>
        <group ref={rightFoot} position={[0.22, 0.1, 0]}><Box position={[0, 0, 0.04]} size={[0.28, 0.2, 0.4]} color="#598e7d" radius={0.08} /></group>
        <Box position={[0, 0.65, 0]} size={[0.8, 0.96, 0.57]} color={COLORS.mint} radius={0.2} />
        <Box position={[0, 0.8, 0.29]} size={[0.67, 0.51, 0.12]} color={COLORS.face} radius={0.15} />
        <mesh ref={eyeL} position={[-0.15, 0.84, 0.361]}><sphereGeometry args={[0.058, 12, 8]} /><meshStandardMaterial color="#24483d" roughness={0.4} /></mesh>
        <mesh ref={eyeR} position={[0.15, 0.84, 0.361]}><sphereGeometry args={[0.058, 12, 8]} /><meshStandardMaterial color="#24483d" roughness={0.4} /></mesh>
        <mesh position={[-0.168, 0.861, 0.405]}><sphereGeometry args={[0.015, 8, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>
        <mesh position={[0.132, 0.861, 0.405]}><sphereGeometry args={[0.015, 8, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>
        <mesh position={[0, 0.7, 0.358]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.064, 0.012, 5, 12, Math.PI]} /><meshStandardMaterial color="#497b65" /></mesh>
        <mesh position={[-0.25, 0.73, 0.348]}><sphereGeometry args={[0.045, 10, 6]} /><meshStandardMaterial color="#dfb598" /></mesh>
        <mesh position={[0.25, 0.73, 0.348]}><sphereGeometry args={[0.045, 10, 6]} /><meshStandardMaterial color="#dfb598" /></mesh>
        <Box position={[0.4, 0.52, 0]} size={[0.17, 0.37, 0.18]} color="#70ab91" radius={0.075} rotation={[0, 0, -0.18]} />
        <Box position={[-0.4, 0.52, 0]} size={[0.17, 0.37, 0.18]} color="#70ab91" radius={0.075} rotation={[0, 0, 0.15]} />
        <Box position={[0, 0.35, 0.3]} size={[0.23, 0.17, 0.035]} color="#efda9c" radius={0.035} />
        <mesh position={[0, 0.35, 0.329]}><circleGeometry args={[0.028, 10]} /><meshBasicMaterial color="#c59e58" /></mesh>
        <Box position={[-0.47, 0.38, -0.02]} size={[0.25, 0.3, 0.31]} color="#b58c5e" radius={0.055} />
        <Box position={[-0.49, 0.47, 0.014]} size={[0.27, 0.1, 0.32]} color="#d0a471" radius={0.025} />
        <Box position={[-0.22, 0.59, 0.307]} size={[0.055, 0.71, 0.025]} color="#ad855b" radius={0.01} rotation={[0, 0, -0.55]} />
        <group ref={antenna} position={[0.05, 1.1, -0.02]}><mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.018, 0.022, 0.25, 6]} /><meshStandardMaterial color="#608c72" /></mesh><mesh position={[0, 0.27, 0]}><sphereGeometry args={[0.075, 12, 8]} /><meshStandardMaterial color={COLORS.gold} emissive={COLORS.gold} emissiveIntensity={0.2} /></mesh></group>
      </group>
      <mesh ref={rescue} position={[0, 0.62, 0]} visible={false}><sphereGeometry args={[0.85, 20, 14]} /><meshStandardMaterial color="#d1e8df" transparent opacity={0.32} roughness={0.15} depthWrite={false} /></mesh>
    </group>
  </>;
}

function CameraFit() {
  const { camera, size } = useThree();
  useEffect(() => {
    const c = camera as OrthographicCamera;
    // A fixed camera: resizing changes only framing, never the player's orientation.
    c.zoom = Math.min(size.width / 12.7, size.height / 7.6);
    c.position.set(6.4, 7.2, 12.5);
    c.lookAt(0, 0.25, -0.8);
    c.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

function PerformanceSample({ onPerformance }: Pick<WorldProps, 'onPerformance'>) {
  const elapsed = useRef(0), count = useRef(0);
  useFrame(({ gl }, delta) => {
    elapsed.current += delta; count.current++;
    if (elapsed.current > 3 && onPerformance) { onPerformance({ fps: count.current / elapsed.current, drawCalls: gl.info.render.calls, triangles: gl.info.render.triangles }); elapsed.current = 0; count.current = 0; }
  });
  return null;
}

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function hasWebGL() {
  try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); if (!gl) return false; gl.getExtension('WEBGL_lose_context')?.loseContext(); return true; } catch { return false; }
}

export function SimpleWorld(props: WorldProps) {
  const pip = useRef<SVGGElement>(null);
  const tick = usePlayback(props);
  const latest = useRef(tick); latest.current = tick;
  useEffect(() => {
    let id = 0, last = performance.now();
    const animate = (now: number) => { const { frame } = latest.current((now - last) / 1000); last = now; if (pip.current) pip.current.setAttribute('transform', `translate(${390 + frame.x * 72} ${258 - frame.y * 72}) scale(1 ${frame.height / 1.2})`); id = requestAnimationFrame(animate); };
    id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, []);
  const gap = props.scene.gap * 72;
  return <div className="simple-world"><svg viewBox="0 0 800 410" role="img" aria-label={`${props.scene.title}. Pip approaches ${props.scene.barrier > 0 ? `a ${props.scene.barrier} metre barrier` : props.scene.gap > 0 ? `a ${props.scene.gap} metre gap` : props.scene.clearance < 3 ? `an arch with ${props.scene.clearance} metre clearance` : 'an open path'}. Use the action buttons to teach Pip.`}>
    <rect width="800" height="410" fill="#d6e4cf" /><circle cx="140" cy="85" r="40" fill="#f6e9b8" /><path d="M0 180Q140 100 260 180T540 170T800 180V410H0" fill="#b6caaa" /><path d="M0 290 Q200 270 400 300T800 290V410H0" fill="#b1d4c2" />
    <g transform="translate(645 65)"><path d="M-24 175L-16 35H16L24 175Z" fill="#f1e7ca" /><path d="M-22 65H22V84H-22" fill="#d9987d" /><rect x="-23" y="15" width="46" height="26" rx="4" fill={props.lit >= 7 ? '#ffe09b' : '#a4bba8'} /><path d="M-33 15L0-8L33 15Z" fill="#749483" /></g>
    <rect x="85" y="270" width={305 - gap / 2} height="45" rx="14" fill="#cbb894" /><rect x={390 + gap / 2} y="270" width={305 - gap / 2} height="45" rx="14" fill="#cbb894" />
    <path d={`M90 269H${390-gap/2}M${390+gap/2} 269H690`} stroke="#91ac75" strokeWidth="14" /><path d={`M90 267H${390-gap/2}M${390+gap/2} 267H690`} stroke="#ede3c6" strokeWidth="5" />
    {props.scene.barrier > 0 && <rect x="365" y={265-props.scene.barrier*72} width="50" height={props.scene.barrier*72} rx="5" fill="#cc8c72" />}
    {props.scene.clearance < 3 && <g><rect x="350" y={265-props.scene.clearance*72-20} width="80" height="20" rx="5" fill="#789a7a" /><rect x="420" y={265-props.scene.clearance*72} width="12" height={props.scene.clearance*72} rx="4" fill="#9bb18f" /></g>}
    <g ref={pip} transform="translate(188 258)"><rect x="-22" y="-10" width="17" height="12" rx="5" fill="#568774" /><rect x="6" y="-10" width="17" height="12" rx="5" fill="#568774" /><rect x="-27" y="-76" width="54" height="66" rx="16" fill="#82bca0" /><rect x="-23" y="-64" width="46" height="33" rx="11" fill="#fff3d5" /><circle cx="-10" cy="-49" r="4" fill="#2c5142" /><circle cx="10" cy="-49" r="4" fill="#2c5142" /><path d="M-5-38Q0-33 5-38" fill="none" stroke="#548269" strokeWidth="2" /><path d="M0-76V-90" stroke="#659176" strokeWidth="3" /><circle cx="0" cy="-93" r="5" fill="#eaca74" /><rect x="-35" y="-33" width="17" height="19" rx="4" fill="#bb9466" /></g>
    <g transform="translate(620 254)"><rect x="-2" y="-35" width="4" height="35" fill="#8e795c" /><rect x="-10" y="-47" width="20" height="21" rx="4" fill={props.scene.beacon > 0.5 ? '#f5d588' : '#b6bba0'} /></g>
  </svg><span className="simple-world-label">Simpler view · same network and physics</span></div>;
}

export default function World(props: WorldProps) {
  const [available] = useState(hasWebGL);
  const fallback = <SimpleWorld {...props} />;
  if (props.simpleView || !available) return fallback;
  return <div className="world-root" role="img" aria-label={`${props.scene.title}. A garden path across the Lantern Isles. ${props.scene.barrier > 0 ? `Barrier height ${props.scene.barrier} metres. ` : ''}${props.scene.gap > 0 ? `Gap width ${props.scene.gap} metres. ` : ''}${props.scene.clearance < 3 ? `Arch clearance ${props.scene.clearance} metres.` : ''}`}>
    <SceneBoundary fallback={fallback}>
      <Canvas orthographic shadows dpr={[1, 1.5]} camera={{ near: 0.1, far: 100, position: [6.4, 7.2, 12.5], zoom: 60 }} gl={{ antialias: true, alpha: false, powerPreference: 'default' }}>
        <color attach="background" args={['#d0e1cf']} /><fog attach="fog" args={['#d0e1cf', 22, 62]} />
        <ambientLight intensity={1.5} color="#fff1d5" /><hemisphereLight args={['#fff8df', '#92ac92', 1.4]} />
        <directionalLight position={[-4, 10, 6]} intensity={2.3} color="#fff0cf" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-normalBias={0.04} shadow-bias={-0.0001} />
        <CameraFit /><Background /><Lighthouse lit={props.lit} /><Course scene={props.scene} /><Pip {...props} /><PerformanceSample onPerformance={props.onPerformance} />
      </Canvas>
    </SceneBoundary>
  </div>;
}
