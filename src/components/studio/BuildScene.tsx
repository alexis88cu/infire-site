// @ts-nocheck
'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { buildProgress } from './buildProgress';

const FLOORS = 15;
const FLOOR_H = 0.78;
const COL_X = [-2.05, -0.7, 0.7, 2.05];
const COL_Z = [-1.35, 0, 1.35];

function smooth(p: number, a: number, b: number) {
  return THREE.MathUtils.smoothstep(p, a, b);
}

function Rig({ reduced, lite }: { reduced: boolean; lite: boolean }) {
  const { camera } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  const goal = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    const p = buildProgress.current;
    const t = reduced ? 0 : clock.elapsedTime;
    const bob = reduced ? 0 : Math.sin(t * 0.32) * 0.18;
    const yaw = reduced ? 0 : Math.sin(t * 0.18) * 0.35;
    goal.set(
      THREE.MathUtils.lerp(lite ? 8 : 9.2, lite ? 13 : 15, p) + yaw,
      THREE.MathUtils.lerp(lite ? 4 : 4.6, lite ? 8 : 10, p) + bob,
      THREE.MathUtils.lerp(lite ? 10 : 11, lite ? 14 : 15.5, p),
    );
    camera.position.lerp(goal, reduced ? 1 : 0.08);
    look.set(0.6, THREE.MathUtils.lerp(2.4, 5.6, p), 0);
    camera.lookAt(look);
  });

  return null;
}

function Floor({ index, reduced }: { index: number; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const slab = useRef<THREE.Mesh>(null);
  const glass = useRef<THREE.Mesh>(null);
  const rebar = useRef<THREE.Group>(null);
  const concreteCols = useRef<THREE.Group>(null);

  useFrame(() => {
    const p = reduced ? 1 : buildProgress.current;
    const appear = index < 5 ? 1 : smooth(p, (index - 4) / FLOORS * 0.78, (index - 2) / FLOORS * 0.78 + 0.08);
    const pour = smooth(p, 0.04 + index * 0.045, 0.16 + index * 0.048);
    const g = group.current;
    if (!g) return;
    g.visible = appear > 0.04;
    const grow = Math.max(0.02, appear);
    g.scale.y = grow;
    if (slab.current) {
      slab.current.scale.y = Math.max(0.04, pour);
      const mat = slab.current.material as THREE.MeshStandardMaterial;
      mat.opacity = pour;
    }
    if (glass.current) {
      const mat = glass.current.material as THREE.MeshStandardMaterial;
      mat.opacity = pour > 0.72 && index < 11 ? 0.22 * pour : 0;
    }
    if (rebar.current) rebar.current.visible = pour < 0.92;
    if (concreteCols.current) {
      concreteCols.current.visible = pour > 0.05;
      concreteCols.current.children.forEach(child => {
        const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat) mat.opacity = pour;
      });
    }
  });

  const y = index * FLOOR_H;

  return (
    <group ref={group} position={[0, y, 0]}>
      <group ref={rebar}>
        {COL_X.map(x =>
          COL_Z.map(z => (
            <mesh key={`r-${x}-${z}`} position={[x, FLOOR_H * 0.46, z]} castShadow>
              <boxGeometry args={[0.07, FLOOR_H * 0.92, 0.07]} />
              <meshStandardMaterial color="#e15a28" roughness={0.45} metalness={0.35} />
            </mesh>
          )),
        )}
      </group>
      <group ref={concreteCols}>
        {COL_X.map(x =>
          COL_Z.map(z => (
            <mesh key={`c-${x}-${z}`} position={[x, FLOOR_H * 0.42, z]} castShadow>
              <boxGeometry args={[0.22, FLOOR_H * 0.84, 0.22]} />
              <meshStandardMaterial color="#c8c2b8" roughness={0.82} transparent opacity={0} />
            </mesh>
          )),
        )}
      </group>
      <mesh ref={slab} position={[0, FLOOR_H * 0.86, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.7, 0.14, 3.35]} />
        <meshStandardMaterial color="#ddd6cc" roughness={0.78} transparent opacity={0} />
      </mesh>
      <mesh ref={glass} position={[0, FLOOR_H * 0.42, 0]}>
        <boxGeometry args={[4.55, FLOOR_H * 0.7, 3.2]} />
        <meshStandardMaterial color="#9fd0de" transparent opacity={0} roughness={0.05} metalness={0.1} depthWrite={false} />
      </mesh>
      {index % 2 === 0 && (
        <mesh position={[1.6, FLOOR_H * 0.95, 0.8]}>
          <sphereGeometry args={[0.08, 10, 10]} />
          <meshStandardMaterial color="#ffd7a8" emissive="#ff8a3a" emissiveIntensity={2.2} />
        </mesh>
      )}
    </group>
  );
}

function Crane({ reduced }: { reduced: boolean }) {
  const jib = useRef<THREE.Group>(null);
  const trolley = useRef<THREE.Group>(null);
  const hook = useRef<THREE.Group>(null);
  const mast = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const p = reduced ? 0.85 : buildProgress.current;
    const t = reduced ? 0 : clock.elapsedTime;
    const mastH = 6.4 + p * 6.2;
    if (mast.current) mast.current.scale.y = mastH / 10.2;
    if (jib.current) {
      jib.current.position.y = mastH;
      jib.current.rotation.y = Math.PI + Math.sin(t * 0.45) * (reduced ? 0 : 0.55) + p * 0.7;
    }
    if (trolley.current) {
      const slide = reduced ? 1.6 : 1.1 + (Math.sin(t * 0.55) * 0.5 + 0.5) * 2.6;
      trolley.current.position.x = slide;
    }
    if (hook.current) {
      hook.current.position.y = reduced ? -1.6 : -0.8 - Math.abs(Math.sin(t * 0.9)) * 1.8;
    }
  });

  return (
    <group position={[3.15, 0, -1.7]}>
      <group ref={mast}>
        {[-0.18, 0.18].map(x =>
          [-0.18, 0.18].map(z => (
            <mesh key={`${x}${z}`} position={[x, 5.1, z]}>
              <boxGeometry args={[0.08, 10.2, 0.08]} />
              <meshStandardMaterial color="#e0b044" metalness={0.45} roughness={0.4} />
            </mesh>
          )),
        )}
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[0, 1.2 + i * 1.15, 0]} rotation={[0, i % 2 ? 0.4 : -0.4, 0]}>
            <boxGeometry args={[0.46, 0.04, 0.04]} />
            <meshStandardMaterial color="#c9922a" />
          </mesh>
        ))}
      </group>
      <group ref={jib} position={[0, 8, 0]}>
        <mesh position={[1.6, 0.12, 0]}>
          <boxGeometry args={[6.4, 0.16, 0.16]} />
          <meshStandardMaterial color="#e6b84e" metalness={0.4} roughness={0.45} />
        </mesh>
        <mesh position={[1.5, -0.18, 0]}>
          <boxGeometry args={[5.2, 0.05, 0.05]} />
          <meshStandardMaterial color="#c9922a" />
        </mesh>
        <mesh position={[-1.35, 0.05, 0]}>
          <boxGeometry args={[1.1, 0.28, 0.45]} />
          <meshStandardMaterial color="#8a8f98" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0.15, 0.55, 0]}>
          <boxGeometry args={[0.45, 0.35, 0.45]} />
          <meshStandardMaterial color="#f2f2f2" />
        </mesh>
        <mesh position={[0.35, 0.85, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial color="#ff5a1f" emissive="#ff5a1f" emissiveIntensity={3} />
        </mesh>
        <group ref={trolley} position={[1.8, -0.05, 0]}>
          <mesh>
            <boxGeometry args={[0.28, 0.16, 0.28]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <group ref={hook} position={[0, -1.2, 0]}>
            <mesh>
              <cylinderGeometry args={[0.015, 0.015, 1.2, 6]} />
              <meshStandardMaterial color="#ddd" />
            </mesh>
            <mesh position={[0, -0.7, 0]}>
              <torusGeometry args={[0.12, 0.028, 8, 14]} />
              <meshStandardMaterial color="#f3793d" metalness={0.5} roughness={0.3} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

function SiteDressing() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[16, 40]} />
        <meshStandardMaterial color="#12141a" roughness={1} />
      </mesh>
      <gridHelper args={[40, 40, '#2c313c', '#1a1e27']} position={[0, 0, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[2.2, 3.6, 4]} />
        <meshBasicMaterial color="#000" transparent opacity={0.35} />
      </mesh>
      {[[-6, 4], [6.5, 5], [-5.5, -5], [7, -4.5], [2, 7]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 1.8, 8]} />
            <meshStandardMaterial color="#2a2e36" />
          </mesh>
          <mesh position={[0, 1.85, 0]}>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#ffe1b0" emissive="#ffb15a" emissiveIntensity={1.6} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[5.4, 0.22, 4.1]} />
        <meshStandardMaterial color="#3a241c" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Tower({ reduced }: { reduced: boolean }) {
  return (
    <group>
      {Array.from({ length: FLOORS }, (_, i) => (
        <Floor key={i} index={i} reduced={reduced} />
      ))}
    </group>
  );
}

export default function BuildScene({ reduced, lite }: { reduced: boolean; lite: boolean }) {
  return (
    <Canvas
      className="build-canvas"
      shadows={!lite && !reduced}
      dpr={lite ? [1, 1] : [1, 1.5]}
      frameloop={reduced ? 'demand' : 'always'}
      camera={{ position: [4, 3, 7], fov: lite ? 42 : 38, near: 0.1, far: 80 }}
      gl={{ antialias: !lite, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.setClearColor('#0b0c10');
      }}
    >
      <color attach="background" args={['#0b0c10']} />
      <fog attach="fog" args={['#0b0c10', 12, lite ? 28 : 34]} />
      <ambientLight intensity={0.42} />
      <directionalLight
        position={[8, 14, 6]}
        intensity={1.45}
        color="#fff3e6"
        castShadow={!lite}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-7, 6, -4]} intensity={0.45} color="#ff7a3c" />
      <pointLight position={[0, 7, 2]} intensity={18} distance={22} color="#ffb27a" />
      <SiteDressing />
      <Tower reduced={reduced} />
      <Crane reduced={reduced} />
      <Rig reduced={reduced} lite={lite} />
    </Canvas>
  );
}
