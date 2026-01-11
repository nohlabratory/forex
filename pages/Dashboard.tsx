import React, { useState } from 'react';
import { AppState } from '../types';
import { 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  CheckCircle2, 
  PieChart,
  Target,
  Cloud,
  X,
  Flame
} from 'lucide-react';
import { createForumTopic, sendMessage } from '../services/telegramService';

interface DashboardProps {
  state: AppState;
  setDashboardTopicId: (id: number) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ state, setDashboardTopicId }) => {
  const [showWinRateModal, setShowWinRateModal] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const trades = state.trades;
  
  // Get active plan stats
  const activePlan = state.plans.find(p => p.isActive);
  const completedDays = activePlan 
    ? activePlan.items.filter(i => i.status === 'completed').length 
    : 0;
  const progress = Math.round((completedDays / 90) * 100);

  // General Stats
  const buys = trades.filter(t => t.type === 'BUY').length;
  const sells = trades.filter(t => t.type === 'SELL').length;

  // Performance Stats
  const categories = ['Real Account', 'Prop Firm', 'Demo', 'Backtesting'];
  
  const getWinRate = (filterTrades: typeof trades) => {
    const closedTrades = filterTrades.filter(t => t.outcome !== 'Pending' && t.outcome !== 'Break Even');
    if (closedTrades.length === 0) return 0;
    const wins = closedTrades.filter(t => t.outcome === 'Win').length;
    return Math.round((wins / closedTrades.length) * 100);
  };

  // Overall Win Rate
  const overallWinRate = getWinRate(trades);

  const getTradeCount = (category: string) => {
    return trades.filter(t => t.category === category).length;
  };

  // Average RR Calculation
  const tradesWithRR = trades.filter(t => t.rr !== undefined && t.rr !== null);
  const avgRR = tradesWithRR.length > 0
    ? (tradesWithRR.reduce((acc, t) => acc + (t.rr || 0), 0) / tradesWithRR.length).toFixed(2)
    : '0.00';

  // --- Handlers ---

  const handleBackupStats = async () => {
    setIsSyncing(true);
    let topicId = state.dashboardTopicId;

    // 1. Ensure Topic Exists
    if (!topicId) {
        topicId = await createForumTopic("📊 Dashboard Stats", 7322096);
        if (topicId) {
            setDashboardTopicId(topicId);
        } else {
            alert("Failed to create Telegram topic.");
            setIsSyncing(false);
            return;
        }
    }

    // 2. Construct Message
    const today = new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    let breakdownText = "";
    categories.forEach(cat => {
        const rate = getWinRate(trades.filter(t => t.category === cat));
        const count = getTradeCount(cat);
        breakdownText += `• *${cat}*: ${rate}% (${count} trades)\n`;
    });

    const message = `
*📊 DASHBOARD SNAPSHOT*
📅 ${today}

*Overall Performance*
🏆 *Win Rate:* ${overallWinRate}%
🎯 *Avg RR:* 1:${avgRR}
📉 *Total Trades:* ${trades.length}

*Breakdown by Category*
${breakdownText}

*Discipline*
🔥 *Streak:* ${completedDays} Days
✅ *90-Day Plan:* ${progress}% Complete
    `.trim();

    // 3. Send
    const successId = await sendMessage(message, topicId);
    if (successId) {
        alert("Stats successfully synced to Telegram!");
    } else {
        alert("Failed to send stats to Telegram.");
    }
    setIsSyncing(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Welcome back, Trader.</p>
        </div>
        
        <div className="flex items-center gap-3">
            {/* Streak Badge */}
            <div className="flex items-center gap-2 bg-orange-50 dark:bg-orange-900/20 px-4 py-2 rounded-xl border border-orange-100 dark:border-orange-900/30 shadow-sm" title="Current Streak">
                <Flame className="text-orange-500" size={20} fill="currentColor" />
                <span className="text-lg font-bold text-gray-900 dark:text-white">{completedDays}</span>
            </div>

            <button 
                onClick={handleBackupStats}
                disabled={isSyncing}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl font-medium transition-all shadow-sm active:scale-95"
            >
                <Cloud size={18} />
                <span className="hidden sm:inline">{isSyncing ? "Syncing..." : "Sync Stats"}</span>
            </button>
        </div>
      </div>

      {/* Main KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* 90-Day Plan Card */}
        <div className="bg-white dark:bg-zinc-950 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 dark:text-gray-400 font-medium">
                {activePlan ? activePlan.name : "No Active Plan"}
            </h3>
            <Calendar className="text-indigo-500" size={24} />
          </div>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-bold text-gray-900 dark:text-white">{progress}%</span>
            <span className="text-gray-500 mb-1">done</span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-zinc-800 h-2 rounded-full mt-4 overflow-hidden">
            <div 
              className="bg-indigo-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Total Trades Card */}
        <div className="bg-white dark:bg-zinc-950 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 dark:text-gray-400 font-medium">Total Trades</h3>
            <TrendingUp className="text-emerald-500" size={24} />
          </div>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-bold text-gray-900 dark:text-white">{trades.length}</span>
            <span className="text-gray-500 mb-1">entries</span>
          </div>
          <div className="flex gap-2 mt-4 text-sm">
             <span className="flex items-center text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded">
                <TrendingUp size={14} className="mr-1"/> {buys}
             </span>
             <span className="flex items-center text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded">
                <TrendingDown size={14} className="mr-1"/> {sells}
             </span>
          </div>
        </div>

        {/* Win Rate Card (Standardized Box) */}
        <div 
            onClick={() => setShowWinRateModal(true)}
            className="bg-white dark:bg-zinc-950 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800 cursor-pointer hover:border-indigo-500 dark:hover:border-indigo-500 transition-colors group"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 dark:text-gray-400 font-medium">Win Rate</h3>
            <PieChart className="text-indigo-500 group-hover:scale-110 transition-transform" size={24} />
          </div>
          <div className="flex items-end gap-2">
            <span className={`text-4xl font-bold ${overallWinRate >= 50 ? 'text-emerald-500' : 'text-red-500'}`}>
                {overallWinRate}%
            </span>
            <span className="text-gray-500 mb-1">overall</span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-zinc-800 h-2 rounded-full mt-4 overflow-hidden">
            <div 
                className={`h-full rounded-full transition-all duration-500 ${overallWinRate >= 50 ? 'bg-emerald-500' : 'bg-red-500'}`}
                style={{ width: `${overallWinRate}%` }}
            ></div>
          </div>
        </div>

        {/* Average RR Card */}
        <div className="bg-white dark:bg-zinc-950 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 dark:text-gray-400 font-medium">Average RR</h3>
            <Target className="text-blue-500" size={24} />
          </div>
          <div className="flex items-end gap-2">
             <span className="text-4xl font-bold text-gray-900 dark:text-white">
                1:{avgRR}
             </span>
          </div>
          <div className="mt-4 flex items-center text-sm text-gray-500 dark:text-gray-400">
             <CheckCircle2 size={16} className="mr-1" />
             <span>Risk : Reward</span>
          </div>
        </div>
      </div>

      {/* Win Rate Breakdown Modal */}
      {showWinRateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in">
             <div className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-5xl p-6 md:p-10 shadow-2xl border border-gray-200 dark:border-zinc-800 relative max-h-[90vh] overflow-y-auto">
                 <button 
                    onClick={() => setShowWinRateModal(false)}
                    className="absolute top-4 right-4 p-2 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition-colors z-10"
                 >
                    <X size={24} className="text-gray-500"/>
                 </button>

                 <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-8 flex items-center gap-3">
                    <PieChart className="text-indigo-500" size={28} />
                    Win Rate Breakdown
                 </h2>

                 <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    {categories.map(cat => {
                        const wr = getWinRate(trades.filter(t => t.category === cat));
                        const count = getTradeCount(cat);
                        // SVG Math: 
                        // Size 100x100. Center 50,50. Radius 45. 
                        // Circumference = 2 * PI * 45 = 282.74
                        const r = 45;
                        const c = 2 * Math.PI * r;
                        const offset = c - (c * wr) / 100;

                        return (
                            <div key={cat} className="bg-gray-50 dark:bg-zinc-950 p-6 rounded-2xl border border-gray-200 dark:border-zinc-800 flex flex-col items-center justify-center text-center shadow-sm">
                                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-4">{cat}</span>
                                
                                <div className="relative w-32 h-32 flex items-center justify-center mb-4">
                                    <svg className="transform -rotate-90 w-full h-full" viewBox="0 0 100 100">
                                        {/* Background Circle */}
                                        <circle 
                                            cx="50" 
                                            cy="50" 
                                            r={r} 
                                            stroke="currentColor" 
                                            strokeWidth="8" 
                                            fill="transparent" 
                                            className="text-gray-200 dark:text-zinc-800" 
                                        />
                                        {/* Progress Circle */}
                                        <circle 
                                            cx="50" 
                                            cy="50" 
                                            r={r} 
                                            stroke="currentColor" 
                                            strokeWidth="8" 
                                            fill="transparent" 
                                            strokeDasharray={c} 
                                            strokeDashoffset={offset} 
                                            strokeLinecap="round"
                                            className={`transition-all duration-1000 ${wr >= 50 ? 'text-emerald-500' : 'text-red-500'}`} 
                                        />
                                    </svg>
                                    <span className="absolute text-3xl font-bold text-gray-900 dark:text-white tracking-tight">{wr}%</span>
                                </div>
                                
                                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{count} Trades</span>
                            </div>
                        );
                    })}
                </div>
             </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;