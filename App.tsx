import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Journal from './pages/Journal';
import Checklist from './pages/Checklist';
import Assignments from './pages/Assignments';
import { AppState, TradeEntry, PlanCycle, AssignmentTopic, AssignmentEntry } from './types';

const App: React.FC = () => {
  // --- State Initialization ---
  
  // Initialize from LocalStorage or Default
  const getInitialState = (): AppState => {
    const saved = localStorage.getItem('forexProState');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Migration: Ensure new fields exist if loading old state
      if (!parsed.plans) parsed.plans = [];
      if (!parsed.assignments) parsed.assignments = [];
      if (!parsed.journalTopicIds) parsed.journalTopicIds = {};
      return parsed;
    }
    
    return {
      trades: [],
      plans: [],
      assignments: [],
      theme: 'light',
      journalTopicIds: {}
    };
  };

  const [state, setState] = useState<AppState>(getInitialState);

  // --- Effects ---

  // Persist State
  useEffect(() => {
    localStorage.setItem('forexProState', JSON.stringify(state));
  }, [state]);

  // Handle Theme Class on Body
  useEffect(() => {
    if (state.theme === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }, [state.theme]);

  // --- Handlers ---

  const toggleTheme = () => {
    setState(prev => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  };

  const addTrade = (trade: TradeEntry) => {
    setState(prev => ({ ...prev, trades: [...prev.trades, trade] }));
  };

  const updateTrade = (updatedTrade: TradeEntry) => {
    setState(prev => ({
      ...prev,
      trades: prev.trades.map(t => t.id === updatedTrade.id ? updatedTrade : t)
    }));
  };

  const saveTopicId = (category: string, id: number) => {
    setState(prev => ({
        ...prev,
        journalTopicIds: {
            ...prev.journalTopicIds,
            [category]: id
        }
    }));
  };

  const setDashboardTopicId = (id: number) => {
    setState(prev => ({ ...prev, dashboardTopicId: id }));
  };

  // Checklist / Plans Handlers
  const addPlan = (plan: PlanCycle) => {
    setState(prev => ({
        ...prev,
        plans: prev.plans.map(p => ({...p, isActive: false})).concat(plan) // Deactivate others, add new
    }));
  };

  const updatePlanItem = (planId: string, day: number, status: 'pending' | 'completed' | 'failed', note?: string, msgId?: number) => {
    setState(prev => ({
        ...prev,
        plans: prev.plans.map(plan => 
            plan.id === planId 
            ? {
                ...plan,
                items: plan.items.map(item => 
                    item.day === day 
                    ? { ...item, status, note, telegramMessageId: msgId }
                    : item
                )
            }
            : plan
        )
    }));
  };

  // Assignment Handlers
  const addAssignmentTopic = (title: string) => {
    const newTopic: AssignmentTopic = {
        id: Date.now().toString(),
        title,
        entries: []
    };
    setState(prev => ({ ...prev, assignments: [...prev.assignments, newTopic] }));
  };

  const addAssignmentEntry = (topicId: string, entry: AssignmentEntry) => {
    setState(prev => ({
        ...prev,
        assignments: prev.assignments.map(t => 
            t.id === topicId 
            ? { ...t, entries: [...t.entries, entry] }
            : t
        )
    }));
  };

  const setAssignmentsTopicId = (id: number) => {
    setState(prev => ({ ...prev, assignmentsTopicId: id }));
  }

  return (
    <HashRouter>
      <Layout darkMode={state.theme === 'dark'} toggleTheme={toggleTheme}>
        <Routes>
          <Route path="/" element={
            <Dashboard 
                state={state} 
                setDashboardTopicId={setDashboardTopicId}
            />
          } />
          <Route path="/journal" element={
            <Journal 
              trades={state.trades} 
              addTrade={addTrade} 
              updateTrade={updateTrade}
              journalTopicIds={state.journalTopicIds}
              saveTopicId={saveTopicId}
            />
          } />
          <Route path="/assignments" element={
            <Assignments 
                topics={state.assignments}
                addTopic={addAssignmentTopic}
                addEntry={addAssignmentEntry}
                globalTopicId={state.assignmentsTopicId}
                setGlobalTopicId={setAssignmentsTopicId}
            />
          } />
          <Route path="/checklist" element={
            <Checklist 
              plans={state.plans}
              addPlan={addPlan}
              updatePlanItem={updatePlanItem}
            />
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
};

export default App;
