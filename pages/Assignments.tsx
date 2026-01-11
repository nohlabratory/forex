import React, { useState, useRef, useEffect } from 'react';
import { AssignmentTopic, AssignmentEntry } from '../types';
import { Plus, ChevronLeft, Folder, Image as ImageIcon, Loader2, Tag, Calendar, Clock } from 'lucide-react';
import { sendPhoto, createForumTopic } from '../services/telegramService';

interface AssignmentsProps {
  topics: AssignmentTopic[];
  addTopic: (title: string) => void;
  addEntry: (topicId: string, entry: AssignmentEntry) => void;
  globalTopicId?: number;
  setGlobalTopicId: (id: number) => void;
}

const MAJOR_PAIRS = ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD', 'NZDUSD', 'GOLD', 'XAUUSD'];
const TIMEFRAMES = ['5m', '15m', '30m', '1h', '2h', '4h', 'D', '3d', 'W', 'M', '3m'];

const Assignments: React.FC<AssignmentsProps> = ({ topics, addTopic, addEntry, globalTopicId, setGlobalTopicId }) => {
  const [activeTopic, setActiveTopic] = useState<AssignmentTopic | null>(null);
  const [isCreatingTopic, setIsCreatingTopic] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');

  // Entry Form State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    pair: 'EURUSD',
    timeframe: '1h',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize Global Assignments Topic if missing
  useEffect(() => {
    const initTopic = async () => {
        if (!globalTopicId) {
            // Create "Assignments" topic, Color: Yellow (16749490) or similar
            const id = await createForumTopic("Assignments", 16749490);
            if (id) setGlobalTopicId(id);
        }
    };
    initTopic();
  }, [globalTopicId, setGlobalTopicId]);

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTopicTitle.trim()) {
      addTopic(newTopicTitle.trim());
      setNewTopicTitle('');
      setIsCreatingTopic(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleSubmitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTopic || !file) {
        alert("A screenshot is required for assignments.");
        return;
    }

    setIsSubmitting(true);

    const captionText = `
*${activeTopic.title.toUpperCase()}*
____________________

${formData.notes}

*Pair:* ${formData.pair}
*Timeframe:* ${formData.timeframe}
*Date:* ${formData.date}
    `.trim();

    // Send to the global Assignments Topic
    // If globalTopicId isn't ready, it falls back to general chat (threadId undefined)
    const msgId = await sendPhoto(file, captionText, globalTopicId);

    if (msgId) {
        // 2. Save Local
        const newEntry: AssignmentEntry = {
            id: Date.now().toString(),
            pair: formData.pair,
            timeframe: formData.timeframe,
            date: formData.date,
            notes: formData.notes,
            screenshotUrl: preview || undefined
        };
        addEntry(activeTopic.id, newEntry);

        // Reset
        setFormData({
            pair: 'EURUSD',
            timeframe: '1h',
            date: new Date().toISOString().split('T')[0],
            notes: ''
        });
        setFile(null);
        setPreview(null);
    } else {
        alert("Failed to sync to Telegram. Entry not saved locally to ensure synchronization.");
    }
    
    setIsSubmitting(false);
  };

  // --- View: Topic List ---
  if (!activeTopic) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Assignments</h1>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Local study topics synced to the "Assignments" Telegram topic.</p>
            </div>
            <button 
                onClick={() => setIsCreatingTopic(true)}
                className="bg-gray-900 text-white dark:bg-white dark:text-gray-900 px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
                <Plus size={18} /> New Topic
            </button>
        </div>

        {isCreatingTopic && (
            <form onSubmit={handleCreateTopic} className="bg-white dark:bg-zinc-950 p-4 rounded-xl border border-gray-200 dark:border-zinc-800 flex gap-2 animate-in fade-in slide-in-from-top-2">
                <input 
                    autoFocus
                    type="text" 
                    placeholder="Topic Name (e.g., Support & Resistance)"
                    value={newTopicTitle}
                    onChange={(e) => setNewTopicTitle(e.target.value)}
                    className="flex-1 bg-gray-50 dark:bg-zinc-900 px-4 py-2 rounded-lg outline-none border border-transparent focus:border-indigo-500 dark:text-white"
                />
                <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold">Create</button>
            </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {topics.length === 0 && !isCreatingTopic && (
                <div className="col-span-full text-center py-12 text-gray-400">
                    <Folder size={48} className="mx-auto mb-3 opacity-20" />
                    <p>No assignments yet. Create a topic to start.</p>
                </div>
            )}
            {topics.map(topic => (
                <button 
                    key={topic.id}
                    onClick={() => setActiveTopic(topic)}
                    className="bg-white dark:bg-zinc-950 p-6 rounded-xl border border-gray-200 dark:border-zinc-800 text-left hover:border-indigo-500 dark:hover:border-indigo-500 transition-colors group"
                >
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white group-hover:text-indigo-500 transition-colors">{topic.title}</h3>
                    <p className="text-sm text-gray-500 mt-1">{topic.entries.length} entries</p>
                </button>
            ))}
        </div>
      </div>
    );
  }

  // --- View: Inside Topic ---
  return (
    <div className="space-y-6">
        <button 
            onClick={() => setActiveTopic(null)}
            className="flex items-center text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
            <ChevronLeft size={16} /> Back to Topics
        </button>

        <div className="flex flex-col lg:flex-row gap-8">
            {/* Form */}
            <div className="lg:w-1/3 space-y-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{activeTopic.title}</h2>
                
                <form onSubmit={handleSubmitEntry} className="bg-white dark:bg-zinc-950 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800 space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pair</label>
                        <div className="relative">
                            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <select
                                value={formData.pair}
                                onChange={(e) => setFormData({...formData, pair: e.target.value})}
                                className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all dark:text-white uppercase appearance-none"
                            >
                                {MAJOR_PAIRS.map(pair => (
                                    <option key={pair} value={pair}>{pair}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Timeframe</label>
                        <div className="relative">
                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <select
                                value={formData.timeframe}
                                onChange={(e) => setFormData({...formData, timeframe: e.target.value})}
                                className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all dark:text-white appearance-none"
                            >
                                {TIMEFRAMES.map(tf => (
                                    <option key={tf} value={tf}>{tf}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input 
                                type="date" 
                                value={formData.date}
                                onChange={(e) => setFormData({...formData, date: e.target.value})}
                                className="w-full pl-10 pr-2 py-2 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white text-sm"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Screenshot (Required)</label>
                        <div 
                            onClick={() => fileInputRef.current?.click()}
                            className="cursor-pointer group relative w-full h-32 border-2 border-dashed border-gray-300 dark:border-zinc-700 rounded-xl flex flex-col items-center justify-center hover:border-indigo-500 dark:hover:border-indigo-500 transition-colors overflow-hidden"
                        >
                            {preview ? (
                                <img src={preview} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-80" />
                            ) : (
                                <>
                                    <ImageIcon className="text-gray-400 mb-2 group-hover:text-indigo-500 transition-colors" size={24} />
                                    <span className="text-xs text-gray-500">Upload Image</span>
                                </>
                            )}
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                accept="image/*"
                                onChange={handleFileChange}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Findings / Notes</label>
                        <textarea 
                            rows={5}
                            placeholder="What did you find?"
                            value={formData.notes}
                            onChange={(e) => setFormData({...formData, notes: e.target.value})}
                            className="w-full p-3 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all dark:text-white resize-none"
                            required
                        />
                    </div>

                    <button 
                        type="submit" 
                        disabled={isSubmitting}
                        className="w-full bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-200 dark:text-gray-900 text-white py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="animate-spin" size={20} />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Plus size={20} />
                                Save Assignment
                            </>
                        )}
                    </button>
                </form>
            </div>

            {/* List */}
            <div className="lg:w-2/3 space-y-4">
                 <h3 className="font-medium text-gray-500 mb-2">Topic Entries</h3>
                 {activeTopic.entries.length === 0 && (
                    <div className="text-center py-10 border-2 border-dashed border-gray-200 dark:border-zinc-800 rounded-xl">
                        <p className="text-gray-400">No entries yet.</p>
                    </div>
                 )}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeTopic.entries.slice().reverse().map(entry => (
                        <div key={entry.id} className="bg-white dark:bg-zinc-950 rounded-xl overflow-hidden border border-gray-200 dark:border-zinc-800 shadow-sm">
                            {entry.screenshotUrl && (
                                <div className="h-40 w-full bg-gray-100 dark:bg-zinc-900">
                                    <img src={entry.screenshotUrl} alt="" className="w-full h-full object-cover" />
                                </div>
                            )}
                            <div className="p-4">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-gray-900 dark:text-white">{entry.pair}</span>
                                        {entry.timeframe && (
                                            <span className="text-xs bg-gray-100 dark:bg-zinc-800 px-2 py-0.5 rounded text-gray-500">
                                                {entry.timeframe}
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-xs text-gray-500">{entry.date}</span>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3">{entry.notes}</p>
                            </div>
                        </div>
                    ))}
                 </div>
            </div>
        </div>
    </div>
  );
};

export default Assignments;