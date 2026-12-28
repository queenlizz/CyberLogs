export type ThemeAccentId = 'lavender' | 'cyan' | 'amber' | 'green';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard' | 'Insane';

export const DEFAULT_PLATFORMS = [
  'Skillbit',
  'PicoCTF',
  'HackTheBox',
  'TryHackMe',
  'CTFlearn',
  'Custom',
] as const;

export const DEFAULT_CATEGORIES = [
  'Forensics',
  'Steganography',
  'Crypto',
  'Web',
  'Reverse Engineering',
  'Pwn',
  'OSINT',
  'Networking',
  'Misc',
] as const;

export interface ScreenshotItem {
  id: string;
  title: string;
  caption: string;
  dataUrl: string;
}

export interface CTFSolve {
  id: string;
  title: string;
  platform: string;
  category: string;
  difficulty: DifficultyLevel;
  dateSolved: string; // YYYY-MM-DD
  points?: number;
  flag?: string;
  description: string;
  steps: string;
  commandsAndNotes: string;
  screenshots: ScreenshotItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ProfileData {
  fullName: string;
  handle: string;
  degree: string;
  institution: string;
  bio: string;
  location: string;
  focusAreas: string;
  photoDataUrl: string | null;
}

export interface ContactData {
  displayName: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  linkedinLabel: string;
  githubUrl?: string;
  availabilityNote: string;
}

export type SectionType = 'rich_text' | 'project_grid' | 'image_gallery' | 'link_list';

export interface ProjectCardItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string;
  url: string;
}

export interface GalleryImageItem {
  id: string;
  title: string;
  caption: string;
  dataUrl: string;
}

export interface CodeLinkItem {
  id: string;
  label: string;
  url: string;
  snippet: string;
  note: string;
}

export interface PageSection {
  id: string;
  title: string;
  windowLabel: string;
  type: SectionType;
  richText?: string;
  projects?: ProjectCardItem[];
  images?: GalleryImageItem[];
  links?: CodeLinkItem[];
}

export interface CustomPage {
  id: string;
  title: string;
  fileName: string;
  description: string;
  sections: PageSection[];
}

export interface AppSettings {
  accent: ThemeAccentId;
  scanlines: boolean;
  siteBrand: string;
  showExtensions: boolean;
}

export interface AppState {
  version: number;
  solves: CTFSolve[];
  profile: ProfileData;
  contact: ContactData;
  aboutSections: PageSection[];
  contactSections: PageSection[];
  customPages: CustomPage[];
  settings: AppSettings;
}

export type BuiltinPageId = 'catalog' | 'about' | 'contact';
export type ActivePageId = BuiltinPageId | `custom:${string}`;
