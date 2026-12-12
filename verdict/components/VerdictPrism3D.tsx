"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import { prefersReducedMotion } from "@/lib/motion";

function EvidencePrismMesh({ launching }: { launching: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const { pointer } = useThree();
  const reduced = prefersReducedMotion();

  const facetAngles = useMemo(
    () => Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3),
    []
  );

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    if (!reduced) {
      const targetRotY = pointer.x * 0.42 + t * 0.18;
      const targetRotX = -pointer.y * 0.25 + Math.sin(t * 0.4) * 0.08;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        Math.min(1, delta * 3.5)
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        Math.min(1, delta * 3.5)
      );
    }

    if (ringARef.current && !reduced) {
      ringARef.current.rotation.z += delta * 0.22;
    }
    if (ringBRef.current && !reduced) {
      ringBRef.current.rotation.x -= delta * 0.16;
    }

    const targetZ = launching ? 2.8 : 0;
    groupRef.current.position.z = THREE.MathUtils.lerp(
      groupRef.current.position.z,
      targetZ,
      Math.min(1, delta * (launching ? 5.5 : 2.5))
    );
  });

  return (
    <Float speed={reduced ? 0 : 1.4} rotationIntensity={reduced ? 0 : 0.18} floatIntensity={reduced ? 0 : 0.35}>
      <group ref={groupRef}>
        {/* Smoked-glass octahedral integrity core */}
        <mesh>
          <octahedronGeometry args={[1.15, 0]} />
          <meshPhysicalMaterial
            color="#1b1d22"
            metalness={0.25}
            roughness={0.18}
            transmission={0.55}
            thickness={1.2}
            clearcoat={1}
            clearcoatRoughness={0.12}
          />
        </mesh>

        {/* Precision copper wireframe cage */}
        <mesh scale={1.18}>
          <octahedronGeometry args={[1.15, 0]} />
          <meshStandardMaterial
            color="#d97736"
            wireframe
            emissive="#d97736"
            emissiveIntensity={0.35}
          />
        </mesh>

        {/* Six brushed-titanium artifact facets orbiting the core */}
        {facetAngles.map((angle, idx) => (
          <mesh
            key={idx}
            position={[Math.cos(angle) * 1.95, Math.sin(angle * 2) * 0.28, Math.sin(angle) * 1.95]}
            rotation={[0.25, -angle, 0.15]}
          >
            <boxGeometry args={[0.42, 0.68, 0.06]} />
            <meshStandardMaterial
              color={idx === 0 ? "#d97736" : "#a6a198"}
              metalness={0.85}
              roughness={0.26}
            />
          </mesh>
        ))}

        {/* Machined titanium calibration rings */}
        <mesh ref={ringARef} rotation={[Math.PI / 3, 0.2, 0]}>
          <torusGeometry args={[2.35, 0.018, 16, 96]} />
          <meshStandardMaterial color="#f2efe9" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh ref={ringBRef} rotation={[-Math.PI / 4, 0.5, 0]}>
          <torusGeometry args={[2.6, 0.012, 16, 96]} />
          <meshStandardMaterial color="#6e6a63" metalness={0.85} roughness={0.35} />
        </mesh>
      </group>
    </Float>
  );
}

export function VerdictPrism3D({ launching }: { launching: boolean }) {
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!ctx) {
        Promise.resolve().then(() => setWebglReady(false));
      }
    } catch {
      Promise.resolve().then(() => setWebglReady(false));
    }
  }, []);

  if (!webglReady) {
    return (
      <div className="w-full h-full flex items-center justify-center" aria-hidden="true">
        <svg viewBox="0 0 240 240" className="w-64 h-64 opacity-80" aria-hidden="true">
          <polygon points="120,22 204,120 120,218 36,120" fill="none" stroke="#d97736" strokeWidth="1.5" />
          <circle cx="120" cy="120" r="88" fill="none" stroke="#a6a198" strokeWidth="0.75" strokeDasharray="4 4" />
        </svg>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[360px] sm:min-h-[480px]" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 6.8], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        style={{ background: "transparent" }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 6, 4]} intensity={2.2} color="#f2efe9" />
        <directionalLight position={[-5, -4, -3]} intensity={1.4} color="#d97736" />
        <pointLight position={[0, 3, 3]} intensity={1.1} color="#ffffff" />
        <EvidencePrismMesh launching={launching} />
      </Canvas>
    </div>
  );
}
