import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  Wifi, Battery, Volume2, Search, Power, RotateCcw, Menu, 
  X, Minus, Square, Command
} from 'lucide-react';
import { AppDefinition, WindowInstance, AppType } from './types';
import { SYSTEM_APPS, INITIAL_WALLPAPER, LOGO_URL } from './constants';
import { SettingsApp } from './components/Apps';
import { GlassContainer } from './components/UI';

// --- Types needed for App.tsx scope ---
interface Position { x: number; y: number; }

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

  // --- Window Management ---

  const openApp = (appId: string) => {
    const appDef = installedApps.find(a => a.id === appId);
    if (!appDef) return;

    // Check if already open
    const existing = windows.find(w => w.appId === appId);
    if (existing) {
      focusWindow(existing.id);
      if (existing.isMinimized) {
        setWindows(prev => prev.map(w => w.id === existing.id ? { ...w, isMinimized: false } : w));
      }
      return;
    }

    const newWindow: WindowInstance = {
      id: `win-${Date.now()}`,
      appId: appId,
      title: appDef.name,
      x: 100 + (windows.length * 30),
      y: 80 + (windows.length * 30),
      width: appDef.width || 600,
      height: appDef.height || 400,
      isMinimized: false,
      isMaximized: false,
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
        y: !w.isMaximized ? 0 : 80,
        width: !w.isMaximized ? window.innerWidth : 600, // naive restore
        height: !w.isMaximized ? window.innerHeight - 100 : 400 
    } : w));
  };

  const focusWindow = (id: string) => {
    setActiveWindowId(id);
    // Bring to front logic (max Z)
    const maxZ = Math.max(...windows.map(w => w.zIndex), 0);
    setWindows(prev => prev.map(w => w.id === id ? { ...w, zIndex: maxZ + 1 } : w));
  };

  // --- Drag Logic ---
  const handleMouseDown = (e: React.MouseEvent, win: WindowInstance) => {
    if (win.isMaximized) return;
    e.preventDefault();
    focusWindow(win.id);
    setDragState({
      isDragging: true,
      windowId: win.id,
      startX: e.clientX,
      startY: e.clientY,
      initialX: win.x,
      initialY: win.y
    });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (dragState.isDragging && dragState.windowId) {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      setWindows(prev => prev.map(w => w.id === dragState.windowId ? {
        ...w,
        x: dragState.initialX + dx,
        y: dragState.initialY + dy
      } : w));
    }
  }, [dragState]);

  const handleMouseUp = useCallback(() => {
    setDragState(prev => ({ ...prev, isDragging: false, windowId: null }));
  }, []);

  useEffect(() => {
    if (dragState.isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState.isDragging, handleMouseMove, handleMouseUp]);


  // --- Render Helpers ---

  const renderWindow = (win: WindowInstance) => {
    const appDef = installedApps.find(a => a.id === win.appId);
    if (!appDef || win.isMinimized) return null;

    const Component = appDef.component;

    // Inject wallpaper setter props if it's the Settings app
    const props = win.appId === 'settings' ? { onWallpaperChange: setActiveWallpaper } : {};

    return (
      <div
        key={win.id}
        className="absolute flex flex-col rounded-xl overflow-hidden shadow-2xl border border-white/40 bg-white/80 backdrop-blur-xl transition-all duration-75"
        style={{
          left: win.isMaximized ? 0 : win.x,
          top: win.isMaximized ? 32 : win.y, // 32px offset for top bar if maximized, though naive
          width: win.width,
          height: win.height,
          zIndex: win.zIndex,
          transform: `scale(${activeWindowId === win.id ? 1 : 0.99})`, // subtle depth
          opacity: activeWindowId === win.id ? 1 : 0.95,
        }}
        onMouseDown={() => focusWindow(win.id)}
      >
        {/* Title Bar */}
        <div 
          className="h-9 bg-glass-pink border-b border-white/30 flex items-center justify-between px-3 cursor-default select-none"
          onMouseDown={(e) => handleMouseDown(e, win)}
        >
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
             <appDef.icon size={14} />
             <span>{win.title}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={(e) => { e.stopPropagation(); toggleMinimize(win.id); }} className="p-1 hover:bg-white/50 rounded text-gray-600"><Minus size={14}/></button>
            <button onClick={(e) => { e.stopPropagation(); toggleMaximize(win.id); }} className="p-1 hover:bg-white/50 rounded text-gray-600"><Square size={12}/></button>
            <button onClick={(e) => { e.stopPropagation(); closeWindow(win.id); }} className="p-1 hover:bg-red-500 hover:text-white rounded text-gray-600"><X size={14}/></button>
          </div>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-auto bg-white/50 relative">
          <Component {...props} />
        </div>
      </div>
    );
  };

  return (
    <div className="w-screen h-screen overflow-hidden relative font-sans text-gray-900 select-none">
      {/* Wallpaper */}
      <img 
        src={activeWallpaper} 
        alt="Wallpaper" 
        className="absolute inset-0 w-full h-full object-cover -z-10 transition-all duration-1000"
      />
      
      {/* Desktop Icons (Grid) */}
      <div className="absolute top-12 left-4 grid grid-flow-row gap-6 auto-rows-max z-0">
        {installedApps.filter(app => app.type !== AppType.SYSTEM).map(app => (
             <div 
                key={app.id}
                onDoubleClick={() => openApp(app.id)}
                className="flex flex-col items-center gap-1 w-20 group cursor-pointer hover:bg-white/20 p-2 rounded-lg transition-colors"
             >
                 <div className="w-12 h-12 bg-white/20 rounded-xl shadow-lg flex items-center justify-center backdrop-blur-sm group-hover:scale-110 transition-transform">
                    <app.icon size={28} className="text-white drop-shadow-md" />
                 </div>
                 <span className="text-white text-xs font-medium drop-shadow-md text-center line-clamp-2">{app.name}</span>
             </div>
        ))}
      </div>

      {/* Windows Layer */}
      <div className="absolute inset-0 z-10 pointer-events-none">
          <div className="w-full h-full relative pointer-events-auto">
             {windows.map(renderWindow)}
          </div>
      </div>

      {/* Top Dock Bar */}
      <div className="absolute top-2 left-2 right-2 h-10 rounded-xl bg-glass-pink backdrop-blur-md border border-white/30 shadow-lg flex items-center justify-between px-3 z-50 text-gray-800">
         
         {/* Left: Logo & Menu */}
         <div className="relative">
             <button 
                onClick={() => setStartMenuOpen(!startMenuOpen)}
                className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white/40 transition-colors"
             >
                 <img src={LOGO_URL} alt="Logo" className="w-6 h-6 rounded-full" />
                 <span className="font-bold text-sm tracking-wide hidden sm:block">SakuraOS</span>
             </button>

             {/* Start Menu Dropdown */}
             {startMenuOpen && (
                 <div className="absolute top-12 left-0 w-56 bg-white/80 backdrop-blur-xl border border-white/40 rounded-xl shadow-2xl p-2 flex flex-col gap-1 animate-in fade-in slide-in-from-top-2">
                     <button onClick={() => openApp('files')} className="flex items-center gap-3 px-3 py-2 hover:bg-pink-100 rounded-lg text-sm text-left">
                         <div className="bg-yellow-100 p-1.5 rounded-md"><Command size={16} className="text-yellow-600"/></div> File Management
                     </button>
                     <button onClick={() => openApp('browser')} className="flex items-center gap-3 px-3 py-2 hover:bg-pink-100 rounded-lg text-sm text-left">
                         <div className="bg-blue-100 p-1.5 rounded-md"><Search size={16} className="text-blue-600"/></div> Browser
                     </button>
                     <button onClick={() => openApp('store')} className="flex items-center gap-3 px-3 py-2 hover:bg-pink-100 rounded-lg text-sm text-left">
                         <div className="bg-purple-100 p-1.5 rounded-md"><Menu size={16} className="text-purple-600"/></div> App List
                     </button>
                     <div className="h-px bg-gray-300 my-1"></div>
                     <button onClick={() => window.location.reload()} className="flex items-center gap-3 px-3 py-2 hover:bg-red-100 rounded-lg text-sm text-left">
                         <RotateCcw size={16} className="text-red-500"/> Restart
                     </button>
                     <button onClick={() => alert("System shutdown simulated.")} className="flex items-center gap-3 px-3 py-2 hover:bg-red-100 rounded-lg text-sm text-left">
                         <Power size={16} className="text-red-500"/> Shut Down
                     </button>
                 </div>
             )}
         </div>

         {/* Right: Status & Running Apps */}
         <div className="flex items-center gap-4">
            {/* Running Apps (Mini) */}
            <div className="hidden md:flex gap-2 mr-4 border-r border-gray-400/30 pr-4">
                {windows.map(w => (
                     <div key={w.id} className="text-xs px-2 py-0.5 bg-white/30 rounded border border-white/20 truncate max-w-[80px]">
                         {w.title}
                     </div>
                ))}
            </div>

            <div className="flex items-center gap-3 text-xs font-medium">
                <Volume2 size={16} />
                <Wifi size={16} />
                <Battery size={16} />
                <span>{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <span className="hidden sm:block">{currentTime.toLocaleDateString()}</span>
            </div>
         </div>
      </div>

      {/* Bottom Dock Bar */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50">
          <GlassContainer className="flex items-center gap-2 p-2 px-4 h-16 transition-all hover:scale-105">
              {installedApps.filter(app => app.type === AppType.SYSTEM).map(app => (
                  <button 
                    key={app.id}
                    onClick={() => openApp(app.id)}
                    className="relative group p-2 rounded-xl transition-all hover:bg-white/40 hover:-translate-y-2"
                  >
                      <div className="w-10 h-10 flex items-center justify-center">
                          <app.icon className={`w-8 h-8 ${
                              app.id === 'gemini' ? 'text-pink-600 animate-pulse' : 'text-gray-700'
                          }`} />
                      </div>
                      {/* Tooltip */}
                      <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-black/70 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                          {app.name}
                      </span>
                      {/* Active Indicator */}
                      {windows.some(w => w.appId === app.id) && (
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-gray-800 rounded-full"></div>
                      )}
                  </button>
              ))}
          </GlassContainer>
      </div>

    </div>
  );
};

export default App;
