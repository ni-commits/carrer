import { useEffect, useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import { X, Clock, ExternalLink, FileText, CheckCircle, AlertTriangle, Zap, Mail, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';

interface Application {
  id: number;
  job_id: number;
  status: string;
  cover_letter: string;
  notes: string;
  created_at: string;
  job_title: string;
  job_company: string;
  job_url: string;
}

export default function ApplicationsModal({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: applications, isLoading } = useQuery<Application[]>({
    queryKey: ['applicationsList'],
    queryFn: () => api.applications.list(),
  });

  const [applyingId, setApplyingId] = useState<number | null>(null);
  const [emailingId, setEmailingId] = useState<number | null>(null);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [handleKeyDown]);

  const handleAutoApply = async (app: Application) => {
    setApplyingId(app.id);
    try {
      await api.applications.create(app.job_id, 1, app.cover_letter);
      toast.success(`Queued auto-apply for ${app.job_title}`);
      queryClient.invalidateQueries({ queryKey: ['applicationsList'] });
      queryClient.invalidateQueries({ queryKey: ['applicationStats'] });
    } catch (err: any) {
      console.error('Auto-apply failed:', err);
      toast.error(err?.message || 'Failed to queue auto-apply');
    } finally {
      setApplyingId(null);
    }
  };

  const handleEmailMe = async (app: Application) => {
    setEmailingId(app.id);
    try {
      await api.applications.emailJob(app.job_id, 1, app.cover_letter, user?.email || undefined);
      toast.success(`Email sent for ${app.job_title} at ${app.job_company}`);
      queryClient.invalidateQueries({ queryKey: ['applicationsList'] });
      queryClient.invalidateQueries({ queryKey: ['applicationStats'] });
    } catch (err: any) {
      console.error('Email failed:', err);
      toast.error(err?.message || 'Failed to send email. Check SMTP settings.');
    } finally {
      setEmailingId(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'queued': return <Clock className="w-4 h-4 text-[#8B949E]" />;
      case 'processing': return <Loader2 className="w-4 h-4 text-[#D4A853] animate-spin" />;
      case 'applied':
      case 'submitted': return <CheckCircle className="w-4 h-4 text-[#7CBAF7]" />;
      case 'emailed': return <Mail className="w-4 h-4 text-[#7CBAF7]" />;
      case 'responded': return <CheckCircle className="w-4 h-4 text-[#3FB950]" />;
      case 'rejected': return <AlertTriangle className="w-4 h-4 text-[#F85149]" />;
      default: return <Clock className="w-4 h-4 text-[#8B949E]" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'queued': return 'bg-[#8B949E]/10 text-[#8B949E] border-[#8B949E]/20';
      case 'processing': return 'bg-[#D4A853]/10 text-[#D4A853] border-[#D4A853]/20';
      case 'applied':
      case 'submitted': return 'bg-[#7CBAF7]/10 text-[#7CBAF7] border-[#7CBAF7]/20';
      case 'emailed': return 'bg-[#7CBAF7]/10 text-[#7CBAF7] border-[#7CBAF7]/20';
      case 'responded': return 'bg-[#3FB950]/10 text-[#3FB950] border-[#3FB950]/20';
      case 'rejected': return 'bg-[#F85149]/10 text-[#F85149] border-[#F85149]/20';
      default: return 'bg-[#8B949E]/10 text-[#8B949E] border-[#8B949E]/20';
    }
  };

  // Show action buttons only for statuses that haven't been fully processed
  const canTakeAction = (status: string) => {
    return ['queued', 'scored'].includes(status);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content w-full max-w-[800px] max-h-[85vh] bg-[#161B22] border border-[#2D333B] rounded-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#2D333B] bg-[#1A1F26]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#D4A853]/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-[#D4A853]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#F0F0F0]">My Applications</h2>
              <p className="text-sm text-[#8B949E]">Track your job application statuses</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#8B949E] hover:text-[#F0F0F0] hover:bg-[#242B35] transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex justify-center py-10 text-[#8B949E]">Loading applications...</div>
          ) : applications?.length === 0 ? (
            <div className="text-center py-10 text-[#8B949E]">
              No applications yet. Go select some jobs from the feed!
            </div>
          ) : (
            <div className="space-y-3">
              {applications?.map((app) => (
                <div key={app.id} className="bg-[#1A1F26] border border-[#2D333B] rounded-xl p-5 hover:border-[#D4A853]/50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-base font-semibold text-[#F0F0F0] truncate">{app.job_title}</h3>
                        {app.job_url && (
                          <a href={app.job_url} target="_blank" rel="noopener noreferrer" className="text-[#8B949E] hover:text-[#D4A853] flex-shrink-0">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                      <p className="text-sm text-[#8B949E] mb-3">{app.job_company}</p>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2">
                        {canTakeAction(app.status) ? (
                          <>
                            <button
                              onClick={() => handleAutoApply(app)}
                              disabled={applyingId === app.id}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold gradient-amber text-[#0F1419] rounded-lg hover:scale-[1.02] hover:shadow-[0_4px_20px_rgba(212,168,83,0.3)] transition-all disabled:opacity-60"
                            >
                              {applyingId === app.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Zap className="w-3.5 h-3.5" />
                              )}
                              Auto Apply
                            </button>
                            <button
                              onClick={() => handleEmailMe(app)}
                              disabled={emailingId === app.id}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#7CBAF7] bg-[#7CBAF7]/10 border border-[#7CBAF7]/30 rounded-lg hover:bg-[#7CBAF7]/20 hover:scale-[1.02] transition-all disabled:opacity-60"
                            >
                              {emailingId === app.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Mail className="w-3.5 h-3.5" />
                              )}
                              Mail Me
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-[#8B949E] italic">
                            {app.status === 'emailed' ? 'Recommendation sent to your inbox' :
                             app.status === 'applied' || app.status === 'submitted' ? 'Application submitted' :
                             app.status === 'processing' ? 'Processing...' :
                             app.notes || `Status: ${app.status}`}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full border ${getStatusColor(app.status)} capitalize`}>
                        {getStatusIcon(app.status)}
                        {app.status}
                      </span>
                      {app.created_at && (
                        <span className="text-[11px] text-[#8B949E]">
                          {formatDistanceToNow(new Date(app.created_at), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
