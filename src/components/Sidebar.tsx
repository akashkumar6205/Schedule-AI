import React from 'react';
import { LayoutDashboard, CheckSquare, Settings, LogOut, Sparkles, Sun, Moon, User } from 'lucide-react';
import { cn } from '../lib/utils';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ activeTab, setActiveTab, theme, toggleTheme, isOpen = false, onClose }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'ai', label: 'AI Assistant', icon: Sparkles },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 border-r border-white/[0.06] flex flex-col bg-[#0E0E10] transition-transform duration-300 md:relative md:translate-x-0 md:h-screen md:sticky md:top-0",
        isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        <div className="p-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg ai-gradient flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-white">ScheduleAI</span>
          </div>

          {/* Close button on mobile sidebar */}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 md:hidden rounded-lg bg-white/5 hover:bg-white/10 text-[#71717A] hover:text-white transition-all cursor-pointer"
            >
              <Moon className="w-4 h-4 hidden" /> {/* dummy for import safety */}
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                if (onClose) onClose();
              }}
              className={cn(
                "sidebar-item px-3 py-2.5 rounded-xl flex items-center gap-3 cursor-pointer w-full text-left transition-all duration-200",
                activeTab === item.id 
                  ? "bg-white/10 text-white shadow-sm font-medium" 
                  : "text-[#A1A1AA] hover:text-white hover:bg-white/5"
              )}
            >
              <item.icon className="w-4 h-4 opacity-70" />
              <span className="text-sm">{item.label}</span>
            </button>
          ))}
        </nav>

      <div className="p-4 mt-auto flex flex-col gap-4 border-t border-white/[0.06]">
        <div className="glass-card p-4">
          <p className="text-[10px] text-[#A1A1AA] mb-2 font-bold tracking-widest uppercase">DAILY QUOTA</p>
          <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-500 w-[72%] rounded-full shadow-[0_0_8px_rgba(99,102,241,0.5)]"></div>
          </div>
          <p className="text-[11px] mt-2 text-[#A1A1AA]">72% of daily tasks resolved</p>
        </div>

        {/* Dynamic Dark/Light Mode Switcher */}
        <div className="flex items-center justify-between px-3 py-2 bg-white/5 rounded-xl border border-white/[0.04]">
          <div className="flex items-center gap-2">
            {theme === 'dark' ? (
              <Moon className="w-4 h-4 text-indigo-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500 animate-spin-slow" />
            )}
            <span className="text-xs text-[#A1A1AA] font-semibold">
              {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </span>
          </div>
          <button 
            onClick={toggleTheme}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-all text-white flex items-center justify-center cursor-pointer"
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-indigo-400" />
            )}
          </button>
        </div>

        <button className="flex items-center gap-3 px-3 py-2 w-full text-[#A1A1AA] hover:text-red-400 transition-colors text-sm rounded-lg hover:bg-red-500/5">
          <LogOut className="w-4 h-4 opacity-70" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </aside>
    </>
  );
}

