import React from 'react';

export enum AppType {
  WEB = 'WEB',
  EXE = 'EXE',
  APK = 'APK',
  IPA = 'IPA', // iOS
  DMG = 'DMG', // Mac
  MSI = 'MSI',
  XAPK = 'XAPK',
  SYSTEM = 'SYSTEM'
}

export interface AppDefinition {
  id: string;
  name: string;
  icon: any; // Lucide Icon component
  type: AppType;
  description?: string;
  component: React.FC<any>;
  width?: number;
  height?: number;
}

export interface WindowInstance {
  id: string;
  appId: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
}

export interface FileItem {
  id: string;
  name: string;
  type: 'file' | 'folder';
  size?: string;
  date: string;
  content?: string; // Mock content
  parentId: string | null;
  cloudSynced: boolean;
}

export enum ConnectionType {
  FTP = 'FTP',
  WEBDAV = 'WebDAV',
  LOCAL = 'Local'
}

// Gemini Types
export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  isLoading?: boolean;
}

export interface GeneratedMedia {
  type: 'image' | 'video' | 'audio';
  url: string;
  prompt: string;
}