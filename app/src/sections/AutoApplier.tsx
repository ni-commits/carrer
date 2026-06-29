import { useRef, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { FileText, Layers, BarChart3, Zap, Shield, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { toast } from 'sonner';
import ApplicationsModal from './ApplicationsModal';

gsap.registerPlugin(ScrollTrigger);

const features = [
  {
    icon: FileText,
    title: 'AI Form Filler',
    description: 'Automatically fills application forms using your resume data and AI-generated responses tailored to each role.',
    color: '#D4A853',
  },
  {
    icon: Layers,
    title: 'Batch Processing',
    description: 'Queue up to 50 applications and let the system work through them overnight with intelligent rate limiting.',
    color: '#7CBAF7',
  },
  {
    icon: BarChart3,
    title: 'Application Tracking',
    description: 'Track every application status in real-time. See pending, submitted, and responded counts at a glance.',
    color: '#3FB950',
  },
];

const statConfig = [
  { key: 'queued', label: 'Queued', icon: Clock, color: '#8B949E' },
  { key: 'submitted', label: 'Submitted', icon: CheckCircle, color: '#7CBAF7' },
  { key: 'responded', label: 'Responded', icon: Zap, color: '#3FB950' },
  { key: 'rejected', label: 'Rejected', icon: AlertTriangle, color: '#F85149' },
] as const;

// ── Feature Card ──
function FeatureCard({ feature, index }: { feature: typeof features[0]; index: number }) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          delay: index * 0.15,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: cardRef.current,
            start: 'top 80%',
          },
        }
      );
    }
  }, [index]);

  return (
    <div
      ref={cardRef}
      className="bg-[#1A1F26] border border-[#2D333B] rounded-xl p-8 card-hover opacity-0"
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center mb-6"
        style={{ backgroundColor: `${feature.color}20` }}
      >
        <feature.icon className="w-6 h-6" style={{ color: feature.color }} />
      </div>
      <h3 className="text-xl font-semibold text-[#F0F0F0] mb-3">
        {feature.title}
      </h3>
      <p className="text-sm text-[#8B949E] leading-relaxed">
        {feature.description}
      </p>
    </div>
  );
}

// ── Main Auto-Applier Section ──
export default function AutoApplier() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [showModal, setShowModal] = useState(false);

  // Fetch real stats from DB
  const { data: statsData } = useQuery({
    queryKey: ['applicationStats'],
    queryFn: () => api.applications.stats(),
    refetchInterval: 30000, // poll every 30s
  });

  const stats = statConfig.map((cfg) => ({
    label: cfg.label,
    value: String(statsData?.[cfg.key] ?? 0),
    icon: cfg.icon,
    color: cfg.color,
  }));

  const totalQueued = statsData?.queued ?? 0;
  const totalApps = statsData?.total ?? 0;

  const handleAction = () => {
    if (totalApps > 0) {
      setShowModal(true);
    } else {
      const jobsSection = document.getElementById('jobs');
      if (jobsSection) {
        jobsSection.scrollIntoView({ behavior: 'smooth' });
        toast('Please select jobs from the feed to prepare applications');
      }
    }
  };

  return (
    <section id="applier" ref={sectionRef} className="relative bg-[#0F1419] py-20 lg:py-28 border-t border-[#2D333B]">
      <div className="max-w-[1440px] mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#3FB950]/10 border border-[#3FB950]/30 rounded-full mb-4">
            <Shield className="w-3.5 h-3.5 text-[#3FB950]" />
            <span className="text-xs font-medium text-[#3FB950] uppercase tracking-wider">
              Automated Applications
            </span>
          </div>
          <h2 className="text-3xl lg:text-[32px] font-bold text-[#F0F0F0] mb-3">
            Smart Apply
          </h2>
          <p className="text-base text-[#8B949E] max-w-[600px] mx-auto">
            One-click applications powered by AI form-filling automation. Select jobs above and let AI prepare tailored applications.
          </p>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="bg-[#1A1F26] border border-[#2D333B] rounded-xl p-5 flex items-center gap-4"
            >
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${stat.color}20` }}
              >
                <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
              </div>
              <div>
                <p className="text-2xl font-bold text-[#F0F0F0] font-mono-data">{stat.value}</p>
                <p className="text-xs text-[#8B949E]">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Feature Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <FeatureCard key={feature.title} feature={feature} index={i} />
          ))}
        </div>

        {/* CTA */}
        <div className="mt-12 text-center">
          <button
            onClick={handleAction}
            className="inline-flex items-center gap-2 px-8 py-4 gradient-amber text-[#0F1419] font-semibold rounded-lg hover:scale-[1.02] hover:shadow-[0_4px_20px_rgba(212,168,83,0.3)] transition-all"
          >
            <Zap className="w-5 h-5" />
            {totalApps > 0 ? 'View Applications Dashboard' : 'Start Auto-Applying'}
          </button>
          <p className="mt-3 text-xs text-[#8B949E]">
            {totalApps > 0
              ? `${totalApps} total applications · ${totalQueued} queued`
              : 'Select jobs from the feed above to get started'}
          </p>
        </div>
      </div>

      {showModal && <ApplicationsModal onClose={() => setShowModal(false)} />}
    </section>
  );
}
