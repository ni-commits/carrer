import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import Lenis from 'lenis';
import Navigation from '@/components/Navigation';
import Hero from '@/sections/Hero';
import JobFeed from '@/sections/JobFeed';
import MatchAnalytics from '@/sections/MatchAnalytics';
import AIChat from '@/sections/AIChat';
import AutoApplier from '@/sections/AutoApplier';
import AdminPanel from '@/sections/AdminPanel';
import Footer from '@/sections/Footer';
import { useAuth } from '@/hooks/useAuth';

export default function Home() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, isLoading, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, [isAuthenticated]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0F1419] flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 border-4 border-[#D4A853] border-t-transparent rounded-full animate-spin" />
        <span className="text-[#8B949E] text-sm tracking-wide font-mono-data">Loading workspace...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F1419]">
      <Navigation />
      <main>
        <Hero />
        <JobFeed />
        <MatchAnalytics />
        <AIChat />
        <AutoApplier />
        {user?.role === 'admin' && <AdminPanel />}
      </main>
      <Footer />
    </div>
  );
}
