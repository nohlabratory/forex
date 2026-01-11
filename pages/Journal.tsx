import React, { useState, useRef } from 'react';
import { TradeEntry } from '../types';
import { Upload, Plus, Clock, Calendar as CalendarIcon, Tag, Type, Image as ImageIcon, Loader2, BarChart2, X, AlertTriangle, Target, Pencil, Save } from 'lucide-react';
import { sendPhoto, sendMediaGroup, createForumTopic } from '../services/telegramService';

interface JournalProps {
  trades: TradeEntry[];
  addTrade: (trade: TradeEntry) => void;
  updateTrade: (trade: TradeEntry) => void;
  journalTopicIds: Record<string, number>;
  saveTopicId: (category: string, id: number) => void;
}

// Data Sets
const CATEGORIES = ['Real Account', 'Prop Firm', 'Demo', 'Backtesting'] as const;

const PAIR_GROUPS = {
  'Forex': ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD', 'NZDUSD'],
  'Commodities': ['GOLD (XAUUSD)', 'SILVER', 'OIL (WTI)'],
  'Indices': ['US30', 'NAS100', 'SPX500', 'DAX40', 'UK100'],
  'Crypto': ['BTCUSD', 'ETHUSD', 'SOLUSD', 'XRPUSD', 'DOGE'],
  'Stocks': ['AAPL', 'TSLA', 'NVDA', 'AMD', 'AMZN']
};

const TIMEFRAMES = ['5m', '15m', '30m', '1h', '2h', '4h', 'D', '3d', 'W', 'M', '3m'];

const OUTCOMES = [
  { label: 'Win', color: 'bg-emerald-500', text: 'text-emerald-500' },
  { label: 'Loss', color: 'bg-red-500', text: 'text-red-500' },
  { label: 'Break Even', color: 'bg-gray-500', text: 'text-gray-500' },
];

const Journal: React.FC<JournalProps> = ({ trades, addTrade, updateTrade, journalTopicIds, saveTopicId }) => {
  // State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [useOtherPair, setUseOtherPair] = useState(false);
  
  const [formData, setFormData] = useState({
    category: 'Real Account' as typeof CATEGORIES[number],
    currencyPair: 'EURUSD',
    customPair: '',
    timeframe: '1h',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
    type: 'BUY' as 'BUY' | 'SELL',
    outcome: 'Pending' as 'Win' | 'Loss' | 'Break Even' | 'Pending',
    rr: '' as string | number, // Form state for RR
    caption: '',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      if (files.length + newFiles.length > 9) {
        alert("Maximum 9 photos allowed.");
        return;
      }
      setFiles([...files, ...newFiles]);
      
      const newPreviews = newFiles.map(f => URL.createObjectURL(f as unknown as Blob));
      setPreviews([...previews, ...newPreviews]);
    }
  };

  const removePhoto = (index: number) => {
    const newFiles = [...files];
    const newPreviews = [...previews];
    newFiles.splice(index, 1);
    newPreviews.splice(index, 1);
    setFiles(newFiles);
    setPreviews(newPreviews);
  };

  const handleEdit = (trade: TradeEntry) => {
    setEditingId(trade.id);
    
    // Check if pair is in standard list
    const allPairs = Object.values(PAIR_GROUPS).flat();
    const isStandard = allPairs.includes(trade.currencyPair);
    setUseOtherPair(!isStandard);

    setFormData({
        category: trade.category,
        currencyPair: isStandard ? trade.currencyPair : '',
        customPair: isStandard ? '' : trade.currencyPair,
        timeframe: trade.timeframe,
        date: trade.date,
        time: trade.time,
        type: trade.type,
        outcome: trade.outcome,
        rr: trade.rr !== undefined ? trade.rr : '',
        caption: trade.caption,
    });
    
    setPreviews(trade.screenshotUrls);
    setFiles([]); // Cannot restore Files from URLs, so strictly new uploads if any (though we keep old URLs)

    // Scroll to form
    formRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({
        category: 'Real Account',
        currencyPair: 'EURUSD',
        customPair: '',
        timeframe: '1h',
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
        type: 'BUY',
        outcome: 'Pending',
        rr: '',
        caption: '',
    });
    setPreviews([]);
    setFiles([]);
    setUseOtherPair(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalPair = useOtherPair ? formData.customPair.toUpperCase() : formData.currencyPair;
    if (!finalPair) {
        alert("Please specify a currency pair.");
        return;
    }

    setIsSubmitting(true);

    if (editingId) {
        // --- UPDATE MODE ---
        // Note: We do NOT re-send to Telegram to avoid duplicates or complex edit logic.
        // We update the local entry which updates stats.
        
        const updatedTrade: TradeEntry = {
            // Find original to preserve immutable IDs if needed, though we reconstruct here
            // We need to preserve original ID
            id: editingId,
            category: formData.category,
            currencyPair: finalPair,
            timeframe: formData.timeframe,
            date: formData.date,
            time: formData.time,
            type: formData.type,
            outcome: formData.outcome,
            rr: formData.rr ? Number(formData.rr) : undefined,
            caption: formData.caption,
            // Keep existing previews (urls) + any new ones if logic permitted (currently files are empty on edit load)
            // Simplified: We just use current previews state
            screenshotUrls: previews,
            // Preserve message ID? We don't have it in form state, but we can find it in 'trades' prop if needed
            // However, since we aren't editing Telegram msg, we just keep it undefined or find it.
            // Better: Find original trade to copy hidden fields
            telegramMessageId: trades.find(t => t.id === editingId)?.telegramMessageId
        };

        updateTrade(updatedTrade);
        cancelEdit(); // Reset form

    } else {
        // --- CREATE MODE ---
        
        // 1. Get or Create Telegram Topic for Category
        let topicId = journalTopicIds[formData.category];
        if (!topicId) {
            const colors = {
                'Real Account': 9367192,
                'Prop Firm': 16766590,
                'Demo': 7322096,
                'Backtesting': 13338331
            };
            const newId = await createForumTopic(`${formData.category} Trades`, colors[formData.category]);
            if (newId) {
                topicId = newId;
                saveTopicId(formData.category, newId);
            } else {
                alert("Failed to create Telegram topic. Proceeding locally.");
            }
        }

        // 2. Prepare Caption
        const outcomeEmoji = formData.outcome === 'Win' ? '✅' : formData.outcome === 'Loss' ? '❌' : formData.outcome === 'Break Even' ? '⚖️' : '⏳';
        const directionEmoji = formData.type === 'BUY' ? '🟢' : '🔴';

        const captionText = `
*${formData.category.toUpperCase()} ENTRY*
${directionEmoji} *${formData.type}* ${finalPair}
____________________
*Timeframe:* ${formData.timeframe}
*Outcome:* ${outcomeEmoji} ${formData.outcome.toUpperCase()}
*RR:* ${formData.rr || 'N/A'}R
*Time:* ${formData.date} at ${formData.time}

*Notes:*
${formData.caption}
        `.trim();

        // 3. Send to Telegram
        let telegramMessageId: number | null = null;
        if (files.length > 0 && topicId) {
            if (files.length === 1) {
                telegramMessageId = await sendPhoto(files[0], captionText, topicId);
            } else {
                telegramMessageId = await sendMediaGroup(files, captionText, topicId);
            }
        }

        // 4. Save Locally
        const newTrade: TradeEntry = {
            id: Date.now().toString(),
            category: formData.category,
            currencyPair: finalPair,
            timeframe: formData.timeframe,
            date: formData.date,
            time: formData.time,
            type: formData.type,
            outcome: formData.outcome,
            rr: formData.rr ? Number(formData.rr) : undefined,
            caption: formData.caption,
            screenshotUrls: previews.length > 0 ? previews : [],
            telegramMessageId: telegramMessageId || undefined
        };

        addTrade(newTrade);

        // Reset
        cancelEdit();
    }
    
    setIsSubmitting(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Form Section */}
      <div ref={formRef} className="lg:col-span-1 space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {editingId ? 'Edit Trade' : 'New Trade'}
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            {editingId ? 'Update trade details and outcome.' : 'Log detailed execution metrics.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className={`p-6 rounded-2xl shadow-sm border space-y-5 transition-all ${editingId ? 'bg-indigo-50 dark:bg-indigo-900/10 border-indigo-200 dark:border-indigo-800' : 'bg-white dark:bg-zinc-950 border-gray-100 dark:border-zinc-800'}`}>
          
          {/* Category Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-zinc-900 rounded-lg">
            {CATEGORIES.map(cat => (
                <button
                    key={cat}
                    type="button"
                    onClick={() => setFormData({...formData, category: cat})}
                    className={`text-xs font-bold py-2 px-1 rounded-md transition-all ${
                        formData.category === cat 
                        ? 'bg-white dark:bg-zinc-800 shadow-sm text-gray-900 dark:text-white' 
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
                    }`}
                >
                    {cat}
                </button>
            ))}
          </div>

          {/* Pair Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Currency Pair</label>
            {!useOtherPair ? (
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <select
                            value={formData.currencyPair}
                            onChange={(e) => setFormData({...formData, currencyPair: e.target.value})}
                            className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all dark:text-white appearance-none"
                        >
                            {Object.entries(PAIR_GROUPS).map(([group, pairs]) => (
                                <optgroup key={group} label={group}>
                                    {pairs.map(pair => <option key={pair} value={pair}>{pair}</option>)}
                                </optgroup>
                            ))}
                        </select>
                    </div>
                    <button 
                        type="button"
                        onClick={() => setUseOtherPair(true)}
                        className="bg-gray-100 dark:bg-zinc-800 px-3 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-zinc-700"
                    >
                        Other
                    </button>
                </div>
            ) : (
                <div className="flex gap-2">
                     <input 
                        type="text" 
                        placeholder="e.g. AUDNZD"
                        value={formData.customPair}
                        onChange={(e) => setFormData({...formData, customPair: e.target.value})}
                        className="flex-1 px-4 py-2 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white uppercase"
                    />
                    <button 
                        type="button"
                        onClick={() => setUseOtherPair(false)}
                        className="bg-gray-100 dark:bg-zinc-800 px-3 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-zinc-700"
                    >
                        List
                    </button>
                </div>
            )}
          </div>

          {/* Timeframe & Direction */}
          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Timeframe</label>
                <select
                    value={formData.timeframe}
                    onChange={(e) => setFormData({...formData, timeframe: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 outline-none dark:text-white"
                >
                    {TIMEFRAMES.map(tf => <option key={tf} value={tf}>{tf}</option>)}
                </select>
             </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Direction</label>
                <div className="flex bg-gray-100 dark:bg-zinc-900 p-1 rounded-lg">
                    <button
                        type="button"
                        onClick={() => setFormData({...formData, type: 'BUY'})}
                        className={`flex-1 py-1 rounded text-sm font-bold transition-all ${formData.type === 'BUY' ? 'bg-emerald-500 text-white' : 'text-gray-500'}`}
                    >
                        Buy
                    </button>
                    <button
                        type="button"
                        onClick={() => setFormData({...formData, type: 'SELL'})}
                        className={`flex-1 py-1 rounded text-sm font-bold transition-all ${formData.type === 'SELL' ? 'bg-red-500 text-white' : 'text-gray-500'}`}
                    >
                        Sell
                    </button>
                </div>
             </div>
          </div>

          {/* Outcome & RR */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Outcome & RR</label>
            <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                    {OUTCOMES.map(o => (
                        <button
                            key={o.label}
                            type="button"
                            onClick={() => setFormData({...formData, outcome: o.label as any})}
                            className={`py-2 rounded-lg border text-xs font-bold transition-all ${
                                formData.outcome === o.label 
                                ? `${o.color} text-white border-transparent` 
                                : 'border-gray-200 dark:border-zinc-700 text-gray-500 hover:bg-gray-50 dark:hover:bg-zinc-800'
                            }`}
                        >
                            {o.label}
                        </button>
                    ))}
                </div>
                <div className="relative">
                    <Target className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                        type="number" 
                        step="0.1"
                        placeholder="Realized RR (e.g., 2.5)"
                        value={formData.rr}
                        onChange={(e) => setFormData({...formData, rr: e.target.value})}
                        className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                    />
                </div>
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
              <input 
                  type="date" 
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                  className="w-full px-2 py-2 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-sm dark:text-white outline-none"
                />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Time</label>
              <input 
                  type="time" 
                  value={formData.time}
                  onChange={(e) => setFormData({...formData, time: e.target.value})}
                  className="w-full px-2 py-2 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-sm dark:text-white outline-none"
                />
            </div>
          </div>

          {/* Photos */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Screenshots (1-9)</label>
            <div className="grid grid-cols-3 gap-2 mb-2">
                {previews.map((src, idx) => (
                    <div key={idx} className="relative aspect-square rounded-lg overflow-hidden group">
                        <img src={src} className="w-full h-full object-cover" alt="prev" />
                        <button 
                            type="button"
                            onClick={() => removePhoto(idx)}
                            className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <X size={12} />
                        </button>
                    </div>
                ))}
                {previews.length < 9 && !editingId && (
                     <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="aspect-square rounded-lg border-2 border-dashed border-gray-300 dark:border-zinc-700 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500 transition-colors"
                     >
                        <ImageIcon className="text-gray-400" size={20} />
                        <span className="text-[10px] text-gray-400 mt-1">Add</span>
                     </div>
                )}
            </div>
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                multiple
                onChange={handleFileChange}
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea 
                rows={3}
                placeholder="Strategy execution details..."
                value={formData.caption}
                onChange={(e) => setFormData({...formData, caption: e.target.value})}
                className="w-full p-3 rounded-lg bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all dark:text-white resize-none"
            />
          </div>

          <div className="flex gap-2">
            {editingId && (
                <button
                    type="button"
                    onClick={cancelEdit}
                    className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-800 dark:text-white py-3 rounded-xl font-bold transition-colors"
                >
                    Cancel
                </button>
            )}
            <button 
                type="submit" 
                disabled={isSubmitting}
                className="flex-1 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-200 dark:text-gray-900 text-white py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
            >
                {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : editingId ? <Save size={20} /> : <Plus size={20} />}
                {editingId ? 'Update Trade' : 'Log Trade'}
            </button>
          </div>

        </form>
      </div>

      {/* List Section */}
      <div className="lg:col-span-2 space-y-6">
        <div className="flex justify-between items-center">
            <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Trade History</h2>
                <p className="text-gray-500 dark:text-gray-400">Your categorized trading journal.</p>
            </div>
        </div>

        <div className="space-y-4">
            {trades.length === 0 && (
                <div className="text-center py-20 bg-white dark:bg-zinc-950 rounded-2xl border border-gray-100 dark:border-zinc-800">
                    <div className="bg-gray-50 dark:bg-zinc-900 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <BarChart2 className="text-gray-400" size={24}/>
                    </div>
                    <h3 className="text-gray-900 dark:text-white font-medium">No trades yet</h3>
                </div>
            )}

            {trades.slice().reverse().map((trade) => (
                <div key={trade.id} className="bg-white dark:bg-zinc-950 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800 flex flex-col gap-4 relative group">
                    <button 
                        onClick={() => handleEdit(trade)}
                        className="absolute top-5 right-5 text-gray-400 hover:text-indigo-500 transition-colors p-2 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg"
                        title="Edit Trade"
                    >
                        <Pencil size={18} />
                    </button>

                    <div className="flex justify-between items-start pr-12">
                        <div className="flex items-center gap-3">
                            <span className="px-2 py-1 bg-gray-100 dark:bg-zinc-800 rounded text-xs font-bold text-gray-500 uppercase">{trade.category}</span>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{trade.currencyPair}</h3>
                            <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                                trade.type === 'BUY' 
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' 
                                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                            }`}>
                                {trade.type}
                            </span>
                        </div>
                        <div className="text-right">
                             <div className={`text-sm font-bold ${
                                 trade.outcome === 'Win' ? 'text-emerald-500' : 
                                 trade.outcome === 'Loss' ? 'text-red-500' : 
                                 'text-gray-400'
                             }`}>
                                {trade.outcome.toUpperCase()}
                             </div>
                             <div className="text-xs text-gray-400">{trade.date} {trade.time} • {trade.timeframe}</div>
                             {trade.rr !== undefined && (
                                 <div className="text-xs font-medium text-indigo-500 mt-1">
                                    RR: {trade.rr}R
                                 </div>
                             )}
                        </div>
                    </div>

                    <p className="text-gray-600 dark:text-gray-300 text-sm whitespace-pre-wrap">{trade.caption}</p>
                    
                    {trade.screenshotUrls && trade.screenshotUrls.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto pb-2">
                            {trade.screenshotUrls.map((url, i) => (
                                <img key={i} src={url} className="h-24 w-auto rounded-lg object-cover border border-gray-200 dark:border-zinc-800" alt="evidence" />
                            ))}
                        </div>
                    )}
                </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default Journal;
