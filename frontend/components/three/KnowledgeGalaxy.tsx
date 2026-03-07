'use client';

import { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text, Html, Stars } from '@react-three/drei';
import * as THREE from 'three';

interface Topic {
  id: string;
  name: string;
  importance: number;
  position?: [number, number, number];
  connections?: string[];
  color?: string;
}

interface KnowledgeGalaxyProps {
  topics: Topic[];
  onTopicClick?: (topic: Topic) => void;
  selectedTopicId?: string | null;
}

// Node component for each topic
const TopicNode = ({
  topic,
  position,
  isSelected,
  onClick,
}: {
  topic: Topic;
  position: [number, number, number];
  isSelected: boolean;
  onClick: () => void;
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const size = 0.3 + topic.importance * 0.15;
  const color = topic.color || (isSelected ? '#8B5CF6' : hovered ? '#06B6D4' : '#3B82F6');

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.005;
      const scale = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.05;
      if (hovered || isSelected) {
        meshRef.current.scale.setScalar(scale * 1.2);
      } else {
        meshRef.current.scale.setScalar(scale);
      }
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[size, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 0.5 : hovered ? 0.3 : 0.1}
          roughness={0.3}
          metalness={0.5}
        />
      </mesh>
      
      {/* Glow effect */}
      <mesh scale={[1.3, 1.3, 1.3]}>
        <sphereGeometry args={[size, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.1} />
      </mesh>

      {/* Label */}
      {(hovered || isSelected) && (
        <Html distanceFactor={10} center style={{ pointerEvents: 'none' }}>
          <div className="px-3 py-1.5 bg-dark-800/90 backdrop-blur rounded-lg border border-dark-700 whitespace-nowrap transform -translate-y-10">
            <p className="text-white text-sm font-medium">{topic.name}</p>
            <p className="text-xs text-dark-400">Importance: {topic.importance}/10</p>
          </div>
        </Html>
      )}
    </group>
  );
};

// Connection lines between related topics
const ConnectionLine = ({
  start,
  end,
  isHighlighted,
}: {
  start: [number, number, number];
  end: [number, number, number];
  isHighlighted: boolean;
}) => {
  const ref = useRef<THREE.Line>(null);

  const points = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(...start),
      new THREE.Vector3(
        (start[0] + end[0]) / 2,
        (start[1] + end[1]) / 2 + 1,
        (start[2] + end[2]) / 2
      ),
      new THREE.Vector3(...end)
    );
    return curve.getPoints(30);
  }, [start, end]);

  useFrame((state) => {
    if (ref.current) {
      const material = ref.current.material as THREE.LineBasicMaterial;
      material.opacity = 0.3 + Math.sin(state.clock.elapsedTime * 2) * 0.1;
    }
  });

  return (
    <line ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={points.length}
          array={new Float32Array(points.flatMap((p) => [p.x, p.y, p.z]))}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial
        color={isHighlighted ? '#8B5CF6' : '#4B5563'}
        transparent
        opacity={isHighlighted ? 0.6 : 0.3}
        linewidth={isHighlighted ? 2 : 1}
      />
    </line>
  );
};

// Animated particles around the scene
const ParticleField = () => {
  const particlesRef = useRef<THREE.Points>(null);
  const particleCount = 500;

  const positions = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      pos[i] = (Math.random() - 0.5) * 50;
      pos[i + 1] = (Math.random() - 0.5) * 50;
      pos[i + 2] = (Math.random() - 0.5) * 50;
    }
    return pos;
  }, []);

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.02;
      particlesRef.current.rotation.x = state.clock.elapsedTime * 0.01;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particleCount}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#8B5CF6"
        size={0.05}
        transparent
        opacity={0.4}
        sizeAttenuation
      />
    </points>
  );
};

// Camera controller for smooth movement
const CameraController = ({ target }: { target: [number, number, number] | null }) => {
  const { camera } = useThree();
  const targetRef = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (target) {
      targetRef.current.set(...target);
    }
  }, [target]);

  useFrame(() => {
    if (target) {
      camera.lookAt(targetRef.current);
    }
  });

  return null;
};

// Main scene content
const GalaxyScene = ({ topics, onTopicClick, selectedTopicId }: KnowledgeGalaxyProps) => {
  // Calculate positions using force-directed layout
  const { positions, connections } = useMemo(() => {
    const pos: Map<string, [number, number, number]> = new Map();
    const conn: Array<{ from: string; to: string }> = [];

    // Simple circular layout with some randomization
    topics.forEach((topic, index) => {
      const angle = (index / topics.length) * Math.PI * 2;
      const radius = 5 + Math.random() * 3;
      const height = (Math.random() - 0.5) * 4;
      pos.set(topic.id, [
        Math.cos(angle) * radius,
        height,
        Math.sin(angle) * radius,
      ]);

      // Create connections to nearby topics
      if (topic.connections) {
        topic.connections.forEach((connId) => {
          if (!conn.find((c) => (c.from === topic.id && c.to === connId) || (c.from === connId && c.to === topic.id))) {
            conn.push({ from: topic.id, to: connId });
          }
        });
      }
    });

    return { positions: pos, connections: conn };
  }, [topics]);

  const selectedPosition = selectedTopicId ? positions.get(selectedTopicId) : null;

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#8B5CF6" />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#06B6D4" />
      <spotLight position={[0, 20, 0]} intensity={0.5} angle={0.5} penumbra={1} />

      {/* Background */}
      <Stars radius={100} depth={50} count={3000} factor={4} fade speed={1} />
      <ParticleField />

      {/* Connections */}
      {connections.map((conn, index) => {
        const startPos = positions.get(conn.from);
        const endPos = positions.get(conn.to);
        if (!startPos || !endPos) return null;

        const isHighlighted =
          selectedTopicId === conn.from || selectedTopicId === conn.to;

        return (
          <ConnectionLine
            key={index}
            start={startPos}
            end={endPos}
            isHighlighted={isHighlighted}
          />
        );
      })}

      {/* Topic nodes */}
      {topics.map((topic) => {
        const pos = positions.get(topic.id);
        if (!pos) return null;

        return (
          <TopicNode
            key={topic.id}
            topic={topic}
            position={pos}
            isSelected={selectedTopicId === topic.id}
            onClick={() => onTopicClick?.(topic)}
          />
        );
      })}

      {/* Camera controls */}
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        autoRotate={!selectedTopicId}
        autoRotateSpeed={0.5}
        minDistance={5}
        maxDistance={30}
      />
      <CameraController target={selectedPosition || null} />
    </>
  );
};

export const KnowledgeGalaxy = ({ topics, onTopicClick, selectedTopicId }: KnowledgeGalaxyProps) => {
  // Generate connections if not provided
  const topicsWithConnections = useMemo(() => {
    return topics.map((topic, i) => {
      if (topic.connections) return topic;

      // Create random connections to simulate relationships
      const connections: string[] = [];
      const connectionCount = Math.min(3, Math.floor(topic.importance / 3));

      for (let j = 0; j < connectionCount; j++) {
        const randomIndex = Math.floor(Math.random() * topics.length);
        if (randomIndex !== i && !connections.includes(topics[randomIndex].id)) {
          connections.push(topics[randomIndex].id);
        }
      }

      return { ...topic, connections };
    });
  }, [topics]);

  if (topics.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-dark-900">
        <p className="text-dark-400">No topics to visualize</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-dark-900">
      <Canvas
        camera={{ position: [0, 5, 15], fov: 60 }}
        gl={{ antialias: true, alpha: true }}
      >
        <GalaxyScene
          topics={topicsWithConnections}
          onTopicClick={onTopicClick}
          selectedTopicId={selectedTopicId}
        />
      </Canvas>
    </div>
  );
};

export default KnowledgeGalaxy;
