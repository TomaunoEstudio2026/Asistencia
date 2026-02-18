
import React from 'react';
import { AppTab } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-lg">
                <i className="fas fa-table-columns text-xl"></i>
              </div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
                SheetMaster AI
              </span>
            </div>
            
            <nav className="hidden md:flex space-x-8">
              <button 
                onClick={() => setActiveTab(AppTab.DASHBOARD)}
                className={`px-3 py-2 text-sm font-medium transition-colors ${activeTab === AppTab.DASHBOARD ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-indigo-600'}`}
              >
                Panel de Control
              </button>
              <button 
                onClick={() => setActiveTab(AppTab.FORM)}
                className={`px-3 py-2 text-sm font-medium transition-colors ${activeTab === AppTab.FORM ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-indigo-600'}`}
              >
                Carga de Datos
              </button>
              <button 
                onClick={() => setActiveTab(AppTab.FIXER)}
                className={`px-3 py-2 text-sm font-medium transition-colors ${activeTab === AppTab.FIXER ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-indigo-600'}`}
              >
                Reparador de Script
              </button>
            </nav>

            <div className="flex items-center gap-4">
               <span className="hidden lg:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                <span className="w-2 h-2 bg-green-500 rounded-full mr-1.5 animate-pulse"></span>
                Conectado a Sheets
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Mobile Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-2 flex justify-around items-center shadow-2xl z-50">
        <button onClick={() => setActiveTab(AppTab.DASHBOARD)} className={`flex flex-col items-center p-2 ${activeTab === AppTab.DASHBOARD ? 'text-indigo-600' : 'text-slate-400'}`}>
          <i className="fas fa-chart-line text-lg"></i>
          <span className="text-[10px] mt-1">Panel</span>
        </button>
        <button onClick={() => setActiveTab(AppTab.FORM)} className={`flex flex-col items-center p-2 ${activeTab === AppTab.FORM ? 'text-indigo-600' : 'text-slate-400'}`}>
          <i className="fas fa-plus-circle text-lg"></i>
          <span className="text-[10px] mt-1">Carga</span>
        </button>
        <button onClick={() => setActiveTab(AppTab.FIXER)} className={`flex flex-col items-center p-2 ${activeTab === AppTab.FIXER ? 'text-indigo-600' : 'text-slate-400'}`}>
          <i className="fas fa-wrench text-lg"></i>
          <span className="text-[10px] mt-1">Reparar</span>
        </button>
      </div>

      <footer className="bg-slate-900 text-slate-400 py-12 px-4 mt-auto">
        <div className="max-w-7xl mx-auto text-center space-y-4">
          <p className="text-sm">SheetMaster AI &copy; 2024. Construido con Gemini 3 para optimización de flujos de datos.</p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
