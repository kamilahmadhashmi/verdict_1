"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  forceZ,
  type ForceNode3D,
} from "d3-force-3d";
import {
  STATE_LABELS,
  type NodeIntegrityState,
  type TopologyEdgeData,
  type TopologyNodeData,
} from "@/lib/topology";

export type VerificationStage = 1 | 2 | 3 | 4 | 5;

export interface TopologyScene3DProps {
  nodes: TopologyNodeData[];
  edges: TopologyEdgeData[];
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  isAuditing: boolean;
  stage: VerificationStage;
  ambientPaused: boolean;
  autoOrbit: boolean;
  clusterExpanded: boolean;
  highlightConnected: boolean;
  reducedMotion: boolean;
  zoomSignal: number;
  resetSignal: number;
  onSelectNode: (id: string | null) => void;
  onHoverNode: (id: string | null) => void;
}

interface SimNode extends ForceNode3D {
  id: string;
  anchor: [number, number, number];
}

const STATE_HEX: Record<NodeIntegrityState, string> = {
  verified_defect: "#f87171",
  concern: "#fbbf24",
  clean: "#34d399",
  idle: "#a6a198",
};

const CORE_HEX = "#16181d";
const COPPER_HEX = "#d97736";

function getEffectiveState(
  state: NodeIntegrityState,
  stage: VerificationStage,
  isAuditing: boolean
): NodeIntegrityState {
  if (isAuditing || stage <= 3) {
    return "idle";
  }
  return state;
}

interface NodeMeshProps {
  node: TopologyNodeData;
  targetPos: THREE.Vector3;
  selected: boolean;
  hovered: boolean;
  dimmed: boolean;
  isAuditing: boolean;
  stage: VerificationStage;
  ambientPaused: boolean;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onDragStart: (id: string) => void;
  onDragEnd: (id: string) => void;
}

function NodeMesh({
  node,
  targetPos,
  selected,
  hovered,
  dimmed,
  isAuditing,
  stage,
  ambientPaused,
  reducedMotion,
  onSelect,
  onHover,
  onDragStart,
  onDragEnd,
}: NodeMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const ringMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const targetColor = useMemo(() => new THREE.Color(), []);

  const effectiveState = getEffectiveState(node.state, stage, isAuditing);
  const stateColor = isAuditing || stage === 3 ? COPPER_HEX : STATE_HEX[effectiveState];

  useFrame((clockState, delta) => {
    const group = groupRef.current;
    if (!group) return;

    if (stage === 1 && !reducedMotion) {
      group.position.lerp(targetPos, Math.min(1, delta * 4.5));
    } else {
      group.position.lerp(targetPos, Math.min(1, delta * 8));
    }

    const baseScale = stage === 1 && !reducedMotion ? 0.85 : 1;
    const targetScale = selected ? 1.24 : hovered ? 1.14 : dimmed ? 0.82 : baseScale;
    const nextScale = THREE.MathUtils.lerp(group.scale.x, targetScale, Math.min(1, delta * 9));
    group.scale.setScalar(nextScale);

    if (coreRef.current && !ambientPaused && !reducedMotion) {
      const t = clockState.clock.getElapsedTime();
      coreRef.current.rotation.y += delta * (selected ? 0.55 : 0.22);
      coreRef.current.rotation.x = Math.sin(t * 0.6 + node.anchor[0]) * 0.14;
      group.position.y += Math.sin(t * 1.1 + node.anchor[2]) * 0.0008;
    }

    if (ringMatRef.current) {
      targetColor.set(stateColor);
      ringMatRef.current.color.lerp(targetColor, Math.min(1, delta * 6));
      ringMatRef.current.emissive.lerp(targetColor, Math.min(1, delta * 6));
      ringMatRef.current.opacity = THREE.MathUtils.lerp(
        ringMatRef.current.opacity,
        dimmed ? 0.25 : 0.95,
        Math.min(1, delta * 8)
      );
    }

    if (pulseRef.current) {
      const showPulse =
        (effectiveState === "verified_defect" || isAuditing || stage === 3 || selected) &&
        !reducedMotion;
      pulseRef.current.visible = showPulse;
      if (showPulse) {
        const t = clockState.clock.getElapsedTime();
        const s = 1.15 + ((Math.sin(t * 2.8) + 1) * 0.5) * 0.28;
        pulseRef.current.scale.setScalar(s);
      }
    }
  });

  const renderCoreGeometry = () => {
    if (node.cluster === "spec") {
      return <octahedronGeometry args={[0.36, 0]} />;
    }
    if (node.cluster === "execution") {
      return <dodecahedronGeometry args={[0.36, 0]} />;
    }
    return <icosahedronGeometry args={[0.36, 0]} />;
  };

  return (
    <group
      ref={groupRef}
      position={[0, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHover(node.id);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "auto";
        onHover(null);
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        onDragStart(node.id);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        onDragEnd(node.id);
      }}
    >
      <mesh ref={coreRef} castShadow>
        {renderCoreGeometry()}
        <meshPhysicalMaterial
          color={CORE_HEX}
          metalness={0.78}
          roughness={0.24}
          clearcoat={0.9}
          clearcoatRoughness={0.14}
          transparent
          opacity={dimmed ? 0.35 : 0.96}
        />
      </mesh>

      <mesh rotation={[Math.PI / 2.3, 0.25, 0]}>
        <torusGeometry args={[0.5, 0.018, 12, 48]} />
        <meshStandardMaterial
          ref={ringMatRef}
          color={stateColor}
          emissive={stateColor}
          emissiveIntensity={selected || hovered ? 0.85 : 0.45}
          metalness={0.65}
          roughness={0.25}
          transparent
          opacity={0.95}
        />
      </mesh>

      <mesh ref={pulseRef} rotation={[Math.PI / 2.3, 0.25, 0]} visible={false}>
        <torusGeometry args={[0.58, 0.01, 8, 48]} />
        <meshBasicMaterial color={stateColor} transparent opacity={0.38} />
      </mesh>

      <Html
        position={[0, -0.68, 0]}
        center
        distanceFactor={8.5}
        zIndexRange={[10, 0]}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(node.id);
          }}
          className={`pointer-events-auto select-none whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium transition-opacity ${
            selected
              ? "border-accent bg-surface text-ink shadow-md"
              : dimmed
              ? "border-hairline bg-canvas/60 text-ink-tertiary opacity-40"
              : "border-hairline-strong bg-surface/90 text-ink"
          }`}
        >
          <span className="font-mono text-ink-secondary mr-1.5">{node.shortCode}</span>
          <span>{node.label}</span>
          {hovered || selected ? (
            <span className="ml-1.5 font-mono text-ink-secondary">
              {STATE_LABELS[effectiveState]}
            </span>
          ) : null}
        </button>
      </Html>
    </group>
  );
}

interface EdgeTubeProps {
  edge: TopologyEdgeData;
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  highlighted: boolean;
  dimmed: boolean;
  isAuditing: boolean;
  stage: VerificationStage;
  ambientPaused: boolean;
  reducedMotion: boolean;
  index: number;
}

function EdgeTube({
  edge,
  fromPos,
  toPos,
  highlighted,
  dimmed,
  isAuditing,
  stage,
  ambientPaused,
  reducedMotion,
  index,
}: EdgeTubeProps) {
  const pulseRef = useRef<THREE.Mesh>(null);
  const lineMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const curve = useMemo(() => {
    const mid = fromPos.clone().add(toPos).multiplyScalar(0.5);
    mid.y += 0.35 + (index % 2 === 0 ? 0.12 : -0.12);
    return new THREE.QuadraticBezierCurve3(fromPos.clone(), mid, toPos.clone());
  }, [fromPos, toPos, index]);

  const geometry = useMemo(() => {
    return new THREE.TubeGeometry(curve, 24, highlighted ? 0.022 : 0.013, 6, false);
  }, [curve, highlighted]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const edgeColor =
    isAuditing || stage === 3
      ? COPPER_HEX
      : stage < 2
      ? "#3f424a"
      : STATE_HEX[edge.state];

  useFrame((clockState, delta) => {
    if (lineMatRef.current) {
      const targetOpacity =
        stage < 2 ? 0.08 : dimmed ? 0.12 : highlighted ? 0.85 : 0.42;
      lineMatRef.current.opacity = THREE.MathUtils.lerp(
        lineMatRef.current.opacity,
        targetOpacity,
        Math.min(1, delta * 7)
      );
    }

    if (pulseRef.current) {
      const showPulse = !ambientPaused && !reducedMotion && stage >= 2 && !dimmed;
      pulseRef.current.visible = showPulse;
      if (showPulse) {
        const speed = isAuditing || stage === 3 ? 0.55 : highlighted ? 0.34 : 0.18;
        const t = (clockState.clock.getElapsedTime() * speed + index * 0.17) % 1;
        const pt = curve.getPointAt(t);
        pulseRef.current.position.copy(pt);
      }
    }
  });

  return (
    <group>
      <mesh geometry={geometry}>
        <meshBasicMaterial
          ref={lineMatRef}
          color={edgeColor}
          transparent
          opacity={0.42}
        />
      </mesh>
      <mesh ref={pulseRef}>
        <sphereGeometry args={[highlighted ? 0.048 : 0.034, 10, 10]} />
        <meshBasicMaterial color={edgeColor} transparent opacity={0.95} />
      </mesh>
    </group>
  );
}

interface CameraRigProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  selectedPos: THREE.Vector3 | null;
  zoomSignal: number;
  resetSignal: number;
  autoOrbit: boolean;
  ambientPaused: boolean;
  reducedMotion: boolean;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0, 0.9, 8.8);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

function CameraRig({
  controlsRef,
  selectedPos,
  zoomSignal,
  resetSignal,
  autoOrbit,
  ambientPaused,
  reducedMotion,
}: CameraRigProps) {
  const prevZoomRef = useRef(zoomSignal);
  const prevResetRef = useRef(resetSignal);
  const isTransitioningRef = useRef(false);
  const desiredTargetRef = useRef(DEFAULT_TARGET.clone());
  const desiredCamRef = useRef(DEFAULT_CAM_POS.clone());

  useEffect(() => {
    if (selectedPos) {
      desiredTargetRef.current.copy(selectedPos);
      desiredCamRef.current.set(
        selectedPos.x * 0.85 + 0.6,
        selectedPos.y + 0.75,
        selectedPos.z + 3.8
      );
      isTransitioningRef.current = true;
    } else {
      desiredTargetRef.current.copy(DEFAULT_TARGET);
      desiredCamRef.current.copy(DEFAULT_CAM_POS);
      isTransitioningRef.current = true;
    }
  }, [selectedPos]);

  useEffect(() => {
    if (resetSignal !== prevResetRef.current) {
      prevResetRef.current = resetSignal;
      desiredTargetRef.current.copy(DEFAULT_TARGET);
      desiredCamRef.current.copy(DEFAULT_CAM_POS);
      isTransitioningRef.current = true;
    }
  }, [resetSignal]);

  useEffect(() => {
    if (zoomSignal !== prevZoomRef.current && controlsRef.current) {
      const deltaZ = zoomSignal > prevZoomRef.current ? -1.1 : 1.1;
      prevZoomRef.current = zoomSignal;
      const cam = controlsRef.current.object;
      const dir = new THREE.Vector3()
        .subVectors(cam.position, controlsRef.current.target)
        .normalize();
      const next = cam.position.clone().addScaledVector(dir, deltaZ);
      const dist = next.distanceTo(controlsRef.current.target);
      if (dist >= 2.6 && dist <= 13) {
        desiredCamRef.current.copy(next);
        isTransitioningRef.current = true;
      }
    }
  }, [zoomSignal, controlsRef]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (isTransitioningRef.current) {
      const speed = reducedMotion ? 1 : Math.min(1, delta * 4.5);
      controls.target.lerp(desiredTargetRef.current, speed);
      controls.object.position.lerp(desiredCamRef.current, speed);
      controls.update();
      if (
        controls.target.distanceTo(desiredTargetRef.current) < 0.02 &&
        controls.object.position.distanceTo(desiredCamRef.current) < 0.03
      ) {
        isTransitioningRef.current = false;
      }
    } else if (autoOrbit && !ambientPaused && !reducedMotion && !selectedPos) {
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.55;
      controls.update();
    } else {
      controls.autoRotate = false;
    }
  });

  return null;
}

export function TopologyScene3D({
  nodes,
  edges,
  selectedNodeId,
  hoveredNodeId,
  isAuditing,
  stage,
  ambientPaused,
  autoOrbit,
  clusterExpanded,
  highlightConnected,
  reducedMotion,
  zoomSignal,
  resetSignal,
  onSelectNode,
  onHoverNode,
}: TopologyScene3DProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const positions = useMemo(() => {
    const spread = clusterExpanded ? 1.35 : 0.92;
    const simNodes: SimNode[] = nodes.map((n) => ({
      id: n.id,
      anchor: n.anchor,
      x: n.anchor[0] * spread,
      y: n.anchor[1] * spread,
      z: n.anchor[2] * spread,
    }));

    const simLinks = edges.map((e) => ({
      source: e.from,
      target: e.to,
    }));

    const sim = forceSimulation<SimNode>(simNodes, 3)
      .force(
        "link",
        forceLink<SimNode>(simLinks)
          .id((d) => d.id)
          .distance(1.45 * spread)
          .strength(0.55)
      )
      .force("charge", forceManyBody<SimNode>().strength(-1.05))
      .force("collide", forceCollide<SimNode>(0.68))
      .force("x", forceX<SimNode>((d) => d.anchor[0] * spread).strength(0.45))
      .force("y", forceY<SimNode>((d) => d.anchor[1] * spread).strength(0.45))
      .force("z", forceZ<SimNode>((d) => d.anchor[2] * spread).strength(0.45))
      .alphaDecay(0.06)
      .stop();

    sim.tick(90);

    const nextMap: Record<string, THREE.Vector3> = {};
    for (const sn of simNodes) {
      nextMap[sn.id] = new THREE.Vector3(sn.x ?? 0, sn.y ?? 0, sn.z ?? 0);
    }
    return nextMap;
  }, [nodes, edges, clusterExpanded]);

  const activeFocusId = selectedNodeId || hoveredNodeId;
  const connectedIds = useMemo(() => {
    if (!activeFocusId || !highlightConnected) return null;
    const set = new Set<string>([activeFocusId]);
    for (const e of edges) {
      if (e.from === activeFocusId) set.add(e.to);
      if (e.to === activeFocusId) set.add(e.from);
    }
    return set;
  }, [activeFocusId, highlightConnected, edges]);

  const selectedPos = selectedNodeId ? positions[selectedNodeId] ?? null : null;

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.9, 8.8], fov: 42, near: 0.1, far: 50 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onPointerMissed={() => onSelectNode(null)}
    >
      <color attach="background" args={["#0a0b0d"]} />
      <fog attach="fog" args={["#0a0b0d", 9, 20]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[5, 6, 5]} intensity={1.7} color="#f2efe9" />
      <directionalLight position={[-5, -4, -3]} intensity={0.9} color="#d97736" />
      <pointLight position={[0, 0, 2]} intensity={0.75} color="#ffffff" />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        minDistance={2.8}
        maxDistance={12.5}
        enabled={!draggingId}
      />

      <CameraRig
        controlsRef={controlsRef}
        selectedPos={selectedPos}
        zoomSignal={zoomSignal}
        resetSignal={resetSignal}
        autoOrbit={autoOrbit}
        ambientPaused={ambientPaused}
        reducedMotion={reducedMotion}
      />

      {edges.map((edge, idx) => {
        const fromPos = positions[edge.from] ?? DEFAULT_TARGET;
        const toPos = positions[edge.to] ?? DEFAULT_TARGET;
        const isConn =
          !activeFocusId ||
          !highlightConnected ||
          edge.from === activeFocusId ||
          edge.to === activeFocusId;
        return (
          <EdgeTube
            key={edge.id}
            edge={edge}
            fromPos={fromPos}
            toPos={toPos}
            highlighted={Boolean(activeFocusId && isConn)}
            dimmed={Boolean(activeFocusId && !isConn)}
            isAuditing={isAuditing}
            stage={stage}
            ambientPaused={ambientPaused}
            reducedMotion={reducedMotion}
            index={idx}
          />
        );
      })}

      {nodes.map((node) => {
        const isConnected = connectedIds ? connectedIds.has(node.id) : true;
        const targetPos = positions[node.id] ?? DEFAULT_TARGET;
        return (
          <NodeMesh
            key={node.id}
            node={node}
            targetPos={targetPos}
            selected={selectedNodeId === node.id}
            hovered={hoveredNodeId === node.id}
            dimmed={Boolean(activeFocusId && !isConnected)}
            isAuditing={isAuditing}
            stage={stage}
            ambientPaused={ambientPaused}
            reducedMotion={reducedMotion}
            onSelect={(id) => onSelectNode(selectedNodeId === id ? null : id)}
            onHover={onHoverNode}
            onDragStart={(id) => setDraggingId(id)}
            onDragEnd={() => setDraggingId(null)}
          />
        );
      })}
    </Canvas>
  );
}
