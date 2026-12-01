import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAppStore from '../../store/useAppStore';
import { Layers, Coffee, Clock, LogOut, ChefHat, Settings, AlertTriangle, ArrowRight } from 'lucide-react';

const FloorView = () => {
  const { floors, tables, fetchFloors, fetchTables, activeSession, fetchActiveSession, user, logout } = useAppStore();
  const navigate = useNavigate();
  const [sessionHighlight, setSessionHighlight] = useState(false);
  const isAdmin = user?.role === 'admin' || user?.role === 'master_admin';

  useEffect(() => {
    fetchFloors();
    fetchTables();
    fetchActiveSession();
  }, [fetchFloors, fetchTables, fetchActiveSession]);

  const handleTableClick = (table) => {
    if (!activeSession) {
      setSessionHighlight(true);
      setTimeout(() => setSessionHighlight(false), 2500);
      return;
    }
    navigate(`/pos/order/${table._id}`);
  };

  const getTableStatusColor = (status) => {
    switch (status) {
      case 'Available': return 'bg-white border-cream-dark text-slate-800 hover:border-primary/40 hover:shadow-[0_10px_30px_-12px_rgba(122,84,44,0.35)]';
      case 'Occupied': return 'bg-gradient-to-br from-primary to-primary-dark border-primary text-white shadow-[0_0_30px_-5px_rgba(200,155,94,0.55)] scale-[1.02]';
      case 'Reserved': return 'bg-amber-400 border-amber-400 text-amber-900 shadow-[0_0_30px_-5px_rgba(251,191,36,0.5)]';
      default: return 'bg-white border-cream-dark';
    }
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      {/* POS Top Nav */}
      <header className="bg-secondary-dark text-slate-100 p-3 sm:p-4 flex items-center justify-between shadow-2xl relative z-10 border-b border-white/5">
        <div className="flex items-center space-x-3 sm:space-x-6">
          <div className="flex items-center space-x-2 sm:space-x-3">
            <img src="/brew_haven_logo.png" alt="Brew Haven" className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg object-contain bg-white/10 p-0.5" />
            <h1 className="text-lg sm:text-2xl font-black uppercase tracking-widest text-primary-light hidden sm:block">Brew Haven</h1>
          </div>
          <div className="hidden lg:flex space-x-1 p-1 bg-white/5 rounded-xl border border-white/10">
             <button className="px-5 py-2 bg-white/10 rounded-lg text-sm font-bold flex items-center space-x-2 text-white shadow-lg">
                <Layers className="w-4 h-4" />
                <span>Floor Plan</span>
             </button>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 sm:space-x-3">
          <div className="hidden sm:flex items-center space-x-2 px-3 sm:px-4 py-2 bg-white/5 rounded-xl border border-white/10">
             <Clock className="w-4 h-4 text-primary-light" />
             <span className="text-xs sm:text-sm font-medium">{activeSession ? 'Session Active' : 'No Session'}</span>
          </div>
          {/* Mobile session indicator */}
          <div className="sm:hidden">
            <div className={`w-3 h-3 rounded-full ${activeSession ? 'bg-emerald-500' : 'bg-slate-500'}`} title={activeSession ? 'Session Active' : 'No Session'} />
          </div>
          {(user?.role === 'admin' || user?.role === 'master_admin') && (
            <button 
              onClick={() => navigate('/backend')}
              className="p-2 sm:px-4 sm:py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-bold transition-all flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Backend</span>
            </button>
          )}
          <button 
            onClick={() => navigate('/kitchen')}
            className="p-2 sm:px-4 sm:py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-bold transition-all flex items-center gap-2"
          >
            <ChefHat className="w-4 h-4" />
            <span className="hidden sm:inline">Kitchen</span>
          </button>
          <button 
            onClick={logout}
            className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all"
            title="Logout"
          >
            <LogOut className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </header>

      {/* Floor Selector */}
      <div className="p-4 sm:p-6 lg:p-8 flex-1 relative">
        <div className="absolute top-10 right-0 w-[420px] h-[420px] bg-primary/10 rounded-full blur-[120px] pointer-events-none -z-10"></div>

        {!activeSession && (
          <div
            className={`mb-6 p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all relative z-10 ${
              sessionHighlight
                ? 'bg-amber-100 border-amber-400 shadow-lg ring-2 ring-amber-400/50 scale-[1.01]'
                : 'bg-amber-50 border-amber-200 shadow-sm'
            }`}
          >
            <div className="flex items-start sm:items-center space-x-3.5">
              <div className="w-10 h-10 bg-amber-500 text-white rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-amber-950 text-sm sm:text-base">
                  Active POS Session Required
                </h3>
                <p className="text-xs sm:text-sm text-amber-800">
                  {isAdmin
                    ? 'Open a POS shift session before taking orders on any table.'
                    : 'No POS session is currently open. Ask an Admin to open a session in Backend → Sessions.'}
                </p>
              </div>
            </div>
            {isAdmin && (
              <button
                onClick={() => navigate('/backend/sessions')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-sm flex-shrink-0 active:scale-95"
              >
                <span>Open Session</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        {floors.map((floor) => (
          <div key={floor._id} className="mb-8 sm:mb-12 animate-slide-up relative z-10">
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 mb-4 sm:mb-6 flex items-center space-x-3 font-display">
               <span className="w-2 h-8 bg-gradient-to-b from-primary-light to-primary rounded-full"></span>
               <span>{floor.name}</span>
            </h2>
            
            <div className="flex flex-wrap gap-4 sm:gap-6 lg:gap-8 items-center justify-center lg:justify-start lg:pl-10">
              {tables
                .filter(t => t.floorId?._id === floor._id || t.floorId === floor._id)
                .sort((a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true }))
                .map((table) => (
                <button
                  key={table._id}
                  onClick={() => handleTableClick(table)}
                  className={`relative w-28 h-28 sm:w-36 sm:h-36 lg:w-40 lg:h-40 rounded-full border-2 transition-all duration-300 group flex flex-col items-center justify-center space-y-1 sm:space-y-2 ${getTableStatusColor(table.status)}`}
                >
                  <div className={`p-2 sm:p-3 rounded-full transition-all ${
                    table.status === 'Occupied' ? 'bg-white text-emerald-500 shadow-sm' : 
                    table.status === 'Reserved' ? 'bg-amber-900/10 text-amber-900' :
                    'bg-slate-100/50 text-slate-400 group-hover:bg-primary/10 group-hover:text-primary'
                  }`}>
                    <Coffee className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  
                  <div className="text-center mt-0.5 sm:mt-1">
                    <p className={`text-xl sm:text-2xl font-black ${table.status === 'Occupied' ? 'text-white' : ''}`}>{table.number}</p>
                  </div>

                  {/* Seat indicators */}
                  <div className="flex items-center space-x-1 sm:space-x-1.5 opacity-60">
                    {[...Array(table.seats || 2)].map((_, i) => (
                       <div key={i} className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${table.status === 'Occupied' ? 'bg-white' : table.status === 'Reserved' ? 'bg-amber-900' : 'bg-slate-300'} shadow-sm`}></div>
                    ))}
                  </div>

                  {table.status === 'Occupied' && (
                    <div className="absolute -top-1 -right-1 flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-white border border-emerald-500 shadow-sm"></span>
                    </div>
                  )}
                  
                  {table.status !== 'Occupied' && table.status !== 'Reserved' && (
                      <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 rounded-full transition-opacity"></div>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}

        {floors.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
             <Layers className="w-16 h-16 mb-4 opacity-10" />
             <p className="text-xl font-medium">No floors or tables configured.</p>
             {isAdmin && (
               <button onClick={() => navigate('/backend/floors')} className="mt-4 text-primary font-bold hover:underline">
                  Go to Configuration
               </button>
             )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FloorView;
