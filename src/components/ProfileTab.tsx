import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { User, Mail, FileText, Edit3, Save, Check, Loader2, Sparkles, Hash, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { UserProfile } from '../types';
import { cn } from '../lib/utils';

interface ProfileTabProps {
  user: any; // Firebase User or null
  profile: UserProfile | null;
  onSaveProfile: (profileData: Omit<UserProfile, 'uid' | 'preferences'> & { preferences?: UserProfile['preferences'] }) => Promise<void>;
  isLoadingProfile: boolean;
}

export function ProfileTab({ user, profile, onSaveProfile, isLoadingProfile }: ProfileTabProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [userIdInput, setUserIdInput] = useState('');
  const [gmailInput, setGmailInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Sync state with profile data
  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName || '');
      setMiddleName(profile.middleName || '');
      setLastName(profile.lastName || '');
      setUserIdInput(profile.userId || '');
      setGmailInput(profile.email || '');
      setIsEditing(false);
    } else {
      // Pre-fill fields from Google account if logged in
      if (user) {
        const names = (user.displayName || '').split(' ');
        setFirstName(names[0] || '');
        setMiddleName(names.length > 2 ? names.slice(1, -1).join(' ') : '');
        setLastName(names.length > 1 ? names[names.length - 1] : '');
        setGmailInput(user.email || '');
        
        // Generate a clean default User ID from email
        const generatedId = (user.email || '').split('@')[0].replace(/[^a-zA-Z0-9]/g, '');
        setUserIdInput(generatedId);
      } else {
        // Clear or defaults for sandbox
        setFirstName('');
        setMiddleName('');
        setLastName('');
        setUserIdInput('guest_user_' + Math.floor(Math.random() * 1000));
        setGmailInput('guest@example.com');
      }
      setIsEditing(true); // If no profile, show creation mode
    }
  }, [profile, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) {
      toast.error('First Name is required');
      return;
    }
    if (!lastName.trim()) {
      toast.error('Last Name is required');
      return;
    }
    if (!userIdInput.trim()) {
      toast.error('User ID is required');
      return;
    }
    if (!gmailInput.trim()) {
      toast.error('Gmail/Email is required');
      return;
    }

    setIsSaving(true);
    try {
      await onSaveProfile({
        firstName: firstName.trim(),
        middleName: middleName.trim(),
        lastName: lastName.trim(),
        userId: userIdInput.trim().toLowerCase(),
        email: gmailInput.trim(),
        displayName: `${firstName.trim()} ${middleName.trim() ? middleName.trim() + ' ' : ''}${lastName.trim()}`,
      });
      setIsEditing(false);
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to update profile: ' + (err.message || err));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSuggestUserId = () => {
    if (firstName && lastName) {
      const generated = `${firstName.trim()}_${lastName.trim()}`.toLowerCase().replace(/[^a-z0-9_]/g, '');
      setUserIdInput(generated);
      toast.success('Suggested User ID generated!');
    } else {
      toast.error('Enter First and Last Name first to generate suggestions');
    }
  };

  if (isLoadingProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        <p className="text-sm text-[#A1A1AA] font-medium animate-pulse">Loading Profile Workspace...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <User className="w-8 h-8 text-indigo-500" />
            User Profile
          </h2>
          <p className="text-[#A1A1AA] text-sm mt-1">
            {profile 
              ? 'View and manage your core identity parameters and ScheduleAI configurations.' 
              : 'Setup your system profile to personalize your scheduling workspace.'}
          </p>
        </div>

        {profile && !isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.3)] hover:translate-y-[-1px] cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            Edit Profile
          </button>
        )}
      </div>

      {/* Sandbox warning */}
      {!user && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex gap-3 items-start">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-amber-400">Sandbox Preview Mode</h4>
            <p className="text-xs text-[#A1A1AA] mt-0.5 leading-relaxed">
              You are currently viewing in guest sandbox mode. Profile details will be persisted to local browser storage. Connect your Google account in Settings for secure, cloud-saved profiles.
            </p>
          </div>
        </div>
      )}

      {isEditing ? (
        /* Create / Edit Profile Form */
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6 md:p-8 border border-white/[0.06] relative overflow-hidden bg-zinc-950/40"
        >
          <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl -z-10 pointer-events-none" />
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <h3 className="text-lg font-bold text-white border-b border-white/[0.06] pb-3 mb-6">
              {profile ? 'Modify Profile Details' : 'Initialize Profile Identity'}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* First Name */}
              <div className="space-y-2">
                <label className="text-xs font-black text-[#A1A1AA] uppercase tracking-widest flex items-center gap-1">
                  First Name <span className="text-indigo-400">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 w-4 h-4 text-[#71717A]" />
                  <input
                    type="text"
                    required
                    placeholder="John"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full bg-[#18181B] border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/5 transition-all text-white"
                  />
                </div>
              </div>

              {/* Middle Name */}
              <div className="space-y-2">
                <label className="text-xs font-black text-[#A1A1AA] uppercase tracking-widest flex items-center gap-1">
                  Middle Name <span className="text-[#71717A] font-normal">(Optional)</span>
                </label>
                <div className="relative">
                  <FileText className="absolute left-3.5 top-3.5 w-4 h-4 text-[#71717A]" />
                  <input
                    type="text"
                    placeholder="Robert"
                    value={middleName}
                    onChange={(e) => setMiddleName(e.target.value)}
                    className="w-full bg-[#18181B] border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/5 transition-all text-white"
                  />
                </div>
              </div>

              {/* Last Name */}
              <div className="space-y-2">
                <label className="text-xs font-black text-[#A1A1AA] uppercase tracking-widest flex items-center gap-1">
                  Last Name <span className="text-indigo-400">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 w-4 h-4 text-[#71717A]" />
                  <input
                    type="text"
                    required
                    placeholder="Doe"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full bg-[#18181B] border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/5 transition-all text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {/* User ID */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black text-[#A1A1AA] uppercase tracking-widest flex items-center gap-1">
                    User ID <span className="text-indigo-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleSuggestUserId}
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold tracking-wider uppercase cursor-pointer"
                  >
                    Suggest ID
                  </button>
                </div>
                <div className="relative">
                  <Hash className="absolute left-3.5 top-3.5 w-4 h-4 text-[#71717A]" />
                  <input
                    type="text"
                    required
                    placeholder="johndoe12"
                    value={userIdInput}
                    onChange={(e) => setUserIdInput(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                    className="w-full bg-[#18181B] border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/5 transition-all text-white"
                  />
                </div>
                <p className="text-[10px] text-[#71717A]">Unique alphanumeric username used inside scheduling networks.</p>
              </div>

              {/* Gmail / Email */}
              <div className="space-y-2">
                <label className="text-xs font-black text-[#A1A1AA] uppercase tracking-widest flex items-center gap-1">
                  Gmail Address <span className="text-indigo-400">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-[#71717A]" />
                  <input
                    type="email"
                    required
                    placeholder="yourname@gmail.com"
                    value={gmailInput}
                    onChange={(e) => setGmailInput(e.target.value)}
                    disabled={!!user} // Locked to auth account email if logged in to prevent mismatch
                    className={cn(
                      "w-full bg-[#18181B] border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/5 transition-all text-white",
                      user && "opacity-60 cursor-not-allowed bg-zinc-900"
                    )}
                  />
                </div>
                {user && <p className="text-[10px] text-indigo-400/80">Synchronized and locked with authorized Google credential.</p>}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-white/[0.06] mt-8">
              {profile && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.3)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    {profile ? 'Update Profile' : 'Create Profile'}
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      ) : (
        /* View Profile details card */
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {/* Main profile visual identity card */}
          <div className="glass-card p-6 md:p-8 border border-white/[0.06] flex flex-col items-center justify-center text-center relative overflow-hidden bg-zinc-950/40 col-span-1">
            <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
            
            {user?.photoURL ? (
              <img 
                src={user.photoURL} 
                alt="Profile" 
                className="w-24 h-24 rounded-2xl border border-white/10 shadow-lg mb-4 object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg mb-4">
                {firstName?.charAt(0)}{lastName?.charAt(0)}
              </div>
            )}

            <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-1.5 justify-center">
              {firstName} {lastName}
              <Check className="w-4 h-4 text-indigo-400 bg-indigo-500/10 p-0.5 rounded-full" />
            </h3>
            <p className="text-xs text-indigo-400 font-bold mt-1 tracking-widest uppercase">
              ID: @{userIdInput}
            </p>
            
            <div className="flex items-center gap-1.5 px-3 py-1 bg-white/5 border border-white/[0.06] rounded-full text-[10px] text-[#A1A1AA] font-bold uppercase mt-4">
              <Sparkles className="w-3 h-3 text-indigo-400" />
              ScheduleAI Active
            </div>
          </div>

          {/* Details metadata pane */}
          <div className="glass-card p-6 md:p-8 border border-white/[0.06] bg-zinc-950/40 col-span-2 space-y-6">
            <h3 className="text-lg font-bold text-white border-b border-white/[0.06] pb-3 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-400" />
              Identity Parameters
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1">
                <span className="text-[10px] text-[#71717A] uppercase font-black tracking-widest block">First Name</span>
                <span className="text-sm text-white font-medium">{firstName}</span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-[#71717A] uppercase font-black tracking-widest block">Middle Name</span>
                <span className="text-sm text-[#D4D4D8] font-medium">{middleName || <span className="text-[#52525B] italic">Not set</span>}</span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-[#71717A] uppercase font-black tracking-widest block">Last Name</span>
                <span className="text-sm text-white font-medium">{lastName}</span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-[#71717A] uppercase font-black tracking-widest block">Gmail Account</span>
                <span className="text-sm text-white font-medium flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-[#71717A]" />
                  {gmailInput}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#71717A]">
              <span>Profile Registered Date</span>
              <span className="font-mono">June 2026</span>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
