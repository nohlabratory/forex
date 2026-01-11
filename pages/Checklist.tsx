import React, { useState } from 'react';
import { PlanCycle, ChecklistItem } from '../types';
import { Check, X, Circle, Plus, AlertTriangle } from 'lucide-react';
import { sendMessage, deleteMessage, createForumTopic } from '../services/telegramService';

interface ChecklistProps {
  plans: PlanCycle[];
  addPlan: (plan: PlanCycle) => void;
  updatePlanItem: (planId: string, day: number, status: 'pending' | 'completed' | 'failed', note?: string, msgId?: number) => void;
}

const Checklist: React.FC<ChecklistProps> = ({ plans, addPlan, updatePlanItem }) => {
  const [loading, setLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [dayNote, setDayNote] = useState('');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Determine Active Plan
  const activePlan = plans.find(p => p.isActive);

  const handleCreateNewCycle = async () => {
    setLoading(true);
    const cycleCount = plans.length + 1;
    const name = cycleCount === 1 ? "First 90 Days" : cycleCount === 2 ? "Second 90 Days" : `${cycleCount}th 90 Days`;
    
    // Create Telegram Topic (Green Color: 13338331)
    const topicId = await createForumTopic(name, 13338331);
    
    if (topicId) {
        // Initial Message in Topic
        await sendMessage(`*🚀 ${name} Started!*\n\nConsistency is the key to success. Good luck trader!`, topicId);

        const newPlan: PlanCycle = {
            id: Date.now().toString(),
            name: name,
            telegramTopicId: topicId,
            startDate: new Date().toISOString(),
            isActive: true,
            items: Array.from({ length: 90 }, (_, i) => ({ day: i + 1, status: 'pending' }))
        };

        // Deactivate old plans (if any logic needed, for now just push new one which becomes active by logic or modify addPlan)
        // For simplicity, we assume strict chronological order.
        addPlan(newPlan);
    } else {
        alert("Failed to create Telegram Topic. Cannot start cycle.");
    }
    setLoading(false);
  };

  const handleDayClick = (day: number, status: 'pending' | 'completed' | 'failed') => {
    if (!activePlan) return;
    
    // If already completed/failed, we toggle back to pending (Undo)
    if (status !== 'pending') {
        handleUndoDay(day);
    } else {
        // Open modal to enter learning notes
        setSelectedDay(day);
        setDayNote('');
        setIsModalOpen(true);
    }
  };

  const handleUndoDay = async (day: number) => {
    if (!activePlan) return;
    const item = activePlan.items.find(i => i.day === day);
    
    if (item?.telegramMessageId) {
        await deleteMessage(item.telegramMessageId);
    }
    updatePlanItem(activePlan.id, day, 'pending', undefined, undefined);
  };

  const submitDayCompletion = async (status: 'completed' | 'failed') => {
    if (!activePlan || selectedDay === null) return;
    
    setLoading(true);
    
    const noteText = dayNote.trim() || "No notes provided.";
    const statusEmoji = status === 'completed' ? '✅' : '❌';
    
    // Send to Telegram
    const msgText = `*Day ${selectedDay} Completed* ${statusEmoji}\n\n*Learnings/Notes:*\n${noteText}`;
    const msgId = await sendMessage(msgText, activePlan.telegramTopicId);
    
    if (msgId) {
        updatePlanItem(activePlan.id, selectedDay, status, noteText, msgId);
        setIsModalOpen(false);
    } else {
        alert("Failed to sync with Telegram. Try again.");
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6 relative">
        {/* Header */}
        <div className="flex justify-between items-end border-b border-gray-200 dark:border-zinc-800 pb-4">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                    {activePlan ? activePlan.name : "90-Day Plan"}
                </h1>
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                    {activePlan ? "Click a day to log your learnings." : "Start your journey towards discipline."}
                </p>
            </div>
            
            {!activePlan ? (
                <button 
                    onClick={handleCreateNewCycle}
                    disabled={loading}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-indigo-500/20 flex items-center gap-2"
                >
                    {loading ? "Creating..." : <><Plus size={20} /> Create 90 Day Plan</>}
                </button>
            ) : (
                <div className="flex gap-4 text-sm font-medium">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div> Done</div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-gray-300 dark:bg-zinc-700"></div> Pending</div>
                </div>
            )}
        </div>

        {/* Grid */}
        {activePlan && (
            <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-3">
                {activePlan.items.map((item) => (
                <button
                    key={item.day}
                    onClick={() => handleDayClick(item.day, item.status)}
                    className={`
                    relative p-3 rounded-xl border-2 flex flex-col items-center justify-center aspect-square transition-all duration-200
                    ${item.status === 'completed' 
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-500/50 dark:text-emerald-400' 
                        : item.status === 'failed'
                        ? 'bg-red-50 border-red-500 text-red-700 dark:bg-red-900/20 dark:border-red-500/50 dark:text-red-400'
                        : 'bg-white border-gray-200 text-gray-400 hover:border-gray-300 dark:bg-zinc-950 dark:border-zinc-800 dark:hover:border-zinc-700'
                    }
                    `}
                >
                    <span className="text-xs font-bold mb-1">DAY</span>
                    <span className="text-xl font-black">{item.day}</span>
                    <div className="absolute bottom-2">
                        {item.status === 'completed' && <Check size={16} />}
                        {item.status === 'failed' && <X size={16} />}
                        {item.status === 'pending' && <Circle size={16} className="opacity-20" />}
                    </div>
                </button>
                ))}
            </div>
        )}

        {/* Completion Modal */}
        {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                <div className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-md p-6 shadow-2xl border border-gray-200 dark:border-zinc-800">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Day {selectedDay} Summary</h3>
                    <p className="text-gray-500 text-sm mb-4">What did you learn today? This will be saved to Telegram.</p>
                    
                    <textarea 
                        className="w-full h-32 p-3 rounded-lg bg-gray-50 dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 focus:ring-2 focus:ring-indigo-500 outline-none mb-4 dark:text-white resize-none"
                        placeholder="I learned about..."
                        value={dayNote}
                        onChange={(e) => setDayNote(e.target.value)}
                    ></textarea>
                    
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setIsModalOpen(false)}
                            className="flex-1 py-2 rounded-lg font-medium text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={() => submitDayCompletion('completed')}
                            disabled={loading}
                            className="flex-1 py-2 rounded-lg font-bold bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20"
                        >
                            {loading ? 'Saving...' : 'Complete Day'}
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* History of Plans (if any completed) */}
        {plans.length > 1 && (
            <div className="mt-12 pt-8 border-t border-gray-200 dark:border-zinc-800">
                <h3 className="text-lg font-semibold text-gray-500 mb-4">Previous Cycles</h3>
                <div className="flex gap-4 overflow-x-auto pb-4">
                    {plans.filter(p => !p.isActive).map(plan => (
                        <div key={plan.id} className="min-w-[200px] bg-gray-100 dark:bg-zinc-800 p-4 rounded-xl opacity-70">
                            <div className="font-bold">{plan.name}</div>
                            <div className="text-xs text-gray-500">{new Date(plan.startDate).toLocaleDateString()}</div>
                        </div>
                    ))}
                </div>
            </div>
        )}
    </div>
  );
};

export default Checklist;
