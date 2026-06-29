import { useRef, useEffect, Suspense, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Upload, Search, TrendingUp, Globe, Loader2 } from 'lucide-react';
import gsap from 'gsap';
import { api } from '@/lib/api';

// ── 3D Neural Network Visualization ──
function NeuralNetwork() {
  const groupRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Mesh[]>([]);
  const linesRef = useRef<THREE.Line[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars

  const particleCount = 60;
  const connectionDistance = 4.5;
  const radius = 10;

  // Generate particles on sphere surface
  const particles = useRef<Array<{
    position: THREE.Vector3;
    originalPos: THREE.Vector3;
    phase: number;
    isMajor: boolean;
  }>>([]);

  useEffect(() => {
    const temp: typeof particles.current = [];
    const majorSources = ['LinkedIn', 'Indeed', 'Google', 'Meta', 'OpenAI'];

    for (let i = 0; i < particleCount; i++) {
      const phi = Math.acos(-1 + (2 * i) / particleCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta);
      const z = radius * Math.cos(phi);
      temp.push({
        position: new THREE.Vector3(x, y, z),
        originalPos: new THREE.Vector3(x, y, z),
        phase: Math.random() * Math.PI * 2,
        isMajor: i < majorSources.length,
      });
    }
    particles.current = temp;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (groupRef.current) {
      groupRef.current.rotation.y += 0.001;
    }

    // Animate particles
    particlesRef.current.forEach((mesh, i) => {
      const p = particles.current[i];
      if (!p) return;
      const yOffset = Math.sin(t * 0.5 + p.phase) * 0.3;
      mesh.position.set(
        p.originalPos.x,
        p.originalPos.y + yOffset,
        p.originalPos.z
      );

      // Scale pulse for major nodes
      if (p.isMajor) {
        const scale = 1 + Math.sin(t * 2 + p.phase) * 0.2;
        mesh.scale.setScalar(scale);
      }
    });

    // Animate lines opacity
    linesRef.current.forEach((line, i) => {
      const material = line.material as THREE.LineBasicMaterial;
      material.opacity = 0.15 + 0.1 * Math.sin(t * 2 + i * 0.5);
    });
  });

  const majorSources = ['LinkedIn', 'Indeed', 'Google', 'Meta', 'OpenAI'];

  return (
    <group ref={groupRef}>
      {/* Particles */}
      {Array.from({ length: particleCount }).map((_, i) => {
        const p = particles.current[i];
        const isMajor = i < 5;
        return (
          <mesh
            key={`node-${i}`}
            ref={(el) => {
              if (el) particlesRef.current[i] = el;
            }}
            position={p?.originalPos || [0, 0, 0]}
          >
            <sphereGeometry args={[isMajor ? 0.25 : 0.12, 16, 16]} />
            <meshBasicMaterial
              color={isMajor ? '#D4A853' : '#7CBAF7'}
              transparent
              opacity={isMajor ? 1 : 0.7}
            />
            {isMajor && (
              <pointLight
                color="#D4A853"
                intensity={0.8}
                distance={8}
              />
            )}
          </mesh>
        );
      })}

      {/* Connection Lines */}
      {particles.current.map((p1, i) =>
        particles.current.slice(i + 1).map((p2, j) => {
          const dist = p1.originalPos.distanceTo(p2.originalPos);
          if (dist < connectionDistance) {
            const geometry = new THREE.BufferGeometry().setFromPoints([
              p1.originalPos,
              p2.originalPos,
            ]);
            return (
              <primitive
                key={`line-${i}-${j}`}
                ref={(el: THREE.Line | null) => {
                  if (el) linesRef.current.push(el);
                }}
                object={new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: '#2D333B', transparent: true, opacity: 0.2 }))}
              />
            );
          }
          return null;
        })
      )}

      {/* Major node labels */}
      {majorSources.map((_name, i) => {
        const p = particles.current[i];
        if (!p) return null;
        return (
          <group key={`label-${i}`} position={[p.originalPos.x, p.originalPos.y + 0.5, p.originalPos.z]}>
            {/* Billboard text approximation */}
          </group>
        );
      })}
    </group>
  );
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.3} />
      <NeuralNetwork />
      <Stars radius={50} depth={50} count={1000} factor={4} saturation={0} fade speed={1} />
    </>
  );
}

// ── Floating Stat Card ──
function StatCard({ icon: Icon, label, value, delay }: { icon: typeof TrendingUp; label: string; value: string; delay: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) {
      gsap.fromTo(ref.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.8, delay, ease: 'power3.out' }
      );
    }
  }, [delay]);

  return (
    <div
      ref={ref}
      className="flex items-center gap-3 bg-[#1A1F26]/80 backdrop-blur-sm border border-[#2D333B] rounded-xl px-5 py-3"
    >
      <div className="w-9 h-9 rounded-lg gradient-amber flex items-center justify-center">
        <Icon className="w-4 h-4 text-[#0F1419]" />
      </div>
      <div>
        <p className="text-xs text-[#8B949E] font-mono-data">{label}</p>
        <p className="text-sm font-semibold text-[#F0F0F0]">{value}</p>
      </div>
    </div>
  );
}

// ── Main Hero Section ──
export default function Hero() {
  const badgeRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      await api.resume.upload(file);
      alert('Resume uploaded successfully! We will now use this for AI Chat and matching.');
    } catch (err) {
      console.error(err);
      alert('Failed to upload resume. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.fromTo(badgeRef.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6 })
      .fromTo(headlineRef.current, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8 }, 0.2)
      .fromTo(subRef.current, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8 }, 0.4)
      .fromTo(ctaRef.current, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8 }, 0.6);
  }, []);

  return (
    <section
      id="hero"
      className="relative min-h-screen bg-[#0F1419] mesh-gradient overflow-hidden pt-16"
    >
      <div className="max-w-[1440px] mx-auto px-6 py-20 lg:py-28">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          {/* Left: Text Content */}
          <div className="relative z-10">
            <div
              ref={badgeRef}
              className="inline-flex items-center gap-2 px-4 py-1.5 border border-[#D4A853] rounded-full mb-8 opacity-0"
            >
              <span className="text-xs font-medium text-[#D4A853] uppercase tracking-[0.08em]">
                AI-Powered Job Intelligence
              </span>
            </div>

            <h1
              ref={headlineRef}
              className="text-4xl sm:text-5xl lg:text-[48px] font-bold text-[#F0F0F0] leading-[1.1] tracking-[-0.02em] mb-6 opacity-0"
            >
              Your Career,
              <br />
              <span className="text-gradient-amber">Supercharged by AI</span>
            </h1>

            <p
              ref={subRef}
              className="text-lg text-[#8B949E] max-w-[480px] leading-relaxed mb-10 opacity-0"
            >
              Aggregate, score, and match with opportunities across 50+ sources.
              One workspace. Zero missed connections.
            </p>

            <div ref={ctaRef} className="flex flex-wrap gap-4 opacity-0">
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".pdf" 
                onChange={handleUpload} 
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="flex items-center gap-2 px-8 py-3.5 gradient-amber text-[#0F1419] font-semibold rounded-lg hover:scale-[1.02] hover:shadow-[0_4px_20px_rgba(212,168,83,0.3)] transition-all duration-200 disabled:opacity-70 disabled:hover:scale-100"
              >
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {isUploading ? 'Uploading...' : 'Upload Resume'}
              </button>
              <button className="flex items-center gap-2 px-8 py-3.5 border border-[#2D333B] text-[#F0F0F0] font-semibold rounded-lg hover:border-[#D4A853] transition-all duration-200">
                <Search className="w-4 h-4" />
                Explore Jobs
              </button>
            </div>
          </div>

          {/* Right: 3D Visualization */}
          <div className="relative h-[400px] lg:h-[550px]">
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-8 h-8 border-2 border-[#D4A853] border-t-transparent rounded-full animate-spin" />
                </div>
              }
            >
              <Canvas
                camera={{ position: [0, 0, 25], fov: 60 }}
                dpr={[1, 1.5]}
                gl={{ antialias: true, alpha: true }}
              >
                <Scene />
              </Canvas>
            </Suspense>

            {/* Floating stat cards */}
            <div className="absolute bottom-4 left-4 flex flex-col gap-3">
              <StatCard icon={TrendingUp} label="Jobs Indexed Today" value="2,847" delay={1.0} />
              <StatCard icon={Globe} label="Active Sources" value="50+" delay={1.2} />
            </div>
          </div>
        </div>
      </div>

      {/* Subtle bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0F1419] to-transparent pointer-events-none" />
    </section>
  );
}
