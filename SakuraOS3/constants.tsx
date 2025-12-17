import React from 'react';
import { 
  Folder, Globe, Settings, Terminal, Sparkles, Image, Video, 
  Cpu, HardDrive, Smartphone, AppWindow, Cloud, Ghost 
} from 'lucide-react';
import { AppDefinition, AppType, FileItem } from './types';
import { FileManagerApp, BrowserApp, SettingsApp, GeminiAssistantApp, AppStoreApp, MediaPlayerApp } from './components/Apps';

// Updated assets as requested
export const INITIAL_WALLPAPER = "http://xn--9kq818o.vvvv.ee/7.png";
export const LOGO_URL = "http://xn--9kq818o.vvvv.ee/8.png";

export const SYSTEM_APPS: AppDefinition[] = [
  {
    id: 'files',
    name: 'File Manager',
    icon: Folder,
    type: AppType.SYSTEM,
    component: FileManagerApp,
    width: 800,
    height: 600
  },
  {
    id: 'browser',
    name: 'Browser',
    icon: Globe,
    type: AppType.WEB,
    component: BrowserApp,
    width: 900,
    height: 650
  },
  {
    id: 'store',
    name: 'App Store',
    icon: Ghost,
    type: AppType.SYSTEM,
    component: AppStoreApp,
    width: 1000,
    height: 700
  },
  {
    id: 'gemini',
    name: 'Gemini AI',
    icon: Sparkles,
    type: AppType.SYSTEM,
    component: GeminiAssistantApp,
    width: 450,
    height: 700
  },
  {
    id: 'settings',
    name: 'Settings',
    icon: Settings,
    type: AppType.SYSTEM,
    component: SettingsApp,
    width: 600,
    height: 500
  },
];

export const MOCK_FILES: FileItem[] = [
  { id: '1', name: 'Documents', type: 'folder', date: '2023-10-01', parentId: null, cloudSynced: true },
  { id: '2', name: 'Images', type: 'folder', date: '2023-10-02', parentId: null, cloudSynced: true },
  { id: '3', name: 'Work Project.docx', type: 'file', size: '2.4 MB', date: '2023-10-05', parentId: '1', cloudSynced: true },
  { id: '4', name: 'Budget.xlsx', type: 'file', size: '1.1 MB', date: '2023-10-06', parentId: '1', cloudSynced: false },
  { id: '5', name: 'Vacation.jpg', type: 'file', size: '4.5 MB', date: '2023-10-07', parentId: '2', cloudSynced: true },
  { id: '6', name: 'Installer.msi', type: 'file', size: '150 MB', date: '2023-10-08', parentId: null, cloudSynced: false },
  { id: '7', name: 'Game.apk', type: 'file', size: '55 MB', date: '2023-10-09', parentId: null, cloudSynced: true },
];

export const MOCK_APP_STORE_ITEMS = [
  { id: 'cyber', name: 'CyberPunk Sim', type: AppType.EXE, icon: Cpu, size: '65 GB', description: 'Immersive simulation game.' },
  { id: 'social', name: 'TikView', type: AppType.APK, icon: Smartphone, size: '120 MB', description: 'Connect with friends.' },
  { id: 'design', name: 'ProDesign', type: AppType.IPA, icon: AppWindow, size: '400 MB', description: 'Professional vector tools.' },
  { id: 'office', name: 'Office Suite', type: AppType.MSI, icon: HardDrive, size: '2 GB', description: 'Documents, spreadsheets, and more.' },
  { id: 'editor', name: 'Code Editor', type: AppType.EXE, icon: Terminal, size: '300 MB', description: 'Fast coding environment.' },
  { id: 'player', name: 'MediaX', type: AppType.WEB, icon: Video, size: '50 MB', description: 'Universal media player.' },
];