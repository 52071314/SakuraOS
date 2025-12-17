import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  Wifi, Battery, Volume2, Search, Power, RotateCcw, Menu, 
  X, Minus, Square, Command, Maximize2, CheckSquare, Flower2
} from 'lucide-react';
import { AppDefinition, WindowInstance, AppType } from './types';
import { SYSTEM_APPS, INITIAL_WALLPAPER, LOGO_URL } from './constants';
import { SettingsApp, GenericApp } from './components/Apps';
import { GlassContainer } from './components/UI';

const App: React.FC = () => {
  // --- State ---
  const [activeWallpaper, setActiveWallpaper] = useState(INITIAL_WALLPAPER);
  const [windows, setWindows] = useState<WindowInstance[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [installedApps, setInstalledApps] = useState<AppDefinition[]>(SYSTEM_APPS);

  // Dragging state
  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    windowId: string | null;
    startX: number;
    startY: number;
    initialX: number;
    initialY: number;
  }>({ isDragging: false, windowId: null, startX: 0, startY: 0, initialX: 0, initialY: 0 });

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  /**
   * Adaptive Layout Logic
   */
  useEffect(() => {
    const handleResize = () => {
      setWindows(prev => prev.map(w => {
         if (w.isMaximized) {
             return { 
                 ...w, 
                 width: window.innerWidth, 
                 height: window.innerHeight - 100 
             };
         }
         return w;
      }));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // --- App Installation Logic ---
  const installApp = (appItem: any) => {
    const newApp: AppDefinition = {
      id: appItem.id,
      name: appItem.name,
      icon: appItem.icon,
      type: appItem.type,
      component: GenericApp,
      width: 800,
      height: 600,
      description: appItem.description
    };
    
    if (!installedApps.find(a => a.id === newApp.id)) {
        setInstalledApps(prev => [...prev, newApp]);
    }
  };

  // --- Window Management ---

  const openApp = (appId: string) => {
    const appDef = installedApps.find(a => a.id === appId);
    if (!appDef) return;

    const existing = windows.find(w => w.appId === appId);
    if (existing) {
      focusWindow(existing.id);
      if (existing.isMinimized) {
        setWindows(prev => prev.map(w => w.id === existing.id ? { ...w, isMinimized: false } : w));
      }
      return;
    }

    const isMobile = window.innerWidth < 768;
    const initialWidth = isMobile ? window.innerWidth : (appDef.width || 600);
    const initialHeight = isMobile ? window.innerHeight - 140 : (appDef.height || 400);

    const newWindow: WindowInstance = {
      id: `win-${Date.now()}`,
      appId: appId,
      title: appDef.name,
      x: isMobile ? 0 : (100 + (windows.length * 30)),
      y: isMobile ? 0 : (50 + (windows.length * 30)),
      width: initialWidth,
      height: initialHeight,
      isMinimized: false,
      isMaximized: isMobile,
      zIndex: windows.length + 1
    };

    setWindows([...windows, newWindow]);
    setActiveWindowId(newWindow.id);
    setStartMenuOpen(false);
  };

  const closeWindow = (id: string) => {
    setWindows(prev => prev.filter(w => w.id !== id));
    if (activeWindowId === id) setActiveWindowId(null);
  };

  const toggleMinimize = (id: string) => {
    setWindows(prev => prev.map(w => w.id === id ? { ...w, isMinimized: !w.isMinimized } : w));
    if (activeWindowId === id) setActiveWindowId(null);
  };

  const toggleMaximize = (id: string) => {
    setWindows(prev => prev.map(w => w.id === id ? { 
        ...w, 
        isMaximized: !w.isMaximized,
        x: !w.isMaximized ? 0 : 100, 
        y: !w.isMaximized ? 0 : 50,
        width: !w.isMaximized ? window.innerWidth : 800, 
        height: !w.isMaximized ? window.innerHeight - 140 : 600 
    } : w));
  };

  const focusWindow = (id: string) => {
    setActiveWindowId(id);
    const maxZ = Math.max(...windows.map(w => w.zIndex), 0);
    setWindows(prev => prev.map(w => w.id === id ? { ...w, zIndex: maxZ + 1 } : w));
  };

  const minimizeAll = () => {
      setWindows(prev => prev.map(w => ({ ...w, isMinimized: true })));
      setActiveWindowId(null);
      setStartMenuOpen(false);
  };

  // --- Navigation Handlers ---
  const handleBack = () => {
    // "Go back to the previous page / Exit program"
    if (activeWindowId) {
        // If a program is open, exit it (close window)
        closeWindow(activeWindowId);
    } else {
        // If no program is open, default to browser reload or nothing
        window.location.reload();
    }
  };

  const handleHome = () => {
    // "Without stopping the program & Back to the home page"
    minimizeAll();
  };

  const handleEnter = () => {
    // "Confirm / Entry" - Opens the main menu/entry point
    setStartMenuOpen((prev) => !prev);
  };

  // --- Drag Logic ---
  const handleDragStart = (e: React.MouseEvent | React.TouchEvent, win: WindowInstance) => {
    if (win.isMaximized) return;
    
    if ('touches' in e) {
        // e.preventDefault(); 
    }

    focusWindow(win.id);
    
    let clientX, clientY;
    if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = (e as React.MouseEvent).clientX;
        clientY = (e as React.MouseEvent).clientY;
    }

    setDragState({
      isDragging: true,
      windowId: win.id,
      startX: clientX,
      startY: clientY,
      initialX: win.x,
      initialY: win.y
    });
  };

  const handleDragMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!dragState.isDragging || !dragState.windowId) return;

    let clientX, clientY;
    if ('touches' in e) {
       clientX = (e as TouchEvent).touches[0].clientX;
       clientY = (e as TouchEvent).touches[0].clientY;
    } else {
       clientX = (e as MouseEvent).clientX;
       clientY = (e as MouseEvent).clientY;
    }

    const dx = clientX - dragState.startX;
    const dy = clientY - dragState.startY;

    setWindows(prev => prev.map(w => w.id === dragState.windowId ? {
      ...w,
      x: dragState.initialX + dx,
      y: dragState.initialY + dy
    } : w));
  }, [dragState]);

  const handleDragEnd = useCallback(() => {
    setDragState(prev => ({ ...prev, isDragging: false, windowId: null }));
  }, []);

  useEffect(() => {
    if (dragState.isDragging) {
      window.addEventListener('mousemove', handleDragMove);
      window.addEventListener('mouseup', handleDragEnd);
      window.addEventListener('touchmove', handleDragMove, { passive: false });
      window.addEventListener('touchend', handleDragEnd);
    } else {
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleDragEnd);
      window.removeEventListener('touchmove', handleDragMove);
      window.removeEventListener('touchend', handleDragEnd);
    }
    return () => {
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleDragEnd);
      window.removeEventListener('touchmove', handleDragMove);
      window.removeEventListener('touchend', handleDragEnd);
    };
  }, [dragState.isDragging, handleDragMove, handleDragEnd]);


  // --- Render Helpers ---

  const renderWindow = (win: WindowInstance) => {
    const appDef = installedApps.find(a => a.id === win.appId);
    if (!appDef || win.isMinimized) return null;
    const Component = appDef.component;
    let props: any = {};
    if (win.appId === 'settings') {
        props = { onWallpaperChange: setActiveWallpaper };
    } else if (win.appId === 'store') {
        props = { onInstall: installApp, installedAppIds: installedApps.map(a => a.id) };
    } else {
        props = { name: appDef.name, type: appDef.type };
    }

    return (
      <div
        key={win.id}
        className={`absolute flex flex-col rounded-xl overflow-hidden shadow-2xl border border-white/40 bg-white/80 backdrop-blur-xl transition-all duration-75 ${win.isMaximized ? 'rounded-none' : ''}`}
        style={{
          left: win.isMaximized ? 0 : win.x,
          top: win.isMaximized ? 0 : win.y, 
          width: win.isMaximized ? '100%' : win.width,
          height: win.isMaximized ? 'calc(100% - 140px)' : win.height, 
          zIndex: win.zIndex,
          transform: `scale(${activeWindowId === win.id ? 1 : 0.98})`,
          opacity: activeWindowId === win.id ? 1 : 0.95,
        }}
        onMouseDown={() => focusWindow(win.id)}
        onTouchStart={() => focusWindow(win.id)}
      >
        <div 
          className="h-10 bg-glass-pink border-b border-white/30 flex items-center px-4 select-none touch-none"
          onMouseDown={(e) => handleDragStart(e, win)}
          onTouchStart={(e) => handleDragStart(e, win)}
        >
          <div className="flex items-center gap-2 mr-4">
             <button onClick={(e) => { e.stopPropagation(); closeWindow(win.id); }} className="w-3.5 h-3.5 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center group shadow-sm"><X size={8} className="text-red-900 opacity-0 group-hover:opacity-100" strokeWidth={3} /></button>
             <button onClick={(e) => { e.stopPropagation(); toggleMinimize(win.id); }} className="w-3.5 h-3.5 rounded-full bg-yellow-500 hover:bg-yellow-600 flex items-center justify-center group shadow-sm"><Minus size={8} className="text-yellow-900 opacity-0 group-hover:opacity-100" strokeWidth={3} /></button>
             <button onClick={(e) => { e.stopPropagation(); toggleMaximize(win.id); }} className="w-3.5 h-3.5 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center group shadow-sm"><Maximize2 size={8} className="text-green-900 opacity-0 group-hover:opacity-100" strokeWidth={3} /></button>
          </div>
          <div className="flex-1 flex items-center justify-center md:justify-start gap-2 text-sm font-medium text-gray-700 pointer-events-none opacity-80">
             <appDef.icon size={14} />
             <span className="truncate">{win.title}</span>
          </div>
        </div>
        <div className="flex-1 overflow-auto bg-white/50 relative">
          <Component {...props} />
        </div>
      </div>
    );
  };

  return (
    <div className="w-screen h-screen overflow-hidden relative font-sans text-gray-900 select-none bg-white">
      {/* Wallpaper */}
      <img 
        src={activeWallpaper} 
        alt="Wallpaper" 
        className="absolute inset-0 w-full h-full object-cover -z-10 object-top"
      />
      
      {/* Logo (Top Left) */}
      <div className="absolute top-2 left-3 z-50 pointer-events-none">
          <div className="relative group">
              <img src={LOGO_URL} alt="System Logo" className="w-16 h-16 object-contain drop-shadow-lg pointer-events-auto hover:scale-110 transition-transform rounded-xl bg-white/20 backdrop-blur-sm p-1 border border-white/30" />
          </div>
      </div>
      
      {/* Desktop Icons (Aligned below logo - Shifted down to accommodate logo) */}
      <div className="absolute top-24 left-6 z-0 flex flex-col gap-6">
        {installedApps.filter(app => app.id === 'browser').map(app => (
             <div 
                key={app.id}
                onClick={() => openApp(app.id)}
                className="flex flex-col items-center gap-2 group cursor-pointer transition-all hover:scale-105 active:scale-95"
             >
                 <div className="w-16 h-16 bg-white/40 rounded-[2rem] shadow-sm flex items-center justify-center backdrop-blur-sm border border-white/50">
                    <app.icon size={32} className="text-gray-700 opacity-80" />
                 </div>
                 <span className="text-gray-600 text-sm font-medium drop-shadow-md">{app.name}</span>
             </div>
        ))}
      </div>

      {/* Status Bar (Top Right) */}
      <div className="absolute top-4 right-6 z-50 flex items-center gap-4 text-gray-800">
            <Volume2 size={20} />
            <Wifi size={20} />
            <Battery size={20} />
            <span className="text-lg font-medium">{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>

      {/* Windows Layer */}
      <div className="absolute inset-0 z-10 pointer-events-none">
          <div className="w-full h-full relative pointer-events-auto">
             {windows.map(renderWindow)}
          </div>
      </div>

      {/* Start Menu Overlay */}
      {startMenuOpen && (
          <div className="absolute bottom-32 left-1/2 -translate-x-1/2 w-80 bg-white/90 backdrop-blur-2xl border border-white/50 rounded-3xl shadow-2xl p-4 flex flex-col gap-2 animate-in fade-in slide-in-from-bottom-4 z-50">
                <div className="p-4 bg-pink-50 rounded-2xl mb-2 text-center">
                   <img src={LOGO_URL} alt="Profile" className="w-16 h-16 rounded-full mx-auto mb-2 border-2 border-white shadow-md bg-white" />
                   <h3 className="font-bold text-gray-800">Welcome</h3>
                </div>
                <div className="grid grid-cols-4 gap-4 p-2">
                    {installedApps.map(app => (
                        <button key={app.id} onClick={() => openApp(app.id)} className="flex flex-col items-center gap-1 hover:scale-105 transition-transform">
                            <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-pink-500">
                                <app.icon size={24}/>
                            </div>
                            <span className="text-[10px] text-gray-600 truncate w-full text-center">{app.name}</span>
                        </button>
                    ))}
                </div>
                <button onClick={() => window.location.reload()} className="mt-2 w-full py-3 text-red-500 bg-red-50 rounded-xl font-medium hover:bg-red-100">Restart System</button>
          </div>
      )}

      {/* Navigation Controls (Back, Home, Enter) */}
      <div className="absolute bottom-28 left-0 right-0 flex justify-center items-end gap-24 z-40 pointer-events-none">
         {/* Back / Refresh / Exit */}
         <button 
            onClick={handleBack}
            className="pointer-events-auto p-4 rounded-full hover:bg-white/20 transition-all active:scale-90 group"
            title="Back / Exit Program"
            aria-label="Back"
         >
            <RotateCcw size={40} className="text-gray-800 drop-shadow-md group-hover:text-pink-600 transition-colors" strokeWidth={2} />
         </button>

         {/* Home / Flower / Minimize All */}
         <button 
            onClick={handleHome}
            className="pointer-events-auto p-2 transition-all hover:scale-110 active:scale-90 group -mb-2" 
            title="Home"
            aria-label="Home"
         >
            <Flower2 size={64} className="text-gray-800 drop-shadow-lg group-hover:text-pink-500 transition-colors" strokeWidth={1.5} />
         </button>

         {/* Enter / Check / Start Menu */}
         <button 
            onClick={handleEnter}
            className="pointer-events-auto p-4 rounded-full hover:bg-white/20 transition-all active:scale-90 group"
            title="Confirm / Enter"
            aria-label="Enter"
         >
            <CheckSquare size={40} className="text-gray-800 drop-shadow-md group-hover:text-pink-600 transition-colors" strokeWidth={2} />
         </button>
      </div>

      {/* Bottom Dock */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-[#fff0f5] rounded-t-[3rem] shadow-[0_-10px_40px_rgba(0,0,0,0.05)] flex items-center justify-center gap-8 md:gap-16 z-30 px-8">
          {/* Dock Icons: Folder, Ghost (Store), Gemini, Settings */}
          {[
              { id: 'files', icon: 'Folder' },
              { id: 'store', icon: 'Ghost' },
              { id: 'gemini', icon: 'Sparkles' },
              { id: 'settings', icon: 'Settings' }
          ].map((item) => {
              const app = installedApps.find(a => a.id === item.id);
              if (!app) return null;
              const isActive = windows.some(w => w.appId === app.id && !w.isMinimized);
              
              return (
                  <button 
                    key={app.id}
                    onClick={() => openApp(app.id)}
                    className={`relative p-3 transition-all duration-300 hover:-translate-y-2 group ${isActive ? 'text-pink-600' : 'text-gray-400'}`}
                  >
                      <app.icon size={32} strokeWidth={isActive ? 2.5 : 2} className="group-hover:text-pink-500 transition-colors" />
                      {isActive && <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-pink-500 rounded-full"></div>}
                  </button>
              );
          })}
      </div>

    </div>
  );
};

export default App;