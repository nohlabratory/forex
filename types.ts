export interface TradeEntry {
  id: string;
  category: 'Real Account' | 'Prop Firm' | 'Demo' | 'Backtesting';
  currencyPair: string;
  timeframe: string;
  date: string;
  time: string;
  type: 'BUY' | 'SELL';
  outcome: 'Win' | 'Loss' | 'Break Even' | 'Pending';
  rr?: number; // Realized Risk to Reward
  caption: string;
  screenshotUrls: string[]; // Changed from single optional string
  telegramMessageId?: number;
}

export interface ChecklistItem {
  day: number;
  status: 'pending' | 'completed' | 'failed';
  note?: string; // What was learned
  telegramMessageId?: number; // ID to allow deletion
}

export interface PlanCycle {
  id: string;
  name: string; // e.g., "First 90 Days", "Second 90 Days"
  telegramTopicId: number; // The forum topic ID on Telegram
  startDate: string;
  items: ChecklistItem[];
  isActive: boolean;
}

export interface AssignmentTopic {
  id: string;
  title: string;
  entries: AssignmentEntry[];
}

export interface AssignmentEntry {
  id: string;
  pair: string;
  timeframe: string;
  date: string;
  notes: string;
  screenshotUrl?: string;
}

export interface AppState {
  trades: TradeEntry[];
  plans: PlanCycle[];
  assignments: AssignmentTopic[];
  theme: 'light' | 'dark';
  // Telegram Integration
  journalTopicIds: Record<string, number>; // Maps category name to Telegram Topic ID
  assignmentsTopicId?: number; // Single topic for all assignments
  dashboardTopicId?: number; // Topic for dashboard snapshots
}