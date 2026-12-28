import type { AppState } from '../types';

export const INITIAL_STATE: AppState = {
  version: 1,
  solves: [],
  profile: {
    fullName: 'Cyber Operator',
    handle: '@cyberoperator',
    degree: '',
    institution: '',
    bio: 'Capture the Flag write-ups and cybersecurity lab notes.',
    location: '',
    focusAreas: 'CTF, forensics, reverse engineering, and web exploitation',
    photoDataUrl: null,
  },
  contact: {
    displayName: 'Cyber Operator',
    email: '',
    phone: '',
    linkedinUrl: '',
    linkedinLabel: 'LinkedIn',
    githubUrl: '',
    availabilityNote: 'Open to collaboration and security-focused opportunities.',
  },
  aboutSections: [],
  contactSections: [],
  customPages: [],
  settings: {
    accent: 'lavender',
    scanlines: true,
    siteBrand: 'CIPHERLOG',
    showExtensions: true,
  },
};
