import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import {
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  SkipForward,
  Sparkles,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Lightbulb,
  FileText,
  Loader2,
  Send,
  ExternalLink,
  Mail,
} from 'lucide-react';
import { toast } from 'sonner';

// ── Types ──
interface Preparation {
  job_id: number;
  job_title: string;
  job_company: string;
  job_url: string;
  fit_score: number;
  verdict: 'strong_fit' | 'moderate_fit' | 'weak_fit';
  strengths: string[];
  gaps: string[];
  resume_suggestions: string[];
  cover_letter: string;
}

interface ReviewModalProps {
  preparations: Preparation[];
  onClose: () => void;
  onApplied: () => void;
}

// ── Score Ring ──
function ScoreRing({ score, size = 80 }: { score: number; size?: number }) {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const strokeColor = score >= 75 ? '#3FB950' : score >= 50 ? '#D4A853' : '#F85149';

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#2D333B"
          strokeWidth={4}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={4}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${progress} ${circumference}`}
          style={{ transition: 'stroke-dasharray 1s ease-out' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-xl font-mono-data font-bold" style={{ color: strokeColor }}>
          {score}
        </span>
        <span className="text-[9px] text-[#8B949E] uppercase tracking-wider">fit</span>
      </div>
    </div>
  );
}

// ── Verdict Badge ──
function VerdictBadge({ verdict }: { verdict: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    strong_fit: { label: 'Strong Fit', cls: 'verdict-strong' },
    moderate_fit: { label: 'Moderate Fit', cls: 'verdict-moderate' },
    weak_fit: { label: 'Weak Fit', cls: 'verdict-weak' },
  };
  const { label, cls } = map[verdict] || map.moderate_fit;

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full ${cls}`}>
      {verdict === 'strong_fit' && <TrendingUp className="w-3 h-3" />}
      {verdict === 'moderate_fit' && <Sparkles className="w-3 h-3" />}
      {verdict === 'weak_fit' && <AlertTriangle className="w-3 h-3" />}
      {label}
    </span>
  );
}

// ── Main Modal ──
export default function ReviewModal({ preparations, onClose, onApplied }: ReviewModalProps) {
  const { user } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [coverLetters, setCoverLetters] = useState<Record<number, string>>({});
  const [appliedIds, setAppliedIds] = useState<Set<number>>(new Set());
  const [skippedIds, setSkippedIds] = useState<Set<number>>(new Set());
  const [emailedIds, setEmailedIds] = useState<Set<number>>(new Set());
  const [applyingId, setApplyingId] = useState<number | null>(null);
  const [emailingId, setEmailingId] = useState<number | null>(null);
  const [applyingAll, setApplyingAll] = useState(false);
  const [emailingAll, setEmailingAll] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const queryClient = useQueryClient();

  const current = preparations[currentIndex];
  const total = preparations.length;
  const processedCount = appliedIds.size + skippedIds.size + emailedIds.size;
  const remainingIds = preparations
    .map((p) => p.job_id)
    .filter((id) => !appliedIds.has(id) && !skippedIds.has(id) && !emailedIds.has(id));

  // Initialize cover letters from preparations
  useEffect(() => {
    const initial: Record<number, string> = {};
    preparations.forEach((p) => {
      initial[p.job_id] = p.cover_letter;
    });
    setCoverLetters(initial);
  }, [preparations]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && currentIndex > 0) setCurrentIndex(currentIndex - 1);
      if (e.key === 'ArrowRight' && currentIndex < total - 1) setCurrentIndex(currentIndex + 1);
    },
    [currentIndex, total, onClose]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [handleKeyDown]);

  // Apply single job
  const handleApply = async (prep: Preparation) => {
    setApplyingId(prep.job_id);
    try {
      await api.applications.create(
        prep.job_id,
        1,
        coverLetters[prep.job_id] || prep.cover_letter
      );
      setAppliedIds((prev) => new Set(prev).add(prep.job_id));
      queryClient.invalidateQueries({ queryKey: ['applicationStats'] });
      // Auto-advance
      if (currentIndex < total - 1) {
        setTimeout(() => setCurrentIndex(currentIndex + 1), 400);
      }
    } catch (err) {
      console.error('Failed to apply:', err);
    } finally {
      setApplyingId(null);
    }
  };

  // Skip job
  const handleSkip = (jobId: number) => {
    setSkippedIds((prev) => new Set(prev).add(jobId));
    if (currentIndex < total - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  // Email job recommendation
  const handleEmail = async (prep: Preparation) => {
    setEmailingId(prep.job_id);
    try {
      await api.applications.emailJob(
        prep.job_id,
        1,
        coverLetters[prep.job_id] || prep.cover_letter,
        user?.email || undefined
      );
      setEmailedIds((prev) => new Set(prev).add(prep.job_id));
      queryClient.invalidateQueries({ queryKey: ['applicationStats'] });
      toast.success(`Email sent for ${prep.job_title} at ${prep.job_company}`);
      // Auto-advance
      if (currentIndex < total - 1) {
        setTimeout(() => setCurrentIndex(currentIndex + 1), 400);
      }
    } catch (err: any) {
      console.error('Failed to email:', err);
      toast.error(err?.message || 'Failed to send email. Check SMTP settings.');
    } finally {
      setEmailingId(null);
    }
  };

  // Email all remaining
  const handleEmailAll = async () => {
    setEmailingAll(true);
    let sentCount = 0;
    for (const prep of preparations) {
      if (appliedIds.has(prep.job_id) || skippedIds.has(prep.job_id) || emailedIds.has(prep.job_id)) continue;
      try {
        await api.applications.emailJob(
          prep.job_id,
          1,
          coverLetters[prep.job_id] || prep.cover_letter,
          user?.email || undefined
        );
        setEmailedIds((prev) => new Set(prev).add(prep.job_id));
        sentCount++;
      } catch (err) {
        console.error(`Failed to email job ${prep.job_id}:`, err);
      }
    }
    queryClient.invalidateQueries({ queryKey: ['applicationStats'] });
    setEmailingAll(false);
    toast.success(`Emailed ${sentCount} job recommendation${sentCount > 1 ? 's' : ''}`);
  };

  // Apply all remaining
  const handleApplyAll = async () => {
    setApplyingAll(true);
    for (const prep of preparations) {
      if (appliedIds.has(prep.job_id) || skippedIds.has(prep.job_id) || emailedIds.has(prep.job_id)) continue;
      try {
        await api.applications.create(
          prep.job_id,
          1,
          coverLetters[prep.job_id] || prep.cover_letter
        );
        setAppliedIds((prev) => new Set(prev).add(prep.job_id));
      } catch (err) {
        console.error(`Failed to apply to job ${prep.job_id}:`, err);
      }
    }
    queryClient.invalidateQueries({ queryKey: ['applicationStats'] });
    setApplyingAll(false);
    onApplied();
  };

  if (!current) return null;

  const isApplied = appliedIds.has(current.job_id);
  const isSkipped = skippedIds.has(current.job_id);
  const isEmailed = emailedIds.has(current.job_id);
  const isProcessed = isApplied || isSkipped || isEmailed;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content w-full max-w-[900px] max-h-[90vh] bg-[#161B22] border border-[#2D333B] rounded-2xl overflow-hidden flex flex-col">
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2D333B] bg-[#1A1F26]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#D4A853]/10 flex items-center justify-center">
              <Sparkles className="w-4.5 h-4.5 text-[#D4A853]" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#F0F0F0]">Application Review</h2>
              <p className="text-xs text-[#8B949E]">
                {processedCount}/{total} reviewed · {appliedIds.size} applied · {emailedIds.size} emailed · {skippedIds.size} skipped
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Navigation */}
            <button
              onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
              disabled={currentIndex === 0}
              className="p-2 rounded-lg text-[#8B949E] hover:text-[#F0F0F0] hover:bg-[#242B35] disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm font-mono-data text-[#8B949E] min-w-[60px] text-center">
              {currentIndex + 1} / {total}
            </span>
            <button
              onClick={() => setCurrentIndex(Math.min(total - 1, currentIndex + 1))}
              disabled={currentIndex === total - 1}
              className="p-2 rounded-lg text-[#8B949E] hover:text-[#F0F0F0] hover:bg-[#242B35] disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="w-px h-6 bg-[#2D333B] mx-1" />
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-[#8B949E] hover:text-[#F0F0F0] hover:bg-[#242B35] transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Scrollable Body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Job Header + Score */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-xl font-semibold text-[#F0F0F0] truncate">
                  {current.job_title}
                </h3>
                {current.job_url && (
                  <a
                    href={current.job_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#8B949E] hover:text-[#D4A853] transition-colors flex-shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
              <p className="text-sm text-[#8B949E] mb-3">{current.job_company}</p>
              <VerdictBadge verdict={current.verdict} />
            </div>
            <ScoreRing score={current.fit_score} />
          </div>

          {/* Status Banner (if already processed) */}
          {isProcessed && (
            <div
              className={`flex items-center gap-3 p-4 rounded-xl border ${
                isApplied
                  ? 'bg-[#3FB950]/5 border-[#3FB950]/20'
                  : isEmailed
                  ? 'bg-[#7CBAF7]/5 border-[#7CBAF7]/20'
                  : 'bg-[#8B949E]/5 border-[#8B949E]/20'
              }`}
            >
              {isApplied ? (
                <CheckCircle className="w-5 h-5 text-[#3FB950]" />
              ) : isEmailed ? (
                <Mail className="w-5 h-5 text-[#7CBAF7]" />
              ) : (
                <SkipForward className="w-5 h-5 text-[#8B949E]" />
              )}
              <span className={`text-sm font-medium ${
                isApplied ? 'text-[#3FB950]' : isEmailed ? 'text-[#7CBAF7]' : 'text-[#8B949E]'
              }`}>
                {isApplied ? 'Application submitted' : isEmailed ? 'Recommendation emailed to you' : 'Skipped'}
              </span>
            </div>
          )}

          {/* Strengths & Gaps — Two Columns */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* Strengths */}
            <div className="bg-[#1A1F26] border border-[#2D333B] rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-[#3FB950]/10 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-[#3FB950]" />
                </div>
                <h4 className="text-sm font-semibold text-[#F0F0F0]">Strengths</h4>
              </div>
              <ul className="space-y-2.5">
                {current.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-[#C9D1D9]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3FB950] mt-1.5 flex-shrink-0" />
                    {s}
                  </li>
                ))}
                {current.strengths.length === 0 && (
                  <li className="text-sm text-[#8B949E] italic">No strengths identified</li>
                )}
              </ul>
            </div>

            {/* Gaps */}
            <div className="bg-[#1A1F26] border border-[#2D333B] rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-[#F85149]/10 flex items-center justify-center">
                  <TrendingDown className="w-4 h-4 text-[#F85149]" />
                </div>
                <h4 className="text-sm font-semibold text-[#F0F0F0]">Gaps</h4>
              </div>
              <ul className="space-y-2.5">
                {current.gaps.map((g, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-[#C9D1D9]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F85149] mt-1.5 flex-shrink-0" />
                    {g}
                  </li>
                ))}
                {current.gaps.length === 0 && (
                  <li className="text-sm text-[#8B949E] italic">No gaps identified</li>
                )}
              </ul>
            </div>
          </div>

          {/* Resume Suggestions (collapsible) */}
          {current.resume_suggestions.length > 0 && (
            <div className="bg-[#1A1F26] border border-[#2D333B] rounded-xl overflow-hidden">
              <button
                onClick={() => setShowSuggestions(!showSuggestions)}
                className="w-full flex items-center justify-between p-5 hover:bg-[#242B35] transition-colors"
              >
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#7CBAF7]/10 flex items-center justify-center">
                    <Lightbulb className="w-4 h-4 text-[#7CBAF7]" />
                  </div>
                  <h4 className="text-sm font-semibold text-[#F0F0F0]">Resume Suggestions</h4>
                  <span className="px-2 py-0.5 text-[10px] bg-[#7CBAF7]/10 text-[#7CBAF7] rounded-full font-mono-data">
                    {current.resume_suggestions.length}
                  </span>
                </div>
                <ChevronRight
                  className={`w-4 h-4 text-[#8B949E] transition-transform duration-200 ${
                    showSuggestions ? 'rotate-90' : ''
                  }`}
                />
              </button>
              {showSuggestions && (
                <div className="px-5 pb-5 border-t border-[#2D333B]">
                  <ul className="space-y-2.5 mt-4">
                    {current.resume_suggestions.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-[#C9D1D9]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7CBAF7] mt-1.5 flex-shrink-0" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Cover Letter */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-[#D4A853]" />
              <h4 className="text-sm font-semibold text-[#F0F0F0]">Cover Letter</h4>
              <span className="text-[10px] text-[#8B949E] bg-[#242B35] px-2 py-0.5 rounded-full">
                AI-generated · editable
              </span>
            </div>
            <textarea
              className="cover-letter-textarea"
              value={coverLetters[current.job_id] || ''}
              onChange={(e) =>
                setCoverLetters((prev) => ({ ...prev, [current.job_id]: e.target.value }))
              }
              disabled={isProcessed}
            />
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#2D333B] bg-[#1A1F26]">
          <div className="flex items-center gap-2">
            {/* Per-job actions */}
            {!isProcessed && (
              <>
                <button
                  onClick={() => handleSkip(current.job_id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm text-[#8B949E] bg-[#242B35] hover:bg-[#2D333B] border border-[#2D333B] rounded-lg transition-all"
                >
                  <SkipForward className="w-4 h-4" />
                  Skip
                </button>
                <button
                  onClick={() => handleEmail(current)}
                  disabled={emailingId === current.job_id}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#7CBAF7] bg-[#7CBAF7]/10 border border-[#7CBAF7]/30 rounded-lg hover:bg-[#7CBAF7]/20 hover:scale-[1.02] transition-all disabled:opacity-60"
                >
                  {emailingId === current.job_id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                  Email Me
                </button>
                <button
                  onClick={() => handleApply(current)}
                  disabled={applyingId === current.job_id}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold gradient-amber text-[#0F1419] rounded-lg hover:scale-[1.02] hover:shadow-[0_4px_20px_rgba(212,168,83,0.3)] transition-all disabled:opacity-60"
                >
                  {applyingId === current.job_id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  Apply
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Email all remaining */}
            {remainingIds.length > 1 && (
              <button
                onClick={handleEmailAll}
                disabled={emailingAll || applyingAll}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#7CBAF7] bg-[#7CBAF7]/10 border border-[#7CBAF7]/30 rounded-lg hover:bg-[#7CBAF7]/20 transition-all disabled:opacity-60"
              >
                {emailingAll ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Mail className="w-4 h-4" />
                )}
                Email All ({remainingIds.length})
              </button>
            )}

            {/* Apply all remaining */}
            {remainingIds.length > 1 && (
              <button
                onClick={handleApplyAll}
                disabled={applyingAll || emailingAll}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#D4A853] bg-[#D4A853]/10 border border-[#D4A853]/30 rounded-lg hover:bg-[#D4A853]/20 transition-all disabled:opacity-60"
              >
                {applyingAll ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle className="w-4 h-4" />
                )}
                Apply All ({remainingIds.length})
              </button>
            )}
          </div>

          {processedCount === total && (
            <button
              onClick={() => {
                onApplied();
                onClose();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold gradient-amber text-[#0F1419] rounded-lg hover:scale-[1.02] transition-all"
            >
              <CheckCircle className="w-4 h-4" />
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
