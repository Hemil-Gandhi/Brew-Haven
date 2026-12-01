import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useAppStore, { socket } from '../../store/useAppStore';
import { 
  CheckCircle2, 
  Clock, 
  Check, 
  ArrowRight,
  ArrowLeft,
  Monitor,
  Bell,
  LogOut,
  Timer,
  AlertCircle,
  Volume2,
  VolumeX
} from 'lucide-react';

const DISMISSED_ORDERS_KEY = 'kitchenDismissedOrders';
const DISMISSED_ITEMS_KEY = 'kitchenDismissedItems';

const readStoredSet = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const playOrderChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [880, 1174.66]; // A5 -> D6 café bell chime
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.44);
    });
    setTimeout(() => {
      if (ctx.state !== 'closed') ctx.close().catch(() => {});
    }, 1000);
  } catch {
    // Ignore audio errors if browser blocks autoplay before user interaction
  }
};

const KitchenDisplay = () => {
  const navigate = useNavigate();
  const { orders, fetchOrders, updateOrderStatus, logout } = useAppStore();
  const [kitchenOrders, setKitchenOrders] = useState([]);
  const [filterType, setFilterType] = useState('All');
  const [now, setNow] = useState(new Date());
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('kitchenSound') !== 'false');
  const [newOrderAlert, setNewOrderAlert] = useState(null);
  const [dismissedOrderIds, setDismissedOrderIds] = useState(() => readStoredSet(DISMISSED_ORDERS_KEY));
  const [dismissedItemKeys, setDismissedItemKeys] = useState(() => readStoredSet(DISMISSED_ITEMS_KEY));
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    localStorage.setItem('kitchenSound', String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    localStorage.setItem(DISMISSED_ORDERS_KEY, JSON.stringify(dismissedOrderIds));
  }, [dismissedOrderIds]);

  useEffect(() => {
    localStorage.setItem(DISMISSED_ITEMS_KEY, JSON.stringify(dismissedItemKeys));
  }, [dismissedItemKeys]);

  // Live timer for elapsed time
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchOrders();
    
    socket.on('order_received', (order) => {
      setKitchenOrders(prev => {
        if (prev.some(o => o._id === order._id)) return prev;
        return [order, ...prev];
      });
      if (soundEnabledRef.current) {
        playOrderChime();
      }
      setNewOrderAlert(order);
    });

    socket.on('order_status_updated', (data) => {
      setKitchenOrders(prev => prev.map(o => o._id === data._id ? data : o));
    });

    return () => {
      socket.off('order_received');
      socket.off('order_status_updated');
    };
  }, [fetchOrders]);

  useEffect(() => {
    if (!newOrderAlert) return undefined;
    const timer = setTimeout(() => setNewOrderAlert(null), 5000);
    return () => clearTimeout(timer);
  }, [newOrderAlert]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) {
      playOrderChime();
    }
  };

  useEffect(() => {
    // Keep open + completed orders until explicitly dismissed via Done
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setKitchenOrders(orders.filter(o => o.status === 'Open' || o.status === 'Completed'));
  }, [orders]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Move either a single clicked item or all items currently in `currentStage`
  const moveOrderStage = async (orderId, currentStage, itemId = null, itemIndex = null) => {
    const order = kitchenOrders.find(o => o._id === orderId);
    if (!order) return;

    const stages = ['To Cook', 'Preparing', 'Completed'];
    const updatedItems = order.items.map((item, idx) => {
      const status = item.kitchenStatus || 'To Cook';
      const isTargetItem = itemId !== null
        ? (item._id ? item._id === itemId : idx === itemIndex)
        : status === currentStage;

      if (!isTargetItem) return item;
      const currentIdx = stages.indexOf(status);
      const nextStage = currentIdx >= 0 && currentIdx < stages.length - 1
        ? stages[currentIdx + 1]
        : 'Completed';
      return { ...item, kitchenStatus: nextStage };
    });

    const isOrderComplete = updatedItems.every(i => i.kitchenStatus === 'Completed');
    const updateData = { items: updatedItems };
    if (isOrderComplete) {
      updateData.status = 'Completed';
    }

    // Optimistic UI update so clicked item moves immediately between columns
    setKitchenOrders(prev =>
      prev.map(o => (o._id === orderId ? { ...o, ...updateData } : o))
    );

    try {
      await updateOrderStatus(orderId, updateData);
    } catch {
      console.error('Failed to update kitchen status');
      fetchOrders();
    }
  };

  // Remove a ticket from the Completed column when staff clicks "Done"
  const handleDismissCompleted = async (order) => {
    const completedKeys = [];
    const updatedItems = order.items.map((item, idx) => {
      if ((item.kitchenStatus || 'To Cook') === 'Completed') {
        completedKeys.push(`${order._id}:${item._id || idx}`);
        return { ...item, kitchenDismissed: true };
      }
      return item;
    });

    const allItemsCompletedAndDismissed = updatedItems.every(
      item => (item.kitchenStatus || 'To Cook') === 'Completed' || item.kitchenDismissed
    );

    if (completedKeys.length > 0) {
      setDismissedItemKeys(prev => [...new Set([...prev, ...completedKeys])]);
    }
    if (allItemsCompletedAndDismissed) {
      setDismissedOrderIds(prev => (prev.includes(order._id) ? prev : [...prev, order._id]));
    }

    const updateData = {
      items: updatedItems,
      ...(allItemsCompletedAndDismissed ? { kitchenDismissed: true } : {}),
    };

    setKitchenOrders(prev =>
      prev.map(o => (o._id === order._id ? { ...o, ...updateData } : o))
    );

    try {
      await updateOrderStatus(order._id, updateData);
    } catch {
      console.error('Failed to dismiss completed kitchen order');
    }
  };

  // Split orders per stage by item status so clicking one item transfers only that item
  const getStageTickets = (stage) => {
    return kitchenOrders
      .filter((o) => {
        if (filterType !== 'All' && o.type !== filterType) return false;
        if (o.kitchenDismissed || dismissedOrderIds.includes(o._id)) return false;
        return true;
      })
      .map((o) => {
        const stageItems = (o.items || [])
          .map((item, idx) => ({ item, idx }))
          .filter(({ item, idx }) => {
            const status = item.kitchenStatus || 'To Cook';
            if (status !== stage) return false;
            if (stage === 'Completed') {
              const itemKey = `${o._id}:${item._id || idx}`;
              if (item.kitchenDismissed || dismissedItemKeys.includes(itemKey)) return false;
            }
            return true;
          });
        return { order: o, stageItems };
      })
      .filter(({ stageItems }) => stageItems.length > 0);
  };

  const formatElapsedTime = (createdAt) => {
    const elapsedMs = now - new Date(createdAt);
    const totalMins = Math.floor(elapsedMs / 60000);
    const secs = Math.floor((elapsedMs % 60000) / 1000);
    return {
      text: `${totalMins}m ${secs}s`,
      isDelayed: totalMins >= 15,
      isWarning: totalMins >= 10 && totalMins < 15
    };
  };

  return (
    <div className="h-screen bg-secondary-dark flex flex-col text-slate-100 overflow-hidden font-sans">
      {/* Navbar */}
      <header className="px-3 sm:px-6 py-3 sm:py-4 bg-[#241A14] border-b border-secondary-light/30 shadow-2xl relative z-10">
        <div className="flex items-center justify-between mb-3 sm:mb-0">
          <div className="flex items-center space-x-2 sm:space-x-4">
             <button 
               onClick={() => navigate('/backend')}
               className="p-2 sm:p-2.5 bg-slate-700 hover:bg-slate-600 rounded-xl transition-all border border-slate-600 text-white shadow-lg"
               title="Back to Dashboard"
             >
               <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
             </button>
             <img src="/brew_haven_logo.png" alt="Brew Haven" className="w-9 h-9 sm:w-12 sm:h-12 rounded-2xl object-contain bg-white/10 p-0.5 shadow-lg shadow-primary/30" />
             <div>
                <h1 className="text-sm sm:text-xl font-black tracking-tighter leading-none text-white">Kitchen Display</h1>
                <div className="flex items-center space-x-2 mt-0.5 sm:mt-1">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                  <p className="text-[9px] sm:text-[10px] text-emerald-400 font-bold uppercase tracking-widest">Live Sync</p>
                </div>
             </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
             <div className="hidden sm:flex flex-col items-end mr-1 sm:mr-3">
               <span className="text-xs sm:text-sm font-bold text-slate-300">{now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}</span>
               <span className="text-[10px] sm:text-xs text-slate-500 font-black tracking-widest">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
             </div>
             <button
               onClick={toggleSound}
               className={`flex items-center space-x-1.5 p-2 sm:px-3.5 sm:py-2.5 rounded-xl transition-all border text-xs sm:text-sm font-bold ${
                 soundEnabled
                   ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                   : 'bg-slate-700/80 border-slate-600 text-slate-400 hover:text-white'
               }`}
               title={soundEnabled ? 'Mute new order alerts' : 'Enable new order chime'}
             >
               {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
               <span className="hidden sm:inline">{soundEnabled ? 'Sound On' : 'Muted'}</span>
             </button>
             <button onClick={handleLogout} className="flex items-center space-x-2 p-2 sm:px-4 sm:py-2.5 bg-slate-700 hover:bg-slate-600 rounded-xl transition-all border border-slate-600 text-sm font-bold text-white">
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
             </button>
          </div>
        </div>

        {/* New Order Toast Notification */}
        {newOrderAlert && (
          <div className="mt-2 sm:mt-3 flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs sm:text-sm font-bold animate-slide-up">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-300 animate-bounce" />
              <span>
                New {newOrderAlert.type || 'Order'} #{newOrderAlert.orderNumber}
                {newOrderAlert.tableId?.number ? ` • Table ${newOrderAlert.tableId.number}` : ''}
              </span>
            </div>
            <button
              onClick={() => setNewOrderAlert(null)}
              className="text-emerald-200/80 hover:text-white text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Filter Toggle Group - scrollable on mobile */}
        <div className="flex items-center bg-slate-900/50 p-1 rounded-xl border border-slate-700 overflow-x-auto no-scrollbar">
          {['All', 'Dine-in', 'Self-order', 'Takeaway'].map(type => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-4 sm:px-6 py-2 rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                filterType === type 
                ? 'bg-primary text-white shadow-lg shadow-primary/20 scale-[1.02]' 
                : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </header>

      {/* Main Board */}
      <div className="flex-1 overflow-x-auto overflow-y-auto sm:overflow-y-hidden flex flex-col sm:flex-row p-3 sm:p-6 gap-4 sm:gap-5 scrollbar-dark">
        {['To Cook', 'Preparing', 'Completed'].map((stage, idx) => {
          const tickets = getStageTickets(stage);
          return (
          <div key={stage} className="sm:flex-1 min-w-0 sm:min-w-[280px] lg:min-w-0 bg-slate-800/40 rounded-2xl sm:rounded-[2.5rem] border border-slate-700/50 p-4 sm:p-6 flex flex-col shadow-inner">
            <div className="flex items-center justify-between mb-6 px-2">
               <div className="flex items-center space-x-3">
                  <span className={`w-3 h-3 rounded-full ${
                    idx === 0 ? 'bg-rose-500' : idx === 1 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}></span>
                  <h3 className="text-xl font-black uppercase tracking-wider">{stage}</h3>
               </div>
               <span className="bg-slate-900 px-4 py-1.5 rounded-full text-[10px] font-black border border-slate-700 tracking-widest text-slate-300">
                 {tickets.length} TICKETS
               </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-5 pr-2 custom-scrollbar">
              {tickets.map(({ order, stageItems }) => {
                const time = formatElapsedTime(order.createdAt);
                const completedCount = order.items.filter(i => i.kitchenStatus === 'Completed').length;
                
                return (
                <div key={`${stage}-${order._id}`} className={`bg-slate-800 p-6 rounded-3xl border shadow-xl animate-slide-up relative overflow-hidden group transition-all ${
                  time.isDelayed && stage !== 'Completed' ? 'border-rose-500/50 shadow-rose-500/10' : 'border-slate-700'
                }`}>
                  {/* Progress Line */}
                  <div className={`absolute top-0 left-0 w-1.5 h-full ${
                    idx === 0 ? 'bg-rose-500' : idx === 1 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}></div>

                  <div className="flex justify-between items-start mb-5 gap-2">
                     <div className="min-w-0">
                        <div className="flex items-center space-x-3 mb-1 flex-wrap gap-y-1">
                          <p className="text-2xl font-black text-white leading-none">#{order.orderNumber}</p>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${
                            order.type === 'Self-order' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-slate-700 text-slate-300'
                          }`}>
                            {order.type}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                          Table {order.tableId?.number || 'N/A'}
                        </p>
                     </div>
                     {stage === 'Completed' ? (
                       <button
                         onClick={() => handleDismissCompleted(order)}
                         className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-emerald-500/20 active:scale-95 flex-shrink-0"
                         title="Remove order from Completed list"
                       >
                         <Check className="w-4 h-4" />
                         <span>Done</span>
                       </button>
                     ) : (
                       <button 
                         onClick={() => moveOrderStage(order._id, stage)}
                         className="p-3 bg-primary/10 text-primary rounded-2xl hover:bg-primary hover:text-white transition-all border border-primary/20 group-hover:scale-105 flex-shrink-0"
                         title={`Move all ${stage} items to ${stage === 'To Cook' ? 'Preparing' : 'Completed'}`}
                       >
                         <ArrowRight className="w-5 h-5" />
                       </button>
                     )}
                  </div>

                  {/* Order Progress Visualization */}
                  <div className="mb-5">
                    <div className="flex justify-between mb-2">
                       <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Order Progress</span>
                       <span className="text-[10px] font-bold text-white tracking-widest">
                         {completedCount}/{order.items.length}
                       </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden flex border border-slate-700/50">
                       <div 
                         className={`h-full transition-all duration-700 ${
                           idx === 0 ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]' : 
                           idx === 1 ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 
                           'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                         }`}
                         style={{ width: `${order.items.length ? (completedCount / order.items.length) * 100 : 0}%` }}
                       ></div>
                    </div>
                  </div>

                  {/* Items in this stage */}
                  <div className="space-y-2">
                     {stageItems.map(({ item, idx: itemIdx }) => {
                       const isCompletedStage = stage === 'Completed';
                       return (
                       <button
                         type="button"
                         key={item._id || itemIdx}
                         disabled={isCompletedStage}
                         onClick={() => !isCompletedStage && moveOrderStage(order._id, stage, item._id || null, itemIdx)}
                         className={`w-full text-left flex items-center justify-between p-3.5 rounded-2xl transition-all border ${
                            isCompletedStage
                            ? 'bg-emerald-500/10 border-emerald-500/20 cursor-default'
                            : 'bg-white/5 border-white/10 hover:border-primary/50 hover:bg-white/10 cursor-pointer active:scale-[0.99]'
                         }`}
                         title={isCompletedStage ? 'Item ready' : `Click to move to ${stage === 'To Cook' ? 'Preparing' : 'Completed'}`}
                       >
                          <div className="flex items-center space-x-4 min-w-0">
                             <span className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center font-black text-lg text-primary shadow-inner border border-slate-700/50 flex-shrink-0">
                                {item.quantity}
                             </span>
                             <div className="min-w-0">
                                <p className={`font-bold text-sm truncate ${isCompletedStage ? 'text-emerald-200' : 'text-slate-100'}`}>
                                  {item.name}
                                </p>
                                {item.variant && <p className="text-[10px] font-black text-primary uppercase tracking-widest mt-0.5">{item.variant}</p>}
                             </div>
                          </div>
                          {isCompletedStage ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                          ) : (
                            <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                          )}
                       </button>
                       );
                     })}
                  </div>

                  {/* Footer with Live SLA Tracker or Done Action */}
                  <div className="mt-6 pt-5 border-t border-slate-700 flex justify-between items-center bg-slate-900/50 -mx-6 -mb-6 px-6 pb-6 rounded-b-3xl">
                     {stage === 'Completed' ? (
                       <button
                         onClick={() => handleDismissCompleted(order)}
                         className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500 hover:text-white transition-all active:scale-95"
                       >
                          <Check className="w-4 h-4" />
                          <span className="text-xs font-black tracking-widest uppercase">Done</span>
                       </button>
                     ) : (
                       <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg border ${
                         time.isDelayed ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 
                         time.isWarning ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 
                         'bg-slate-800 border-slate-700 text-slate-300'
                       }`}>
                          {time.isDelayed ? <AlertCircle className="w-4 h-4 animate-pulse" /> : <Timer className="w-4 h-4" />}
                          <span className="text-xs font-black tracking-widest">{time.text}</span>
                       </div>
                     )}
                     <div className="flex items-center space-x-2 text-slate-500">
                        <Clock className="w-4 h-4" />
                        <span className="text-xs font-bold">{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                     </div>
                  </div>
                </div>
              )})}
              
              {tickets.length === 0 && (
                <div className="h-48 flex flex-col items-center justify-center text-slate-700 border-2 border-dashed border-slate-700/50 rounded-[2rem] bg-slate-800/20">
                   <Monitor className="w-12 h-12 mb-3 opacity-20" />
                   <p className="font-black text-xs uppercase tracking-widest opacity-40">No Tickets</p>
                </div>
              )}
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
};

export default KitchenDisplay;
