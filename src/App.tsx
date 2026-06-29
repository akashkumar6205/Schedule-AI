import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { ProfileTab } from './components/ProfileTab';
import { Task, CalendarEvent, UserProfile } from './types';
import { Toaster, toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Plus, X, Trash2, Calendar as CalendarIcon, Clock, Send, LogOut, CheckCircle, Info, Menu, Sun, Moon } from 'lucide-react';
import { cn } from './lib/utils';
import { 
  initAuth, 
  googleSignIn, 
  logout, 
  getAccessToken, 
  db 
} from './lib/firebase';
import { type User } from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  deleteDoc, 
  doc,
  updateDoc,
  getDoc,
  setDoc
} from 'firebase/firestore';

const MOCK_TASKS: Task[] = [
  { id: '1', userId: '1', title: 'Review marketing proposal', duration: 45, priority: 'high', status: 'scheduled', createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString() },
  { id: '2', userId: '1', title: 'Prepare for quarterly sync', duration: 90, priority: 'medium', status: 'scheduled', createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString() },
  { id: '3', userId: '1', title: 'Email follow-ups', duration: 30, priority: 'low', status: 'todo', createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString() },
  { id: '4', userId: '1', title: 'Research competitors', duration: 60, priority: 'medium', status: 'todo', createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString() },
];

const MOCK_EVENTS: CalendarEvent[] = [
  { id: 'e1', summary: 'Standup Meeting', start: new Date().toISOString(), end: new Date(Date.now() + 30 * 60 * 1000).toISOString() },
  { id: 'e2', summary: 'Product Review', start: new Date(Date.now() + 2 * 3600 * 1000).toISOString(), end: new Date(Date.now() + 3 * 3600 * 1000).toISOString(), description: 'Reviewing the new dashboard designs' },
  { id: 'e3', summary: 'Client Lunch', start: new Date(Date.now() + 4 * 3600 * 1000).toISOString(), end: new Date(Date.now() + 5 * 3600 * 1000).toISOString() },
];

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
    }
    return 'dark';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
      root.classList.remove('light');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [tasks, setTasks] = useState<Task[]>(MOCK_TASKS);
  const [events, setEvents] = useState<CalendarEvent[]>(MOCK_EVENTS);
  const [isLoading, setIsLoading] = useState(true);

  // Profile states
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  // Custom confirmation modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void | Promise<void>;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Auth states
  const [user, setUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [needsGoogleAuth, setNeedsGoogleAuth] = useState(true);

  // Chatbot states
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      sender: 'ai',
      text: "Hello! I am ScheduleAI scheduling engine. How can I help you optimize your workload, protect your focus time, or review your Google Calendar today?",
    }
  ]);
  const [currentChatInput, setCurrentChatInput] = useState('');
  const [isChatSending, setIsChatSending] = useState(false);

  // Task Modal states
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDuration, setNewTaskDuration] = useState('30');
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');

  // Trigger Google Calendar sync, tasks, & profile from Firestore
  useEffect(() => {
    const unsubscribe = initAuth(
      async (currentUser, token) => {
        setUser(currentUser);
        setGoogleToken(token);
        setNeedsGoogleAuth(false);
        await fetchCalendarEvents(token);
        await fetchTasksFromFirestore(currentUser.uid);
        await fetchProfileFromFirestore(currentUser.uid);
        setIsLoading(false);
      },
      () => {
        setUser(null);
        setGoogleToken(null);
        setNeedsGoogleAuth(true);
        setTasks(MOCK_TASKS);
        setEvents(MOCK_EVENTS);
        setProfile(null);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Load sandbox profile when not logged in
  useEffect(() => {
    if (!user) {
      const localProf = localStorage.getItem('guest_profile');
      if (localProf) {
        try {
          setProfile(JSON.parse(localProf));
        } catch (_) {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
    }
  }, [user]);

  const fetchCalendarEvents = async (token: string) => {
    try {
      const timeMin = new Date().toISOString();
      const timeMax = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) {
        let errMsg = 'Failed to fetch calendar events';
        try {
          const errData = await res.json();
          if (errData?.error?.message) {
            errMsg = `Calendar API Error: ${errData.error.message}`;
          }
        } catch (_) {}

        if (res.status === 401) {
          setNeedsGoogleAuth(true);
          setGoogleToken(null);
        }
        throw new Error(errMsg);
      }
      const data = await res.json();
      
      const googleEvents: CalendarEvent[] = (data.items || []).map((item: any) => ({
        id: item.id,
        summary: item.summary || 'Untitled Event',
        description: item.description || '',
        start: item.start?.dateTime || item.start?.date || new Date().toISOString(),
        end: item.end?.dateTime || item.end?.date || new Date().toISOString(),
        isAllDay: !item.start?.dateTime,
      }));
      
      setEvents(googleEvents);
    } catch (err: any) {
      console.error('Error fetching calendar events:', err);
      toast.error(err.message || 'Failed to fetch calendar events');
    }
  };

  const fetchTasksFromFirestore = async (userId: string) => {
    try {
      const q = query(collection(db, 'tasks'), where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      const fetchedTasks: Task[] = [];
      querySnapshot.forEach((docSnap) => {
        fetchedTasks.push({ id: docSnap.id, ...docSnap.data() } as Task);
      });

      if (fetchedTasks.length === 0) {
        // Seed database with mock tasks for new user
        const seeded: Task[] = [];
        for (const t of MOCK_TASKS) {
          const { id, ...rest } = t;
          const docRef = await addDoc(collection(db, 'tasks'), {
            ...rest,
            userId,
          });
          seeded.push({ id: docRef.id, ...rest, userId });
        }
        setTasks(seeded);
      } else {
        setTasks(fetchedTasks);
      }
    } catch (err) {
      console.error('Error fetching tasks from Firestore:', err);
    }
  };

  const fetchProfileFromFirestore = async (userId: string) => {
    setIsLoadingProfile(true);
    try {
      const docRef = doc(db, 'profiles', userId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setProfile(docSnap.data() as UserProfile);
      } else {
        setProfile(null);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const handleSaveProfile = async (profileData: any) => {
    try {
      if (user) {
        const docRef = doc(db, 'profiles', user.uid);
        const fullProfile: UserProfile = {
          uid: user.uid,
          email: profileData.email,
          firstName: profileData.firstName,
          middleName: profileData.middleName,
          lastName: profileData.lastName,
          userId: profileData.userId,
          displayName: profileData.displayName,
          preferences: profile?.preferences || {
            workStart: '09:00',
            workEnd: '17:00',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            focusMode: true,
          },
        };
        await setDoc(docRef, fullProfile);
        setProfile(fullProfile);
        toast.success('Profile saved to cloud!');
      } else {
        const fullProfile: UserProfile = {
          uid: 'guest',
          email: profileData.email,
          firstName: profileData.firstName,
          middleName: profileData.middleName,
          lastName: profileData.lastName,
          userId: profileData.userId,
          displayName: profileData.displayName,
          preferences: profile?.preferences || {
            workStart: '09:00',
            workEnd: '17:00',
            timezone: 'UTC',
            focusMode: true,
          },
        };
        localStorage.setItem('guest_profile', JSON.stringify(fullProfile));
        setProfile(fullProfile);
        toast.success('Local sandbox profile updated!');
      }
    } catch (err: any) {
      console.error('Error saving profile:', err);
      toast.error('Failed to save profile: ' + (err.message || err));
      throw err;
    }
  };

  const handleLogin = async () => {
    setIsLoading(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setGoogleToken(result.accessToken);
        setNeedsGoogleAuth(false);
        toast.success('Successfully connected Google Calendar!');
        await fetchCalendarEvents(result.accessToken);
        await fetchTasksFromFirestore(result.user.uid);
        await fetchProfileFromFirestore(result.user.uid);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(`Google authorization failed: ${err.message || err}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setUser(null);
      setGoogleToken(null);
      setNeedsGoogleAuth(true);
      setTasks(MOCK_TASKS);
      setEvents(MOCK_EVENTS);
      setProfile(null);
      toast.success('Signed out.');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Google Calendar mutation operations (requiring explicit user confirmation dialogs)
  const handleAddCalendarEvent = async (summary: string, startIso: string, durationMinutes: number, description?: string) => {
    if (!googleToken) {
      toast.error('Please authorize Google Calendar first.');
      return;
    }

    const start = new Date(startIso);
    const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

    setConfirmModal({
      isOpen: true,
      title: 'Schedule Event',
      message: `Do you want to create the event "${summary}" from ${start.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} to ${end.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} on your live Google Calendar?`,
      onConfirm: async () => {
        try {
          const res = await fetch(
            'https://www.googleapis.com/calendar/v3/calendars/primary/events',
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${googleToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                summary,
                description,
                start: { dateTime: start.toISOString() },
                end: { dateTime: end.toISOString() },
              }),
            }
          );

          if (!res.ok) {
            throw new Error('Failed to insert event into Google Calendar');
          }

          toast.success(`Successfully scheduled "${summary}"!`);
          await fetchCalendarEvents(googleToken);
        } catch (err: any) {
          console.error(err);
          toast.error(`Failed to create calendar event: ${err.message}`);
        }
      }
    });
  };

  const handleDeleteCalendarEvent = async (eventId: string) => {
    if (!googleToken) return;

    const eventToDelete = events.find(e => e.id === eventId);
    setConfirmModal({
      isOpen: true,
      title: 'Delete Calendar Event',
      message: `Are you sure you want to delete the event "${eventToDelete?.summary || 'this event'}" from your Google Calendar? This cannot be undone.`,
      onConfirm: async () => {
        try {
          const res = await fetch(
            `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
            {
              method: 'DELETE',
              headers: {
                Authorization: `Bearer ${googleToken}`,
              },
            }
          );

          if (!res.ok) {
            throw new Error('Failed to delete event from Google Calendar');
          }

          toast.success('Event successfully deleted.');
          await fetchCalendarEvents(googleToken);
        } catch (err: any) {
          console.error(err);
          toast.error(`Deletion failed: ${err.message}`);
        }
      }
    });
  };

  const handleAddTaskDirect = async (title: string, duration: number, priority: 'low' | 'medium' | 'high') => {
    if (!title.trim()) {
      toast.error('Task title is required.');
      return;
    }

    const newTaskData = {
      userId: user?.uid || '1',
      title: title.trim(),
      duration: duration,
      priority: priority,
      status: 'todo' as const,
      createdAt: new Date().toISOString(),
    };

    try {
      if (user) {
        const docRef = await addDoc(collection(db, 'tasks'), newTaskData);
        setTasks((prev) => [...prev, { id: docRef.id, ...newTaskData }]);
      } else {
        const mockNewTask: Task = {
          id: Date.now().toString(),
          ...newTaskData,
        };
        setTasks((prev) => [...prev, mockNewTask]);
      }
      toast.success('Task created successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save task.');
    }
  };

  // Task creation
  const handleCreateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) {
      toast.error('Task title is required.');
      return;
    }
    await handleAddTaskDirect(newTaskTitle, parseInt(newTaskDuration, 10), newTaskPriority);
    setIsTaskModalOpen(false);
    setNewTaskTitle('');
  };

  // Task deletion
  const handleDeleteTask = async (taskId: string) => {
    const taskToDelete = tasks.find(t => t.id === taskId);
    setConfirmModal({
      isOpen: true,
      title: 'Delete Task',
      message: `Are you sure you want to delete the task "${taskToDelete?.title || 'this task'}"?`,
      onConfirm: async () => {
        try {
          if (user) {
            await deleteDoc(doc(db, 'tasks', taskId));
          }
          setTasks((prev) => prev.filter((t) => t.id !== taskId));
          toast.success('Task deleted.');
        } catch (err) {
          console.error(err);
          toast.error('Failed to delete task.');
        }
      }
    });
  };

  // Interactive AI Assistant Chat submission
  const handleSendChat = async () => {
    if (!currentChatInput.trim() || isChatSending) return;

    const userMsg = currentChatInput.trim();
    setCurrentChatInput('');

    const newMsgs = [
      ...chatMessages,
      { id: Date.now().toString(), sender: 'user' as const, text: userMsg }
    ];
    setChatMessages(newMsgs);
    setIsChatSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          tasks,
          calendarEvents: events,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });

      if (!res.ok) {
        throw new Error('Chat service error');
      }

      const data = await res.json();
      setChatMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), sender: 'ai' as const, text: data.text }
      ]);
    } catch (err) {
      console.error(err);
      setChatMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), sender: 'ai' as const, text: "I'm having trouble connecting to the optimization engine right now. Please try again in a moment." }
      ]);
    } finally {
      setIsChatSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#09090B]">
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="w-12 h-12 bg-indigo-600 rounded-2xl shadow-[0_0_30px_rgba(99,102,241,0.5)]"
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#09090B] text-[#EDEDED] overflow-hidden">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        theme={theme} 
        toggleTheme={toggleTheme} 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      
      <main className="flex-1 overflow-y-auto h-screen relative">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between p-4 border-b border-white/[0.06] bg-[#0E0E10] sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg bg-white/5 hover:bg-white/10 text-white cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-indigo-600 flex items-center justify-center font-bold text-white text-xs">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-sm font-semibold text-white">ScheduleAI</span>
            </div>
          </div>
          {/* Theme toggler on mobile header */}
          <button 
            onClick={toggleTheme}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-all text-white flex items-center justify-center cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-400" />
            )}
          </button>
        </div>

        {/* Background ambient lighting */}
        <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] bg-blue-600/10 rounded-full blur-[130px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] bg-indigo-600/10 rounded-full blur-[130px] pointer-events-none" />

        <div className="max-w-7xl mx-auto p-4 sm:p-8 relative z-10">
          


          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {activeTab === 'dashboard' && (
                <Dashboard 
                  tasks={tasks} 
                  events={events} 
                  userName={user?.displayName || undefined} 
                  onAddTask={handleAddTaskDirect}
                  onDeleteTask={handleDeleteTask}
                  onCreateTaskClick={() => setIsTaskModalOpen(true)}
                />
              )}
              
              {activeTab === 'tasks' && (
                <div className="space-y-8">
                  <div className="flex justify-between items-center">
                    <div>
                      <h2 className="text-3xl font-bold tracking-tight text-white">Tasks Pipeline</h2>
                      <p className="text-[#A1A1AA] text-sm mt-1">Manage and estimate work chunks to allocate focus hours.</p>
                    </div>
                    <button 
                      onClick={() => setIsTaskModalOpen(true)}
                      className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.3)] hover:translate-y-[-1px] active:translate-y-[0px] flex items-center gap-2 text-sm text-white"
                    >
                      <Plus className="w-4 h-4" />
                      Create New Task
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {tasks.map((task, idx) => (
                      <motion.div 
                        key={task.id || idx} 
                        whileHover={{ y: -4 }}
                        className="glass-card p-6 flex flex-col justify-between min-h-[180px] group relative overflow-hidden"
                      >
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-white/[0.04] group-hover:bg-indigo-500/80 transition-colors" />
                        
                        <div>
                          <div className="flex justify-between items-start gap-4 mb-3">
                            <span className={cn(
                              "px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border",
                              task.priority === 'high' 
                                ? 'bg-red-500/10 text-red-400 border-red-500/10' 
                                : task.priority === 'medium' 
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/10' 
                                : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/10'
                            )}>
                              {task.priority} Priority
                            </span>
                            
                            <button
                              onClick={() => handleDeleteTask(task.id)}
                              className="text-[#71717A] hover:text-red-400 p-1 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                              title="Delete Task"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <h3 className="text-lg font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-2 pr-4">{task.title}</h3>
                        </div>

                        <div className="flex items-center gap-2 text-[#A1A1AA] text-xs font-semibold mt-4 border-t border-white/[0.04] pt-3">
                          <Clock className="w-4 h-4 text-[#71717A]" />
                          <span>Estimated {task.duration}m</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'ai' && (
                <div className="max-w-4xl mx-auto h-[80vh]">
                  <div className="glass-card h-full flex flex-col overflow-hidden">
                    <div className="p-6 border-b border-white/[0.06] flex items-center justify-between bg-white/[0.01]">
                      <div className="flex items-center gap-4">
                        <div className="w-11 h-11 bg-indigo-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.3)]">
                          <Sparkles className="w-5 h-5 text-white animate-pulse" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold tracking-tight text-white">AI Scheduling Engine</h3>
                          <div className="flex items-center gap-2 mt-0.5">
                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                            <p className="text-[10px] font-bold text-[#A1A1AA] uppercase tracking-widest">Real-time schedule advisor online</p>
                          </div>
                        </div>
                      </div>
                      <button 
                        onClick={() => setChatMessages([
                          {
                            id: 'init',
                            sender: 'ai',
                            text: "Hello! I am ScheduleAI scheduling engine. How can I help you optimize your workload, protect your focus time, or review your Google Calendar today?",
                          }
                        ])}
                        className="text-xs font-bold text-[#A1A1AA] hover:text-white px-3.5 py-2 rounded-xl bg-white/5 border border-white/[0.06] transition-all"
                      >
                        Reset Chat
                      </button>
                    </div>
                    
                    {/* Chat view agenda list */}
                    <div className="flex-1 p-6 space-y-6 overflow-y-auto custom-scrollbar">
                      {chatMessages.map((msg) => (
                        <div key={msg.id} className={cn("flex gap-4", msg.sender === 'user' ? 'justify-end' : 'justify-start')}>
                          {msg.sender === 'ai' && (
                            <div className="w-9 h-9 bg-indigo-600/20 border border-indigo-500/30 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                              <Sparkles className="w-4 h-4 text-indigo-400" />
                            </div>
                          )}
                          <div className={cn(
                            "rounded-2xl px-5 py-3.5 max-w-[70%] text-sm leading-relaxed shadow-sm border",
                            msg.sender === 'user' 
                              ? 'bg-indigo-600 border-indigo-500 text-white rounded-tr-none' 
                              : 'bg-white/5 border-white/[0.06] text-[#EDEDED] rounded-tl-none'
                          )}>
                            {msg.text}
                          </div>
                        </div>
                      ))}
                      {isChatSending && (
                        <div className="flex gap-4 justify-start">
                          <div className="w-9 h-9 bg-indigo-600/20 border border-indigo-500/30 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                            <Sparkles className="w-4 h-4 text-indigo-400 animate-spin" />
                          </div>
                          <div className="bg-white/5 border border-white/[0.06] rounded-2xl rounded-tl-none px-5 py-3.5 text-sm text-[#A1A1AA] flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-[#A1A1AA] rounded-full animate-bounce"></span>
                            <span className="w-1.5 h-1.5 bg-[#A1A1AA] rounded-full animate-bounce delay-150"></span>
                            <span className="w-1.5 h-1.5 bg-[#A1A1AA] rounded-full animate-bounce delay-300"></span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-6 bg-black/20 border-t border-white/[0.04]">
                      <div className="relative">
                        <input 
                          type="text" 
                          placeholder="Ask AI to review calendar, suggest gaps or protect deep work slots..." 
                          value={currentChatInput}
                          onChange={(e) => setCurrentChatInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleSendChat();
                            }
                          }}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 pr-24 outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 transition-all text-sm font-medium text-white"
                        />
                        <button 
                          onClick={handleSendChat}
                          className="absolute right-2.5 top-2.5 bottom-2.5 px-5 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold transition-all shadow-md active:scale-95 text-xs text-white flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Send
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="max-w-2xl mx-auto space-y-6">
                  <div className="glass-card p-6 border border-white/[0.06]">
                    <h3 className="text-xl font-bold text-white tracking-tight mb-4 flex items-center gap-2">
                      Account & Integrations
                    </h3>
                    
                    {user ? (
                      <div className="space-y-4">
                        <div className="flex items-center gap-4 bg-white/[0.02] p-4 rounded-xl border border-white/[0.04]">
                          {user.photoURL ? (
                            <img src={user.photoURL} alt="Profile" className="w-12 h-12 rounded-full referrerPolicy='no-referrer'" />
                          ) : (
                            <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center font-bold text-white text-lg">
                              {user.displayName?.charAt(0) || user.email?.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-white">{user.displayName || 'Active Account'}</p>
                            <p className="text-xs text-[#A1A1AA]">{user.email}</p>
                          </div>
                        </div>
                        <button
                          onClick={handleLogout}
                          className="px-5 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold rounded-xl text-xs transition-colors flex items-center gap-2"
                        >
                          <LogOut className="w-4 h-4" />
                          Disconnect Account
                        </button>
                      </div>
                    ) : (
                      <div className="text-center py-6 flex flex-col items-center justify-center">
                        <Info className="w-10 h-10 text-[#71717A] mb-3" />
                        <p className="text-sm text-[#A1A1AA] mb-4">No account connected. Run in sandbox mode.</p>
                        <button
                          onClick={handleLogin}
                          className="px-6 py-3 bg-white text-slate-950 font-bold rounded-xl text-xs hover:scale-105 active:scale-95 transition-all shadow"
                        >
                          Authorize with Google
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="glass-card p-6 border border-white/[0.06] space-y-4">
                    <h3 className="text-lg font-bold text-white tracking-tight">System Configuration</h3>
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.04]">
                      <span className="text-xs text-[#A1A1AA] font-semibold uppercase tracking-wider">Default Work Start</span>
                      <span className="text-sm text-white font-mono">09:00 AM</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/[0.04]">
                      <span className="text-xs text-[#A1A1AA] font-semibold uppercase tracking-wider">Default Work End</span>
                      <span className="text-sm text-white font-mono">05:00 PM</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-xs text-[#A1A1AA] font-semibold uppercase tracking-wider">Focus Target</span>
                      <span className="text-sm text-white">4 Hours / Day</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'profile' && (
                <ProfileTab 
                  user={user}
                  profile={profile}
                  onSaveProfile={handleSaveProfile}
                  isLoadingProfile={isLoadingProfile}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Task Creation Modal */}
      <AnimatePresence>
        {isTaskModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-card w-full max-w-md p-6 border border-white/[0.1] relative"
            >
              <button 
                onClick={() => setIsTaskModalOpen(false)}
                className="absolute right-4 top-4 text-[#71717A] hover:text-white p-1 rounded-lg hover:bg-white/5 transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-6">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-indigo-400" /> Create Task Chunk
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-1">Add details to insert a new focus task in the scheduling queue.</p>
              </div>

              <form onSubmit={handleCreateTaskSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#A1A1AA] uppercase tracking-wider">Task Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Design draft for marketing landing page"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 transition-all text-white font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#A1A1AA] uppercase tracking-wider">Estimated Duration</label>
                  <select
                    value={newTaskDuration}
                    onChange={(e) => setNewTaskDuration(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 transition-all text-white font-medium"
                  >
                    <option value="15" className="bg-[#18181B] text-white">15 minutes</option>
                    <option value="30" className="bg-[#18181B] text-white">30 minutes</option>
                    <option value="45" className="bg-[#18181B] text-white">45 minutes</option>
                    <option value="60" className="bg-[#18181B] text-white">1 hour</option>
                    <option value="90" className="bg-[#18181B] text-white">1.5 hours</option>
                    <option value="120" className="bg-[#18181B] text-white">2 hours</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#A1A1AA] uppercase tracking-wider">Priority Rank</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['low', 'medium', 'high'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setNewTaskPriority(lvl)}
                        className={cn(
                          "py-2 px-3 text-xs font-bold uppercase rounded-lg border transition-all",
                          newTaskPriority === lvl
                            ? lvl === 'high'
                              ? 'bg-red-500/20 text-red-400 border-red-500/30 font-black'
                              : lvl === 'medium'
                              ? 'bg-amber-500/20 text-amber-400 border-amber-500/30 font-black'
                              : 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30 font-black'
                            : 'bg-[#1F1F23]/40 border-white/[0.04] text-[#71717A] hover:bg-white/5'
                        )}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-sm transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)] mt-6"
                >
                  Create Task
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Confirmation Modal */}
      <AnimatePresence>
        {confirmModal.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card w-full max-w-md p-6 relative overflow-hidden bg-zinc-950/90 border border-white/10 shadow-2xl"
            >
              <div className="absolute right-4 top-4">
                <button
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#71717A] hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-start gap-4 mt-2">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
                  <Info className="w-5 h-5 text-red-400" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-white mb-1">{confirmModal.title}</h3>
                  <p className="text-sm text-[#A1A1AA] leading-relaxed">{confirmModal.message}</p>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    const onConfirm = confirmModal.onConfirm;
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                    await onConfirm();
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition-all shadow-[0_2px_8px_rgba(239,68,68,0.2)] cursor-pointer"
                >
                  Confirm
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Toaster position="bottom-right" />
    </div>
  );
}
