import { useState, useEffect } from 'react';
import { Menu, X, Zap, LogOut, Shield, LayoutGrid } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';

const baseLinks = [
  { label: 'Dashboard', href: '#hero' },
  { label: 'Job Feed', href: '#jobs' },
  { label: 'Matches', href: '#analytics' },
  { label: 'AI Chat', href: '#chat' },
  { label: 'Auto-Apply', href: '#applier' },
];

export default function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();

  const navLinks = [...baseLinks];
  if (user?.role === 'admin') {
    navLinks.push({ label: 'Admin Panel', href: '#admin' });
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (href: string) => {
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      setMobileOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 h-16 flex items-center transition-all duration-300 ${
        scrolled
          ? 'bg-[#0F1419]/90 backdrop-blur-xl border-b border-[#2D333B]'
          : 'bg-transparent'
      }`}
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg gradient-amber flex items-center justify-center">
            <span className="text-[#0F1419] font-bold text-sm">CN</span>
          </div>
          <span className="text-[#F0F0F0] font-semibold text-base tracking-tight">
            Career Nexus
          </span>
        </div>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <button
              key={link.label}
              onClick={() => scrollTo(link.href)}
              className="px-4 py-2 text-sm font-accent italic text-[#8B949E] hover:text-[#F0F0F0] transition-colors duration-200"
            >
              {link.label}
            </button>
          ))}
        </div>

        {/* Right side */}
        <div className="hidden md:flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs text-[#8B949E]">
            <span className="w-2 h-2 rounded-full bg-[#3FB950] pulse-dot" />
            <span className="font-mono-data">All Systems Online</span>
          </div>

          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center justify-center rounded-full hover:scale-105 active:scale-95 transition-all outline-none">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name || 'User'}
                      className="w-8 h-8 rounded-full border border-[#2D333B] object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#1A1F26] border border-[#2D333B] flex items-center justify-center">
                      <Zap className="w-4 h-4 text-[#D4A853]" />
                    </div>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56 bg-[#161B22]/95 border-[#2D333B] text-[#F0F0F0] rounded-lg mt-1 p-1 shadow-2xl backdrop-blur-xl">
                <DropdownMenuLabel className="px-2.5 py-2">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-sm text-[#F0F0F0] truncate">{user.name}</span>
                      <Badge variant="outline" className={`text-[9px] px-1.5 py-0.25 capitalize border ${
                        user.role === 'admin' 
                          ? 'border-[#D4A853]/40 bg-[#D4A853]/10 text-[#D4A853]' 
                          : 'border-[#7CBAF7]/40 bg-[#7CBAF7]/10 text-[#7CBAF7]'
                      }`}>
                        {user.role === 'admin' ? 'Admin' : 'Seeker'}
                      </Badge>
                    </div>
                    <span className="text-xs text-[#8B949E] truncate font-mono-data">{user.email}</span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#2D333B] my-1" />
                
                {user.role === 'admin' && (
                  <DropdownMenuItem 
                    onClick={() => scrollTo('#admin')}
                    className="flex items-center gap-2 px-2.5 py-2 text-xs text-[#8B949E] hover:text-[#F0F0F0] focus:bg-[#1A212D] focus:text-[#F0F0F0] cursor-pointer rounded transition-colors"
                  >
                    <Shield className="w-3.5 h-3.5 text-[#D4A853]" />
                    Admin Control Center
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem 
                  onClick={() => scrollTo('#hero')}
                  className="flex items-center gap-2 px-2.5 py-2 text-xs text-[#8B949E] hover:text-[#F0F0F0] focus:bg-[#1A212D] focus:text-[#F0F0F0] cursor-pointer rounded transition-colors"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-[#8B949E]" />
                  Dashboard Overview
                </DropdownMenuItem>

                <DropdownMenuSeparator className="bg-[#2D333B] my-1" />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-2.5 py-2 text-xs text-[#F85149] hover:text-[#FF6B6B] focus:bg-[#F85149]/10 focus:text-[#FF6B6B] cursor-pointer rounded transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Log Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden text-[#F0F0F0] p-2"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="absolute top-16 left-0 right-0 bg-[#0F1419]/95 backdrop-blur-xl border-b border-[#2D333B] md:hidden">
          <div className="px-6 py-4 flex flex-col gap-2">
            {navLinks.map((link) => (
              <button
                key={link.label}
                onClick={() => scrollTo(link.href)}
                className="py-3 text-sm font-accent italic text-[#8B949E] hover:text-[#F0F0F0] transition-colors text-left"
              >
                {link.label}
              </button>
            ))}
            
            {user && (
              <>
                <div className="border-t border-[#2D333B] my-2 pt-2 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-[#F0F0F0]">{user.name}</span>
                    <span className="text-xs text-[#8B949E] font-mono-data">{user.email}</span>
                  </div>
                  <Badge variant="outline" className={`text-[10px] uppercase border ${
                    user.role === 'admin' 
                      ? 'border-[#D4A853]/40 bg-[#D4A853]/10 text-[#D4A853]' 
                      : 'border-[#7CBAF7]/40 bg-[#7CBAF7]/10 text-[#7CBAF7]'
                  }`}>
                    {user.role}
                  </Badge>
                </div>
                <button
                  onClick={handleLogout}
                  className="py-3 text-sm font-semibold text-[#F85149] hover:text-[#FF6B6B] transition-colors text-left flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Log Out
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
