import React from 'react'
import { User, Briefcase, Code2 } from 'lucide-react'
import type { WindowId } from '../../context/WindowContext'
import {
  FolderIcon,
  GitHubIcon,
  LinkedInIcon,
  MailIcon,
  ResumeIcon,
  TerminalIcon,
} from '../desktop/components/BottomDock'

export interface MobileAppDef {
  id: string
  label: string
  windowId?: WindowId
  route?: string
  href?: string
  color: string
  bg: string
  icon: React.ReactNode
  inDock?: boolean
}

// Single source of truth for PushkarOS Mobile apps.
// Note: Studio CMS ('studio') is intentionally omitted so visitors don't see it,
// while remaining directly reachable at /studio.
export const MOBILE_APPS: MobileAppDef[] = [
  {
    id: 'home',
    label: 'About',
    windowId: 'home',
    route: '/home',
    color: '#fff',
    bg: 'var(--blue-primary)',
    icon: React.createElement(User, { size: 22, strokeWidth: 2 }),
  },
  {
    id: 'projects',
    label: 'Projects',
    windowId: 'projects',
    route: '/projects',
    color: '#fff',
    bg: 'var(--blue-bright)',
    icon: React.createElement(FolderIcon),
    inDock: true,
  },
  {
    id: 'experience',
    label: 'Experience',
    windowId: 'experience',
    route: '/experience',
    color: '#fff',
    bg: 'var(--purple)',
    icon: React.createElement(Briefcase, { size: 22, strokeWidth: 2 }),
  },
  {
    id: 'skills',
    label: 'Skills',
    windowId: 'skills',
    route: '/skills',
    color: '#fff',
    bg: 'var(--mint)',
    icon: React.createElement(Code2, { size: 22, strokeWidth: 2 }),
  },
  {
    id: 'resume',
    label: 'Resume',
    windowId: 'resume',
    route: '/resume',
    color: '#fff',
    bg: 'var(--amber)',
    icon: React.createElement(ResumeIcon),
    inDock: true,
  },
  {
    id: 'contact',
    label: 'Contact',
    windowId: 'contact',
    route: '/contact',
    color: '#fff',
    bg: 'var(--cyan)',
    icon: React.createElement(MailIcon),
    inDock: true,
  },
  {
    id: 'terminal',
    label: 'Terminal',
    windowId: 'terminal',
    route: '/terminal',
    color: 'var(--text-terminal)',
    bg: 'var(--bg-terminal)',
    icon: React.createElement(TerminalIcon),
    inDock: true,
  },
  {
    id: 'github',
    label: 'GitHub',
    href: 'https://github.com/PushkarOM',
    color: '#fff',
    bg: 'var(--blue-deep)',
    icon: React.createElement(GitHubIcon),
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://in.linkedin.com/in/pushkar-chaturvedi-a83778284',
    color: '#fff',
    bg: 'var(--blue-sky)',
    icon: React.createElement(LinkedInIcon),
  },
]

export const DOCK_APPS: MobileAppDef[] = [
  MOBILE_APPS.find(a => a.id === 'terminal')!,
  MOBILE_APPS.find(a => a.id === 'projects')!,
  MOBILE_APPS.find(a => a.id === 'contact')!,
  MOBILE_APPS.find(a => a.id === 'resume')!,
]

export const MOBILE_APP_TITLES: Record<WindowId, string> = {
  home: 'About',
  projects: 'Projects',
  experience: 'Experience',
  skills: 'Skills',
  resume: 'Resume',
  contact: 'Contact',
  terminal: 'Terminal',
  studio: 'Studio CMS',
}

export function getAppByWindowId(id: WindowId): MobileAppDef | undefined {
  return MOBILE_APPS.find(a => a.windowId === id)
}
