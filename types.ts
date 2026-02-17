
export interface SmsLogEntry {
  id: string;
  targetNumber: string;
  message: string;
  timestamp: number;
  reward: number; 
}

export interface User {
  id: string;
  mobile: string;
  name?: string;
  password?: string;
  balance: number;
  spins: number;
  referralSpins: number;
  referralCode: string;
  referredBy?: string;
  eWallets: string[]; // Format: "Bkash: 017..." or "Nagad: 019..."
  simSmsCount: number;
  sim2SmsCount: number;
  smsLimit: number;
  pendingTasks: number; 
  createdAt: number;
  smsLog: SmsLogEntry[];
  permissionsGranted: boolean;
  lastSuperTaskDate?: string; // Format: YYYY-MM-DD
}

export interface Withdrawal {
  id: string;
  userId: string;
  amount: number;
  method: 'Bkash' | 'Nagad';
  number: string;
  status: 'চলমান' | 'সফল' | 'স্থীতি' | 'কর্তন';
  timestamp: number;
}

export interface AdminSettings {
  balancePerSms: number;
  smsMessage: string;
  smsNumbers: string[]; // Up to 10,000 slots
  globalNotification: string;
  superTaskReward: number;
  superTaskStartIdx: number;
  superTaskEndIdx: number;
  isSuperTaskActive: boolean;
}

export type AppState = 'AUTH' | 'LOGIN' | 'HOME' | 'WHEEL' | 'PROFILE' | 'WITHDRAWAL' | 'REFER' | 'ADMIN' | 'HISTORY' | 'PERMISSION';
