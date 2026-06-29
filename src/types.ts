export interface UserProfile {
  uid: string;
  email: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  userId?: string;
  displayName?: string;
  photoURL?: string;
  preferences: {
    workStart: string; // "09:00"
    workEnd: string;   // "17:00"
    timezone: string;
    focusMode: boolean;
  };
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;
  duration: number; // in minutes
  priority: 'low' | 'medium' | 'high';
  deadline?: string; // ISO string
  status: 'todo' | 'scheduled' | 'completed';
  scheduledStart?: string; // ISO string
  scheduledEnd?: string;   // ISO string
  createdAt?: string;      // ISO string
}

export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: string; // ISO string
  end: string;   // ISO string
  isAllDay?: boolean;
}

export interface AIScheduleRequest {
  tasks: Task[];
  calendarEvents: CalendarEvent[];
  workHours: {
    start: string;
    end: string;
  };
  timezone: string;
}
