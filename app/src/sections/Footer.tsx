import { Github, BookOpen, Code, HelpCircle } from 'lucide-react';

const navLinks = [
  { label: 'GitHub', href: '#', icon: Github },
  { label: 'Documentation', href: '#', icon: BookOpen },
  { label: 'API', href: '#', icon: Code },
  { label: 'Support', href: '#', icon: HelpCircle },
];

export default function Footer() {
  return (
    <footer className="bg-[#0A0E13] border-t border-[#2D333B]">
      <div className="max-w-[1440px] mx-auto px-6 py-12">
        {/* Top Row */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg gradient-amber flex items-center justify-center">
              <span className="text-[#0F1419] font-bold text-sm">CN</span>
            </div>
            <span className="text-[#F0F0F0] font-semibold text-base">Career Nexus</span>
          </div>

          {/* Nav Links */}
          <div className="flex items-center gap-6">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="flex items-center gap-2 text-sm text-[#8B949E] hover:text-[#F0F0F0] transition-colors"
              >
                <link.icon className="w-4 h-4" />
                {link.label}
              </a>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-[#2D333B] pt-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-[#8B949E]">
              &copy; 2026 Career Nexus. All rights reserved.
            </p>
            <p className="text-xs text-[#8B949E]">
              Powered by 10+ open-source projects
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
