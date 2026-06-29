import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Clock, Calendar as CalendarIcon, CheckCircle2, AlertCircle, ArrowUpRight, Sparkles, X, Check, Plus, Trash2 } from 'lucide-react';
import { Task, CalendarEvent } from '../types';
import { cn } from '../lib/utils';

interface DashboardProps {
  tasks: Task[];
  events: CalendarEvent[];
  userName?: string;
  onAddTask?: (title: string, duration: number, priority: 'low' | 'medium' | 'high') => Promise<void> | void;
  onDeleteTask?: (taskId: string) => Promise<void> | void;
  onCreateTaskClick?: () => void;
}

export function Dashboard({ tasks, events, userName, onAddTask, onDeleteTask, onCreateTaskClick }: DashboardProps) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showOptimizer, setShowOptimizer] = useState(true);

  const [quickTitle, setQuickTitle] = useState('');
  const [quickDuration, setQuickDuration] = useState(30);
  const [quickPriority, setQuickPriority] = useState<'low' | 'medium' | 'high'>('medium');

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    if (onAddTask) {
      onAddTask(quickTitle.trim(), quickDuration, quickPriority);
      setQuickTitle('');
    }
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stats = [
    { label: 'Upcoming Tasks', value: tasks.length, icon: Clock, color: 'text-indigo-400' },
    { label: 'Events Today', value: events.length, icon: CalendarIcon, color: 'text-purple-400' },
    { label: 'Completed Today', value: 8, icon: CheckCircle2, color: 'text-emerald-400' },
    { label: 'Deep Work Time', value: '4.2h', icon: AlertCircle, color: 'text-pink-400' },
  ];

  return (
    <div className="space-y-8">
      {/* Sleek Top Header Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-white/[0.06]">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            Good morning, {userName || 'Alex'}.
          </h2>
          <p className="text-[#A1A1AA] text-sm mt-1">
            {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center bg-[#1F1F23]/60 rounded-full px-4 py-2 gap-2.5 border border-white/[0.06]">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_#10b981] animate-pulse"></div>
            <span className="text-xs font-semibold text-[#D4D4D8] uppercase tracking-wider">AI Autopilot Active</span>
          </div>
          
          <div className="text-right hidden md:block">
            <p className="text-2xl font-mono font-bold text-white tabular-nums tracking-wide">
              {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
          </div>

          {onCreateTaskClick && (
            <button
              onClick={onCreateTaskClick}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.35)] hover:translate-y-[-2px] active:translate-y-[0px] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Task
            </button>
          )}
        </div>
      </div>

      {/* AI Optimizer Suggestion Panel */}
      {showOptimizer && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="stitch-card p-6 flex flex-col md:flex-row items-start md:items-center gap-6 relative overflow-hidden"
        >
          <div className="ai-gradient w-1 absolute left-0 top-0 bottom-0"></div>
          <div className="bg-indigo-500/10 p-4 rounded-xl flex-shrink-0">
            <Sparkles className="w-6 h-6 text-indigo-400 animate-pulse" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-1 flex items-center gap-2 font-mono">
              ◇ AI Optimizer Suggestion
            </h3>
            <p className="text-[#A1A1AA] text-sm leading-relaxed">
              I've found a 2.5 hour gap for Deep Work. Should I block this and reschedule your 10:30 AM check-in?
            </p>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <button className="flex-1 md:flex-initial px-5 py-2.5 rounded-xl bg-white text-black text-xs font-bold transition-all hover:bg-slate-200 hover:scale-[1.02] active:scale-98 cursor-pointer">
              Confirm Optimization
            </button>
            <button 
              onClick={() => setShowOptimizer(false)}
              className="px-5 py-2.5 rounded-xl bg-white/5 text-[#EDEDED] text-xs font-bold border border-white/[0.08] transition-all hover:bg-white/10 active:scale-98 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </motion.div>
      )}

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            whileHover={{ y: -4, transition: { duration: 0.15 } }}
            className="glass-card p-6 group cursor-default"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={cn("p-3 rounded-xl bg-white/5", stat.color)}>
                <stat.icon className="w-5 h-5" />
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#71717A] group-hover:text-white transition-colors" />
            </div>
            <p className="text-[#A1A1AA] text-xs font-bold uppercase tracking-wider">{stat.label}</p>
            <p className="text-3xl font-bold mt-2 tracking-tight text-white">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Main Grid: Left Timeline/Tasks vs Right Focus trends & Priority Stack */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (8-cols width) */}
        <div className="lg:col-span-8 space-y-8">
          <div className="stitch-card flex flex-col overflow-hidden">
            <div className="p-5 border-b border-dashed border-white/10 flex justify-between items-center bg-white/[0.01]">
              <span className="text-base font-semibold tracking-tight text-white flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                Weekly Forecast
              </span>
              <div className="flex gap-1">
                <button className="p-1.5 text-[#71717A] hover:text-white transition-colors cursor-pointer">
                  <span className="sr-only">Previous</span>
                  &larr;
                </button>
                <button className="p-1.5 text-[#71717A] hover:text-white transition-colors cursor-pointer">
                  <span className="sr-only">Next</span>
                  &rarr;
                </button>
              </div>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs text-[#71717A]">
              <div className="hidden md:flex border-r border-dashed border-white/10 pr-4 flex-col gap-10 text-right pt-10 uppercase font-black tracking-widest text-[10px]">
                <div>09:00</div>
                <div>10:00</div>
                <div>11:00</div>
                <div>12:00</div>
                <div>13:00</div>
              </div>
              
              <div className="border-b md:border-b-0 md:border-r border-dashed border-white/10 pb-8 md:pb-16 relative pt-4 px-2 min-h-[160px] md:min-h-[220px]">
                <span className="block text-center font-bold mb-4 text-[#A1A1AA] tracking-widest text-[10px] uppercase">MON 24</span>
                <div className="rounded-xl p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-100 shadow-sm">
                  <span className="font-bold block text-white text-xs">Product Sync</span>
                  <span className="text-[10px] text-[#A1A1AA] block mt-1">09:30 - 10:45</span>
                </div>
              </div>
              
              <div className="border-b md:border-b-0 md:border-r border-dashed border-white/10 pb-8 md:pb-16 relative pt-4 px-2 min-h-[160px] md:min-h-[220px]">
                <span className="block text-center font-bold mb-4 text-[#A1A1AA] tracking-widest text-[10px] uppercase">TUE 25</span>
                <div className="rounded-xl p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-100 shadow-sm">
                  <span className="font-bold block text-white text-xs">[AI] Deep Work</span>
                  <span className="text-[10px] text-[#A1A1AA] block mt-1">11:00 - 13:00</span>
                </div>
              </div>
              
              <div className="relative pt-4 px-2 min-h-[140px] md:min-h-[220px] pb-4 md:pb-0">
                <span className="block text-center font-bold mb-4 text-[#A1A1AA] tracking-widest text-[10px] uppercase">WED 26</span>
                <div className="rounded-xl p-3 bg-pink-500/10 border border-pink-500/20 text-pink-100 shadow-sm">
                  <span className="font-bold block text-white text-xs">Design Review</span>
                  <span className="text-[10px] text-[#A1A1AA] block mt-1">09:00 - 10:00</span>
                </div>
              </div>
            </div>
          </div>

          {/* Upcoming Tasks Section */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold tracking-tight text-white">Upcoming Tasks</h3>
              {onCreateTaskClick && (
                <button
                  onClick={onCreateTaskClick}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.25)] hover:translate-y-[-1px] active:translate-y-[0px] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Task
                </button>
              )}
            </div>

            {/* Inline Quick Add Form */}
            <div className="glass-card p-4 bg-white/[0.01] border border-white/[0.04]">
              <form onSubmit={handleQuickSubmit} className="flex flex-col sm:flex-row gap-3 items-center">
                <div className="relative flex-1 w-full">
                  <input 
                    type="text"
                    placeholder="Create a quick task and press Enter..."
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-500/50 text-white font-medium"
                  />
                </div>
                <div className="flex flex-wrap sm:flex-nowrap gap-2 w-full sm:w-auto shrink-0 justify-stretch sm:justify-end">
                  <select
                    value={quickDuration}
                    onChange={(e) => setQuickDuration(Number(e.target.value))}
                    className="flex-1 sm:flex-none bg-[#18181B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none cursor-pointer focus:border-indigo-500/50"
                  >
                    <option value="15" className="bg-[#18181B]">15m</option>
                    <option value="30" className="bg-[#18181B]">30m</option>
                    <option value="45" className="bg-[#18181B]">45m</option>
                    <option value="60" className="bg-[#18181B]">1h</option>
                    <option value="90" className="bg-[#18181B]">1.5h</option>
                    <option value="120" className="bg-[#18181B]">2h</option>
                  </select>
                  <select
                    value={quickPriority}
                    onChange={(e) => setQuickPriority(e.target.value as any)}
                    className="flex-1 sm:flex-none bg-[#18181B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none cursor-pointer focus:border-indigo-500/50"
                  >
                    <option value="low" className="bg-[#18181B]">Low</option>
                    <option value="medium" className="bg-[#18181B]">Medium</option>
                    <option value="high" className="bg-[#18181B]">High</option>
                  </select>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer hover:translate-y-[-1px] active:translate-y-[0px] shadow"
                  >
                    <Plus className="w-3.5 h-3.5" /> Quick Add
                  </button>
                </div>
              </form>
            </div>

            <div className="space-y-3">
              {tasks.length === 0 ? (
                <div className="text-center py-10 glass-card bg-white/[0.01] border border-white/[0.04]">
                  <p className="text-sm text-[#A1A1AA]">No upcoming tasks. Create one using the form above!</p>
                </div>
              ) : (
                tasks.map((task, i) => (
                  <div 
                    key={task.id}
                    className="glass-card p-5 flex items-center justify-between hover:bg-white/[0.06] transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-1.5 h-10 rounded-full",
                        task.priority === 'high' ? 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.3)]' : task.priority === 'medium' ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.3)]' : 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.3)]'
                      )} />
                      <div>
                        <h4 className="font-semibold text-white group-hover:text-indigo-400 transition-colors">{task.title}</h4>
                        <p className="text-xs text-[#A1A1AA] mt-1 capitalize">{task.duration}m • {task.priority} Priority</p>
                      </div>
                    </div>
                    <div className="text-right flex items-center gap-4">
                      <div className="hidden sm:block">
                        <p className="text-sm font-semibold text-slate-200">10:30 AM</p>
                        <p className="text-[10px] font-bold text-indigo-400 tracking-wider uppercase mt-0.5">Optimized</p>
                      </div>
                      {onDeleteTask && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTask(task.id);
                          }}
                          className="p-1.5 text-[#71717A] hover:text-red-400 transition-all rounded-lg hover:bg-white/5 cursor-pointer sm:opacity-0 group-hover:opacity-100 opacity-100 flex-shrink-0"
                          title="Delete Task"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onDeleteTask) onDeleteTask(task.id);
                        }}
                        className="p-1.5 text-[#71717A] hover:text-emerald-400 transition-all rounded-lg hover:bg-white/5 cursor-pointer"
                        title="Complete Task"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column (4-cols width) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Focus Trends Widget */}
          <div className="stitch-card p-6 flex flex-col justify-between min-h-[220px]">
            <div>
              <h3 className="text-xs font-bold text-[#A1A1AA] uppercase tracking-widest mb-4 font-mono">◇ Focus Trends</h3>
              <div className="flex justify-between items-end mb-6">
                <span className="text-xs text-[#71717A]">Weekly Deep Work Time</span>
                <span className="text-xl font-bold text-white flex items-center gap-1.5">
                  4.2h <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded">+12%</span>
                </span>
              </div>
            </div>
            
            <div className="h-24 flex items-end gap-1.5 px-1 pb-1">
              <div className="flex-1 bg-white/5 h-[40%] rounded-md transition-all hover:bg-white/10" title="Mon: 1.6h"></div>
              <div className="flex-1 bg-white/5 h-[60%] rounded-md transition-all hover:bg-white/10" title="Tue: 2.4h"></div>
              <div className="flex-1 bg-white/5 h-[30%] rounded-md transition-all hover:bg-white/10" title="Wed: 1.2h"></div>
              <div className="flex-1 bg-indigo-500 h-[85%] rounded-md shadow-[0_0_12px_rgba(99,102,241,0.4)]" title="Thu: 3.4h"></div>
              <div className="flex-1 bg-indigo-500 h-[70%] rounded-md shadow-[0_0_12px_rgba(99,102,241,0.4)]" title="Fri: 2.8h"></div>
              <div className="flex-1 bg-indigo-500 h-[95%] rounded-md shadow-[0_0_12px_rgba(99,102,241,0.4)]" title="Sat: 3.8h"></div>
              <div className="flex-1 bg-white/10 h-[50%] rounded-md transition-all" title="Sun: 2h"></div>
            </div>
          </div>

          {/* Priority Stack Widget */}
          <div className="stitch-card p-6 flex flex-col justify-between min-h-[220px]">
            <div>
              <h3 className="text-xs font-bold text-[#A1A1AA] uppercase tracking-widest mb-4 font-mono">◇ Priority Stack</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-xs bg-white/[0.02] p-3 rounded-xl border border-white/[0.04] hover:bg-white/5 transition-colors cursor-pointer">
                  <div className="w-1.5 h-1.5 rounded-full bg-red-400"></div>
                  <span className="text-slate-200 font-medium">Finalize investor pitch deck</span>
                </div>
                <div className="flex items-center gap-3 text-xs bg-white/[0.02] p-3 rounded-xl border border-white/[0.04] hover:bg-white/5 transition-colors cursor-pointer">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400"></div>
                  <span className="text-slate-200 font-medium">Hire Senior Product Designer</span>
                </div>
                <div className="flex items-center gap-3 text-xs bg-white/[0.02] p-3 rounded-xl border border-white/[0.04] hover:bg-white/5 transition-colors cursor-pointer">
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-400"></div>
                  <span className="text-slate-200 font-medium">Review API documentation</span>
                </div>
              </div>
            </div>
            
            <button className="mt-4 w-full py-2.5 bg-white/5 rounded-xl border border-white/[0.06] text-[10px] font-bold uppercase tracking-widest hover:bg-white/10 transition-colors text-white mt-auto cursor-pointer">
              Open All Tasks
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

