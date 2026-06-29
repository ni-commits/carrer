import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Filter, MapPin, Clock, Bookmark, BookmarkCheck, X, Zap, Loader2, CheckSquare } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { toast } from 'sonner';
import ReviewModal from './ReviewModal';

gsap.registerPlugin(ScrollTrigger);

// ── Score Ring Component ──
function ScoreRing({ score, size = 48 }: { score: number; size?: number }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const strokeColor = score >= 80 ? '#3FB950' : score >= 60 ? '#7CBAF7' : '#F85149';

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#2D333B"
          strokeWidth={3}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${progress} ${circumference}`}
          style={{ transition: 'stroke-dasharray 1s ease-out' }}
        />
      </svg>
      <span className="absolute text-xs font-mono-data font-bold" style={{ color: strokeColor }}>
        {score}
      </span>
    </div>
  );
}

// ── Job Card Component ──
function JobCard({
  job,
  index,
  isSelected,
  onToggleSelect,
}: {
  job: any;
  index: number;
  isSelected: boolean;
  onToggleSelect: (id: number) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          delay: index * 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: cardRef.current,
            start: 'top 85%',
          },
        }
      );
    }
  }, [index]);

  const mockScore = 65 + Math.floor(Math.random() * 30); // 65-95 range
  const postedTime = ['2h ago', '5h ago', '1d ago', '3d ago', '1w ago'][index % 5];

  return (
    <div
      ref={cardRef}
      className={`bg-[#1A1F26] border rounded-xl p-6 card-hover cursor-pointer opacity-0 transition-colors ${
        isSelected ? 'border-[#D4A853] bg-[#D4A853]/[0.03]' : 'border-[#2D333B]'
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {/* Checkbox */}
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(job.id)}
            className="job-checkbox"
            onClick={(e) => e.stopPropagation()}
          />
          {job.companyLogo ? (
            <img
              src={job.companyLogo}
              alt={job.companyName}
              className="w-12 h-12 rounded-lg object-contain bg-[#242B35] p-1"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-[#242B35] flex items-center justify-center text-lg font-bold text-[#D4A853]">
              {job.companyName?.[0] || '?'}
            </div>
          )}
          <div>
            <h3 className="text-sm font-semibold text-[#F0F0F0]">{job.companyName}</h3>
            <div className="flex items-center gap-1 text-xs text-[#8B949E] font-mono-data">
              <Clock className="w-3 h-3" />
              {postedTime}
            </div>
          </div>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); setSaved(!saved); }}
          className="text-[#8B949E] hover:text-[#D4A853] transition-colors"
        >
          {saved ? <BookmarkCheck className="w-5 h-5 text-[#D4A853]" /> : <Bookmark className="w-5 h-5" />}
        </button>
      </div>

      <h4 className="text-lg font-semibold text-[#F0F0F0] mb-3">
        {job.url ? (
          <a href={job.url} target="_blank" rel="noopener noreferrer" className="hover:text-[#D4A853] hover:underline" onClick={(e) => e.stopPropagation()}>
            {job.title}
          </a>
        ) : (
          job.title
        )}
      </h4>

      <p className="text-sm text-[#8B949E] line-clamp-2 mb-4 leading-relaxed">
        {job.description}
      </p>

      {/* Tags */}
      <div className="flex flex-wrap gap-2 mb-4">
        {job.jobType && (
          <span className="px-2.5 py-1 text-[11px] bg-[#242B35] text-[#8B949E] rounded-md capitalize">
            {job.jobType.replace('_', '-')}
          </span>
        )}
        {job.location && (
          <span className="px-2.5 py-1 text-[11px] bg-[#242B35] text-[#8B949E] rounded-md flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {job.location}
          </span>
        )}
        {job.tags?.slice(0, 3).map((tag: string, i: number) => (
          <span key={i} className="px-2.5 py-1 text-[11px] bg-[#242B35] text-[#8B949E] rounded-md">
            {tag}
          </span>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-[#2D333B]">
        <span className="text-[11px] font-mono-data text-[#8B949E] uppercase tracking-wider flex items-center gap-1">
          <span className={`w-1.5 h-1.5 rounded-full ${
            job.source === 'linkedin' ? 'bg-[#0A66C2]' :
            job.source === 'indeed' ? 'bg-[#003A9B]' : 'bg-[#D4A853]'
          }`} />
          {job.source}
        </span>

        <div className="flex items-center gap-3">
          {job.salaryMin && (
            <span className="text-xs font-mono-data text-[#8B949E]">
              ${(job.salaryMin / 1000).toFixed(0)}K{job.salaryMax ? `-${(job.salaryMax / 1000).toFixed(0)}K` : ''}
            </span>
          )}
          <ScoreRing score={mockScore} size={44} />
        </div>
      </div>
    </div>
  );
}

// ── Skeleton Card ──
function SkeletonCard() {
  return (
    <div className="bg-[#1A1F26] border border-[#2D333B] rounded-xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-lg bg-[#242B35] shimmer" />
        <div className="flex-1">
          <div className="h-4 w-24 bg-[#242B35] rounded shimmer mb-2" />
          <div className="h-3 w-16 bg-[#242B35] rounded shimmer" />
        </div>
      </div>
      <div className="h-5 w-3/4 bg-[#242B35] rounded shimmer mb-3" />
      <div className="h-3 w-full bg-[#242B35] rounded shimmer mb-2" />
      <div className="h-3 w-2/3 bg-[#242B35] rounded shimmer mb-4" />
      <div className="flex gap-2 mb-4">
        <div className="h-5 w-16 bg-[#242B35] rounded shimmer" />
        <div className="h-5 w-20 bg-[#242B35] rounded shimmer" />
      </div>
      <div className="h-8 w-full bg-[#242B35] rounded shimmer" />
    </div>
  );
}

// ── Main Job Feed Section ──
export default function JobFeed() {
  const [filters, setFilters] = useState({
    source: '',
    jobType: '',
    search: '',
  });
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [isScraping, setIsScraping] = useState(false);
  const [selectedJobs, setSelectedJobs] = useState<Set<number>>(new Set());
  const [isPreparing, setIsPreparing] = useState(false);
  const [preparations, setPreparations] = useState<any[] | null>(null);
  const queryClient = useQueryClient();
  const sectionRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['jobs', filters],
    queryFn: () => api.jobs.list({
      source: filters.source || undefined,
      jobType: filters.jobType || undefined,
      search: filters.search || undefined,
      limit: 30,
    }),
  });

  useEffect(() => {
    if (headerRef.current) {
      gsap.fromTo(
        headerRef.current,
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: headerRef.current,
            start: 'top 80%',
          },
        }
      );
    }
  }, []);

  const toggleSelect = (id: number) => {
    setSelectedJobs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (!data?.jobs) return;
    setSelectedJobs(new Set(data.jobs.map((j: any) => j.id)));
  };

  const clearSelection = () => setSelectedJobs(new Set());

  const handlePrepare = async () => {
    if (selectedJobs.size === 0) return;
    setIsPreparing(true);
    try {
      const result = await api.applications.prepare(Array.from(selectedJobs));
      if (result.detail) {
          toast.error(result.detail);
          return;
      }
      if (result.preparations) {
        setPreparations(result.preparations);
      } else {
        toast.error("Failed to prepare applications.");
      }
    } catch (err: any) {
      console.error('Prepare failed:', err);
      toast.error(err?.message || "Failed to prepare applications. Please make sure you have uploaded a resume.");
    } finally {
      setIsPreparing(false);
    }
  };

  const addFilter = (type: string, value: string) => {
    if (!value) return;
    const label = `${type}: ${value}`;
    if (!activeFilters.includes(label)) {
      setActiveFilters([...activeFilters, label]);
    }
  };

  const removeFilter = (filter: string) => {
    setActiveFilters(activeFilters.filter((f) => f !== filter));
    const [type] = filter.split(':');
    setFilters({ ...filters, [type.trim().toLowerCase()]: '' });
  };

  return (
    <section id="jobs" ref={sectionRef} className="relative bg-[#0F1419] py-20 lg:py-28">
      <div className="max-w-[1440px] mx-auto px-6">
        {/* Header */}
        <div ref={headerRef} className="mb-10 opacity-0">
          <h2 className="text-3xl lg:text-[32px] font-bold text-[#F0F0F0] mb-3">
            Live Job Feed
          </h2>
          <p className="text-base text-[#8B949E] mb-8">
            Aggregated from LinkedIn, Indeed, and 50+ company career pages in real-time
          </p>

          {/* Filter Bar */}
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#1A1F26] border border-[#2D333B] rounded-lg">
              <Filter className="w-4 h-4 text-[#8B949E]" />
              <select
                value={filters.source}
                onChange={(e) => {
                  setFilters({ ...filters, source: e.target.value });
                  addFilter('Source', e.target.value);
                }}
                className="bg-transparent text-sm text-[#F0F0F0] outline-none cursor-pointer"
              >
                <option value="">All Sources</option>
                <option value="linkedin">LinkedIn</option>
                <option value="indeed">Indeed</option>
                <option value="direct">Direct</option>
              </select>
            </div>

            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#1A1F26] border border-[#2D333B] rounded-lg">
              <MapPin className="w-4 h-4 text-[#8B949E]" />
              <select
                value={filters.jobType}
                onChange={(e) => {
                  setFilters({ ...filters, jobType: e.target.value });
                  addFilter('Type', e.target.value);
                }}
                className="bg-transparent text-sm text-[#F0F0F0] outline-none cursor-pointer"
              >
                <option value="">All Types</option>
                <option value="full_time">Full-time</option>
                <option value="part_time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="remote">Remote</option>
              </select>
            </div>

            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#1A1F26] border border-[#2D333B] rounded-lg flex-1 min-w-[200px]">
              <input
                type="text"
                placeholder={isScraping ? "Scraping jobs, please wait..." : "Search roles, companies, skills (Press Enter to scrape)..."}
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                onKeyDown={async (e) => { 
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (filters.search.trim()) {
                      setIsScraping(true);
                      try {
                        await api.search(filters.search, "Remote", ["linkedin", "indeed"]);
                        await api.matcher.run();
                        queryClient.invalidateQueries({ queryKey: ['jobs'] });
                        queryClient.invalidateQueries({ queryKey: ['matches'] });
                        queryClient.invalidateQueries({ queryKey: ['stats'] });
                      } catch (err) {
                        console.error("Scraping failed", err);
                      } finally {
                        setIsScraping(false);
                      }
                    }
                  } 
                }}
                disabled={isScraping}
                className={`bg-transparent text-sm text-[#F0F0F0] outline-none w-full placeholder:text-[#8B949E] ${isScraping ? 'opacity-50 cursor-not-allowed' : ''}`}
              />
            </div>
          </div>

          {/* Active Filters */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {activeFilters.map((filter) => (
                <span
                  key={filter}
                  className="inline-flex items-center gap-1 px-3 py-1 text-xs bg-[#D4A853]/10 text-[#D4A853] border border-[#D4A853]/30 rounded-full"
                >
                  {filter}
                  <button onClick={() => removeFilter(filter)}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Job Grid */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {Array.from({ length: 9 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
              {data?.jobs.map((job: any, i: number) => (
                <JobCard
                  key={job.id}
                  job={job}
                  index={i}
                  isSelected={selectedJobs.has(job.id)}
                  onToggleSelect={toggleSelect}
                />
              ))}
            </div>
            {data && data.total > 30 && (
              <div className="mt-10 text-center">
                <button className="px-6 py-3 border border-[#2D333B] text-[#8B949E] text-sm rounded-lg hover:border-[#D4A853] hover:text-[#F0F0F0] transition-all">
                  Load More Jobs ({data.total} total)
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Floating Selection Bar ── */}
      {selectedJobs.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 floating-bar">
          <div className="flex items-center gap-4 px-6 py-3.5 bg-[#1A1F26]/95 backdrop-blur-lg border border-[#2D333B] rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.5)]">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-[#D4A853]" />
              <span className="text-sm font-medium text-[#F0F0F0]">
                {selectedJobs.size} job{selectedJobs.size > 1 ? 's' : ''} selected
              </span>
            </div>

            <div className="w-px h-6 bg-[#2D333B]" />

            <button
              onClick={selectAll}
              className="text-xs text-[#8B949E] hover:text-[#D4A853] transition-colors"
            >
              Select All
            </button>

            <button
              onClick={clearSelection}
              className="text-xs text-[#8B949E] hover:text-[#F85149] transition-colors"
            >
              Clear
            </button>

            <div className="w-px h-6 bg-[#2D333B]" />

            <button
              onClick={handlePrepare}
              disabled={isPreparing}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold gradient-amber text-[#0F1419] rounded-lg hover:scale-[1.02] hover:shadow-[0_4px_20px_rgba(212,168,83,0.3)] transition-all disabled:opacity-60"
            >
              {isPreparing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  Prepare Applications
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Review Modal ── */}
      {preparations && (
        <ReviewModal
          preparations={preparations}
          onClose={() => setPreparations(null)}
          onApplied={() => {
            setPreparations(null);
            clearSelection();
            queryClient.invalidateQueries({ queryKey: ['applicationStats'] });
          }}
        />
      )}
    </section>
  );
}
