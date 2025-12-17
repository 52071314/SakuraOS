import React, { useState, useEffect, useRef } from 'react';
import { 
  Folder, File, Cloud, Upload, Download, RefreshCw, Smartphone, 
  Monitor, Tablet, HardDrive, Play, Search, Send, Image as ImageIcon, Video as VideoIcon, Mic, Loader2,
  CheckCircle, Box, ArrowLeft
} from 'lucide-react';
import { FileItem, ConnectionType, ChatMessage, AppType } from '../types';
import { MOCK_FILES, MOCK_APP_STORE_ITEMS } from '../constants';
import { Button, GlassContainer, Input } from './UI';
import * as GeminiService from '../services/geminiService';

// Helpers for Audio Decoding (Gemini 2.5 TTS returns raw PCM)
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// --- Generic App for Installed Items ---
export const GenericApp: React.FC<{ name: string; type: AppType }> = ({ name, type }) => {
  return (
    <div className="flex flex-col h-full items-center justify-center bg-gray-100 text-gray-800 p-8">
      <div className="bg-white p-8 rounded-2xl shadow-xl flex flex-col items-center gap-4 max-w-sm w-full">
        <Box size={64} className="text-pink-500" />
        <h1 className="text-2xl font-bold text-center">{name}</h1>
        <p className="text-gray-500 text-center text-sm">
          This is a simulated {type} application running on SakuraOS.
        </p>
        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden mt-4">
          <div className="h-full bg-pink-500 w-2/3 animate-pulse"></div>
        </div>
        <span className="text-xs text-gray-400">Status: Running</span>
      </div>
    </div>
  );
};

// --- File Manager App ---
export const FileManagerApp: React.FC = () => {
  const [currentPath, setCurrentPath] = useState<string | null>(null);
  const [files, setFiles] = useState<FileItem[]>(MOCK_FILES);
  const [connection, setConnection] = useState<ConnectionType>(ConnectionType.LOCAL);
  const [isSyncing, setIsSyncing] = useState(false);

  const displayedFiles = files.filter(f => f.parentId === currentPath);
  const currentFolder = files.find(f => f.id === currentPath);

  const handleSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 2000); // Simulate sync
  };

  return (
    <div className="flex flex-col h-full text-gray-800">
      <div className="flex items-center justify-between p-3 border-b border-white/30 bg-white/20">
        <div className="flex gap-2 items-center">
          <Button variant="secondary" onClick={() => setCurrentPath(null)} disabled={!currentPath} className="text-sm py-1.5 px-3">
             <ArrowLeft size={16} />
             <span className="hidden sm:inline">Back</span>
          </Button>
          {currentFolder && <span className="flex items-center text-sm font-semibold truncate max-w-[150px]">/ {currentFolder.name}</span>}
        </div>
        <div className="flex gap-2 items-center">
            <select 
                value={connection} 
                onChange={(e) => setConnection(e.target.value as ConnectionType)}
                className="bg-white/50 rounded-lg p-1.5 text-xs sm:text-sm border-none outline-none"
            >
                <option value={ConnectionType.LOCAL}>Local</option>
                <option value={ConnectionType.FTP}>FTP</option>
                <option value={ConnectionType.WEBDAV}>WebDAV</option>
            </select>
          <Button variant="secondary" onClick={handleSync} className="p-1.5">
            <RefreshCw size={16} className={isSyncing ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>
      
      {/* Responsive Grid: 2 columns on mobile, 4 on desktop */}
      <div className="flex-1 overflow-auto p-4 grid grid-cols-2 md:grid-cols-4 gap-4 content-start">
        {displayedFiles.map(file => (
          <div 
            key={file.id} 
            className="flex flex-col items-center p-3 rounded-xl bg-white/20 hover:bg-white/40 cursor-pointer transition-colors group active:scale-95"
            onClick={() => {
                // Mobile tap handling helper if needed, currently using doubleClick for folders
                if (file.type === 'folder' && window.innerWidth < 768) setCurrentPath(file.id);
            }}
            onDoubleClick={() => file.type === 'folder' ? setCurrentPath(file.id) : alert(`Opening ${file.name}...`)}
          >
            {file.type === 'folder' ? 
              <Folder size={48} className="text-yellow-500 drop-shadow-sm mb-2" /> : 
              <File size={48} className="text-blue-400 drop-shadow-sm mb-2" />
            }
            <span className="text-sm text-center font-medium truncate w-full">{file.name}</span>
            <span className="text-xs text-gray-500">{file.size || 'Folder'}</span>
            {file.cloudSynced && <Cloud size={12} className="text-pink-500 absolute top-2 right-2" />}
          </div>
        ))}
        
        {/* Drop zone visual */}
        <div className="border-2 border-dashed border-gray-400/50 rounded-xl flex flex-col items-center justify-center min-h-[100px] text-gray-500 hover:bg-white/20 transition-colors col-span-2 md:col-span-1">
            <Upload size={24} className="mb-1" />
            <span className="text-xs">Upload</span>
        </div>
      </div>

      <div className="p-2 border-t border-white/30 text-xs text-gray-600 flex justify-between bg-white/20">
        <span>{displayedFiles.length} items</span>
        <span className="hidden sm:inline">{connection === ConnectionType.LOCAL ? '128 GB Free' : 'Connected to Remote'}</span>
      </div>
    </div>
  );
};

// --- Browser App ---
export const BrowserApp: React.FC = () => {
  // Default to Baidu as requested
  const [url, setUrl] = useState('https://www.baidu.com');
  const [input, setInput] = useState(url);

  const handleNavigate = (e: React.FormEvent) => {
    e.preventDefault();
    let target = input;
    // Simple search detection
    if (!target.includes('.') || target.includes(' ')) {
        target = `https://www.baidu.com/s?wd=${encodeURIComponent(target)}`;
    } else if (!target.startsWith('http')) {
        target = 'https://' + target;
    }
    setUrl(target);
    setInput(target);
  };

  return (
    <div className="flex flex-col h-full">
      <form onSubmit={handleNavigate} className="flex gap-2 p-2 bg-white/30 backdrop-blur-sm items-center">
        <Button variant="secondary" type="button" onClick={() => setUrl(input)} className="py-2 px-3">
            <RefreshCw size={16} />
        </Button>
        <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
            <Input 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
                className="w-full py-2 pl-10 text-sm" 
                placeholder="Search Baidu or enter URL"
            />
        </div>
        <Button type="submit" className="py-2 px-4">Go</Button>
      </form>
      <div className="flex-1 bg-white relative overflow-hidden">
        <iframe 
            src={url} 
            className="w-full h-full border-none touch-auto" 
            title="Browser"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        />
        {/* Fallback Overlay for some sites */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none flex items-center justify-center bg-gray-100 -z-10">
            <div className="flex flex-col items-center">
                <Loader2 className="animate-spin text-pink-500 mb-2" />
                <p className="text-gray-500">Loading {url}...</p>
            </div>
        </div>
      </div>
    </div>
  );
};

// --- Settings App ---
export const SettingsApp: React.FC<{ onWallpaperChange: (url: string) => void }> = ({ onWallpaperChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const applyWallpaper = () => {
    if (preview) onWallpaperChange(preview);
  };

  return (
    <div className="p-4 md:p-6 h-full overflow-auto">
      <h2 className="text-xl md:text-2xl font-bold mb-6 text-gray-800">System Settings</h2>
      
      <div className="space-y-6">
        <section className="bg-white/40 p-4 rounded-xl">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <ImageIcon size={20} /> Wallpaper
          </h3>
          <div className="flex flex-col gap-4">
            <div className="w-full h-40 md:h-48 bg-gray-200 rounded-lg overflow-hidden border border-gray-300 relative">
               {(preview) ? (
                 <img src={preview} alt="Preview" className="w-full h-full object-cover" />
               ) : (
                 <div className="flex items-center justify-center h-full text-gray-500 text-sm">No image selected</div>
               )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/*" 
                    className="hidden" 
                />
                <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>Select Image</Button>
                <Button onClick={applyWallpaper} disabled={!preview}>Apply Wallpaper</Button>
            </div>
          </div>
        </section>

        <section className="bg-white/40 p-4 rounded-xl">
           <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
             <Cloud size={20} /> API Configuration
           </h3>
           <p className="text-sm text-gray-600 mb-2">Configure Gemini API Key for AI features.</p>
           <Button onClick={() => GeminiService.promptApiKey()}>Select API Key</Button>
        </section>
      </div>
    </div>
  );
};

// --- Gemini AI Assistant App ---
export const GeminiAssistantApp: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Hello! I am Gemini. I can help you write text, generate images, create videos, or speak to you.' }
  ]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [mode, setMode] = useState<'chat' | 'image' | 'video' | 'tts'>('chat');
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    // Check API Key first
    const hasKey = await GeminiService.checkApiKey();
    if (!hasKey) {
        setMessages(prev => [...prev, { role: 'model', text: 'Please configure your API Key in Settings or via the prompt.' }]);
        await GeminiService.promptApiKey();
        return;
    }

    const userMsg: ChatMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsProcessing(true);

    // Mock "Thinking" message
    const tempId = Date.now();
    setMessages(prev => [...prev, { role: 'model', text: 'Thinking...', isLoading: true }]);

    try {
        let result = '';
        if (mode === 'chat') {
            const history = messages.filter(m => !m.isLoading).map(m => ({
                role: m.role,
                parts: [{ text: m.text }]
            }));
            result = await GeminiService.generateChatResponse(userMsg.text, history);
            setMessages(prev => prev.map(m => m.isLoading ? { role: 'model', text: result } : m));

        } else if (mode === 'image') {
            const imageUrl = await GeminiService.generateImage(userMsg.text);
            setMessages(prev => prev.map(m => m.isLoading ? { role: 'model', text: `Generated Image for: ${userMsg.text} \n\n ![Generated Image](${imageUrl})` } : m));

        } else if (mode === 'video') {
            setMessages(prev => prev.map(m => m.isLoading ? { role: 'model', text: 'Generating video... this may take a moment...', isLoading: true } : m));
            const videoUrl = await GeminiService.generateVideo(userMsg.text);
            setMessages(prev => prev.map(m => m.isLoading ? { role: 'model', text: `Video Ready!`, videoUrl: videoUrl } : m));

        } else if (mode === 'tts') {
            const audioBase64 = await GeminiService.generateSpeech(userMsg.text);
            try {
                const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
                const audioBuffer = await decodeAudioData(
                    decode(audioBase64),
                    outputAudioContext,
                    24000,
                    1
                );
                const source = outputAudioContext.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputAudioContext.destination);
                source.start();
                setMessages(prev => prev.map(m => m.isLoading ? { role: 'model', text: 'Speaking...' } : m));
            } catch (err: any) {
                console.error(err);
                setMessages(prev => prev.map(m => m.isLoading ? { role: 'model', text: `Error playing audio: ${err.message}` } : m));
            }
        }

    } catch (error: any) {
        setMessages(prev => prev.map(m => m.isLoading ? { role: 'model', text: `Error: ${error.message}` } : m));
    } finally {
        setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white/50">
      <div className="flex gap-2 p-3 border-b border-white/30 overflow-x-auto no-scrollbar">
        {(['chat', 'image', 'video', 'tts'] as const).map(m => (
            <button 
                key={m}
                onClick={() => setMode(m)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-bold uppercase transition-colors ${mode === m ? 'bg-pink-500 text-white' : 'bg-white/50 text-gray-600 hover:bg-white'}`}
            >
                {m}
            </button>
        ))}
      </div>

      <div ref={chatContainerRef} className="flex-1 overflow-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
              msg.role === 'user' ? 'bg-pink-500 text-white rounded-br-none' : 'bg-white text-gray-800 rounded-bl-none'
            }`}>
               {msg.text.startsWith('![') ? (
                   <div className="flex flex-col gap-2">
                       <p>{msg.text.split('![')[0]}</p>
                       <img src={msg.text.match(/\((.*?)\)/)?.[1]} alt="Generated" className="rounded-lg max-w-full" />
                   </div>
               ) : (msg as any).videoUrl ? (
                   <div className="flex flex-col gap-2">
                       <p>Here is your video:</p>
                        <video src={(msg as any).videoUrl} controls autoPlay loop className="rounded-lg w-full" />
                   </div>
               ) : (
                   <p className="whitespace-pre-wrap">{msg.text}</p>
               )}
            </div>
          </div>
        ))}
        {isProcessing && mode === 'video' && <div className="text-center text-xs text-gray-500 animate-pulse">Veo is dreaming up your video...</div>}
      </div>

      <form onSubmit={handleSubmit} className="p-3 bg-white/30 backdrop-blur-sm border-t border-white/40 flex gap-2">
        <Input 
            value={input} 
            onChange={e => setInput(e.target.value)} 
            placeholder={mode === 'chat' ? "Ask anything..." : `Describe ${mode}...`}
            className="rounded-full px-4 py-2 text-sm"
        />
        <Button type="submit" disabled={isProcessing} className="rounded-full w-10 h-10 p-0 flex items-center justify-center flex-shrink-0">
            {isProcessing ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
        </Button>
      </form>
    </div>
  );
};

// --- App Store Simulation ---
export const AppStoreApp: React.FC<{ onInstall?: (item: any) => void; installedAppIds?: string[] }> = ({ onInstall, installedAppIds = [] }) => {
    return (
        <div className="p-4 md:p-6 h-full overflow-auto text-gray-800">
             <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 sticky top-0 bg-white/80 backdrop-blur-md p-4 -m-4 md:-m-6 rounded-b-xl border-b border-white/50 shadow-sm z-10 gap-3">
                <h2 className="text-2xl md:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-600 to-purple-600">Sakura Store</h2>
                <div className="relative w-full md:w-auto">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input type="text" placeholder="Search..." className="pl-9 pr-4 py-2 rounded-full bg-white/50 border-none focus:ring-2 ring-pink-400 outline-none w-full md:w-64 shadow-inner text-sm" />
                </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mt-6 pb-4">
                {MOCK_APP_STORE_ITEMS.map(item => {
                    const isInstalled = installedAppIds.includes(item.id);
                    return (
                        <div key={item.id} className="bg-white/40 p-4 rounded-xl hover:bg-white/60 transition-all hover:scale-[1.02] border border-white/50 shadow-sm flex flex-col gap-3">
                            <div className="flex items-start justify-between">
                                <div className={`p-3 rounded-lg ${
                                    item.type === AppType.EXE ? 'bg-blue-100 text-blue-600' :
                                    item.type === AppType.APK ? 'bg-green-100 text-green-600' :
                                    item.type === AppType.IPA ? 'bg-gray-200 text-gray-800' : 'bg-orange-100 text-orange-600'
                                }`}>
                                    <item.icon size={24} />
                                </div>
                                <span className="text-xs font-bold px-2 py-1 bg-white/50 rounded uppercase tracking-wider text-gray-500">{item.type}</span>
                            </div>
                            <div>
                                <h3 className="font-bold text-lg">{item.name}</h3>
                                <p className="text-sm text-gray-500 mb-1">{item.description}</p>
                                <p className="text-xs text-gray-400">{item.size}</p>
                            </div>
                            <Button 
                                className={`mt-auto w-full py-2.5 ${isInstalled ? 'bg-green-500 hover:bg-green-600' : ''}`}
                                onClick={() => {
                                    if (!isInstalled && onInstall) {
                                        onInstall(item);
                                    }
                                }}
                                disabled={isInstalled}
                            >
                                {isInstalled ? (
                                    <span className="flex items-center gap-2 justify-center"><CheckCircle size={16} /> Installed</span>
                                ) : 'Install'}
                            </Button>
                        </div>
                    );
                })}
             </div>
        </div>
    );
}

export const MediaPlayerApp: React.FC = () => <div>Media Player (Placeholder)</div>;