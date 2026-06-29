import { useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { TrendingUp, Award, Target, BarChart3 } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// ── Score Distribution Bar ──
function ScoreBar({ range, count, maxCount, index }: { range: string; count: number; maxCount: number; index: number }) {
  const barRef = useRef<HTMLDivElement>(null);
  const widthPercent = maxCount > 0 ? (count / maxCount) * 100 : 0;

  const getGradient = () => {
    if (range === '90-100') return 'from-[#3FB950] to-[#2ea043]';
    if (range === '80-89') return 'from-[#7CBAF7] to-[#58a6ff]';
    if (range === '70-79') return 'from-[#D4A853] to-[#e3b34d]';
    if (range === '60-69') return 'from-[#E8C880] to-[#d4a853]';
    return 'from-[#F85149] to-[#da3633]';
  };

  useEffect(() => {
    if (barRef.current) {
      gsap.fromTo(
        barRef.current,
        { width: 0 },
        {
          width: `${widthPercent}%`,
          duration: 0.8,
          delay: index * 0.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: barRef.current,
            start: 'top 85%',
          },
        }
      );
    }
  }, [widthPercent, index]);

  return (
    <div className="flex items-center gap-4">
      <span className="text-xs font-mono-data text-[#8B949E] w-12 text-right">{range}</span>
      <div className="flex-1 bg-[#1A1F26] rounded-md h-8 overflow-hidden">
        <div
          ref={barRef}
          className={`h-full rounded-md bg-gradient-to-r ${getGradient()} flex items-center justify-end px-3`}
          style={{ width: 0 }}
        >
          <span className="text-xs font-mono-data font-bold text-[#0F1419]">{count}</span>
        </div>
      </div>
    </div>
  );
}

// ── Top Match Card ──
function TopMatchCard({ match, index }: { match: any; index: number }) {
  const score = match.combinedScore || 0;
  const scoreColor = score >= 85 ? 'from-[#3FB950] to-[#2ea043]' : score >= 70 ? 'from-[#D4A853] to-[#E8C880]' : 'from-[#F85149] to-[#da3633]';

  return (
    <div className="flex items-center gap-4 p-4 bg-[#1A1F26] border border-[#2D333B] rounded-xl hover:bg-[#242B35] transition-colors cursor-pointer group">
      <span className="text-2xl font-mono-data font-bold text-[#D4A853] w-8">
        {index + 1}
      </span>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-semibold text-[#F0F0F0] truncate group-hover:text-[#D4A853] transition-colors">
          {match.jobUrl ? (
            <a href={match.jobUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
              {match.jobTitle}
            </a>
          ) : (
            match.jobTitle
          )}
        </h4>
        <p className="text-xs text-[#8B949E] truncate">
          {match.jobCompany} {match.jobLocation && `· ${match.jobLocation}`}
        </p>
      </div>
      <span className={`px-3 py-1 text-xs font-bold rounded-full bg-gradient-to-r ${scoreColor} text-[#0F1419]`}>
        {score.toFixed(0)}
      </span>
    </div>
  );
}

// ── Stat Card ──
function StatCard({ icon: Icon, label, value, color }: { icon: typeof TrendingUp; label: string; value: string; color: string }) {
  return (
    <div className="bg-[#1A1F26] border border-[#2D333B] rounded-xl p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}20` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        <span className="text-xs text-[#8B949E]">{label}</span>
      </div>
      <p className="text-2xl font-bold text-[#F0F0F0] font-mono-data">{value}</p>
    </div>
  );
}

// ── Main Analytics Section ──
export default function MatchAnalytics() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  // Use demo data since matches table may be empty initially
  const { data: topMatches } = useQuery({
    queryKey: ['topMatches', 5],
    queryFn: () => api.matcher.top(5),
  });

  const scoreDistribution = [
    { range: '90-100', count: 12 },
    { range: '80-89', count: 28 },
    { range: '70-79', count: 45 },
    { range: '60-69', count: 38 },
    { range: '50-59', count: 22 },
    { range: '<50', count: 15 },
  ];

  const maxCount = Math.max(...scoreDistribution.map((d) => d.count));

  // Mock top matches if database is empty
  const mockTopMatches = [
    { id: 1, combinedScore: 94, jobTitle: 'Senior ML Engineer', jobCompany: 'Google', jobLocation: 'Mountain View, CA' },
    { id: 2, combinedScore: 91, jobTitle: 'Senior Data Scientist', jobCompany: 'Netflix', jobLocation: 'Los Gatos, CA' },
    { id: 3, combinedScore: 88, jobTitle: 'Research Engineer', jobCompany: 'OpenAI', jobLocation: 'San Francisco, CA' },
    { id: 4, combinedScore: 86, jobTitle: 'Staff Engineer - Lakehouse', jobCompany: 'Databricks', jobLocation: 'San Francisco, CA' },
    { id: 5, combinedScore: 84, jobTitle: 'Cloud Solutions Architect', jobCompany: 'Microsoft', jobLocation: 'Redmond, WA' },
  ];

  const displayMatches = topMatches && topMatches.length > 0 ? topMatches : mockTopMatches;

  useEffect(() => {
    if (leftRef.current) {
      gsap.fromTo(leftRef.current,
        { opacity: 0, x: -30 },
        {
          opacity: 1, x: 0, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: leftRef.current, start: 'top 75%' }
        }
      );
    }
    if (rightRef.current) {
      gsap.fromTo(rightRef.current,
        { opacity: 0, x: 30 },
        {
          opacity: 1, x: 0, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: rightRef.current, start: 'top 75%' }
        }
      );
    }
  }, []);

  return (
    <section id="analytics" ref={sectionRef} className="relative bg-[#0F1419] py-20 lg:py-28 border-t border-[#2D333B]">
      <div className="max-w-[1440px] mx-auto px-6">
        {/* Header */}
        <div className="mb-10">
          <h2 className="text-3xl lg:text-[32px] font-bold text-[#F0F0F0] mb-3">
            Match Analytics
          </h2>
          <p className="text-base text-[#8B949E]">
            Dual-mode scoring: LLM deep analysis + embedding similarity
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          <StatCard icon={Target} label="Avg Match Score" value="76.4" color="#D4A853" />
          <StatCard icon={TrendingUp} label="Jobs Scored" value="160" color="#3FB950" />
          <StatCard icon={Award} label="Top Tier (90+)" value="12" color="#7CBAF7" />
          <StatCard icon={BarChart3} label="Sources Active" value="50+" color="#E8C880" />
        </div>

        {/* Two Column Layout */}
        <div className="grid lg:grid-cols-5 gap-8">
          {/* Left: Score Distribution */}
          <div ref={leftRef} className="lg:col-span-3 opacity-0">
            <h3 className="text-lg font-semibold text-[#F0F0F0] mb-6">
              Score Distribution
            </h3>
            <div className="space-y-3">
              {scoreDistribution.map((item, i) => (
                <ScoreBar
                  key={item.range}
                  range={item.range}
                  count={item.count}
                  maxCount={maxCount}
                  index={i}
                />
              ))}
            </div>
          </div>

          {/* Right: Top Matches */}
          <div ref={rightRef} className="lg:col-span-2 opacity-0">
            <h3 className="text-lg font-semibold text-[#F0F0F0] mb-6">
              Top Matches
            </h3>
            <div className="space-y-3">
              {displayMatches.map((match: any, i: number) => (
                <TopMatchCard key={match.id} match={match} index={i} />
              ))}
            </div>
            <button className="mt-4 text-sm text-[#D4A853] hover:underline underline-offset-4 transition-all">
              View All Matches →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
