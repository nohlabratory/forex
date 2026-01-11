import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  CheckSquare, 
  BookOpen, 
  Moon, 
  Sun,
  Activity,
  ClipboardList
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  darkMode: boolean;
  toggleTheme: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, darkMode, toggleTheme }) => {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
      isActive
        ? 'bg-gray-900 text-white shadow-lg dark:bg-gray-100 dark:text-gray-900'
        : 'text-gray-500 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-800'
    }`;

  return (
    <div className={`min-h-screen flex flex-col md:flex-row ${darkMode ? 'dark' : ''}`}>
      {/* Sidebar / Mobile Nav */}
      <aside className="w-full md:w-64 bg-white dark:bg-zinc-950 border-r border-gray-200 dark:border-zinc-800 flex flex-col sticky top-0 md:h-screen z-10">
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gray-900 dark:bg-white rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 text-white dark:text-gray-900" />
            </div>
            <span className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
              Utop<span className="text-gray-500 font-light">FX</span>
            </span>
          </div>
          <button
            onClick={toggleTheme}
            className="md:hidden p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
          <NavLink to="/" className={linkClass}>
            <LayoutDashboard size={20} />
            <span className="font-medium">Dashboard</span>
          </NavLink>
          <NavLink to="/journal" className={linkClass}>
            <BookOpen size={20} />
            <span className="font-medium">Trade Journal</span>
          </NavLink>
          <NavLink to="/assignments" className={linkClass}>
            <ClipboardList size={20} />
            <span className="font-medium">Assignments</span>
          </NavLink>
          <NavLink to="/checklist" className={linkClass}>
            <CheckSquare size={20} />
            <span className="font-medium">90-Day Plan</span>
          </NavLink>
        </nav>

        <div className="p-4 border-t border-gray-200 dark:border-zinc-800 hidden md:block">
          <button
            onClick={toggleTheme}
            className="flex items-center space-x-3 px-4 py-3 w-full rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-zinc-800 transition-colors"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            <span className="font-medium">{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 bg-gray-50 dark:bg-zinc-900 overflow-x-hidden">
        <div className="max-w-7xl mx-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;