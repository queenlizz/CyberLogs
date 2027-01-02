import type { AppState } from '../types';

export const DEFAULT_STATE: AppState = {
  version: 1,
  solves: [],
  profile: {
    fullName: 'Portfolio Owner',
    handle: '',
    degree: '',
    institution: '',
    bio: 'Sign in via Owner Login to customize your profile, education, bio, and profile photo, and to begin logging Capture the Flag write-ups.',
    location: '',
    focusAreas: '',
    photoDataUrl: null,
  },
  contact: {
    displayName: 'Portfolio Owner',
    email: '',
    phone: '',
    linkedinUrl: '',
    linkedinLabel: '',
    githubUrl: '',
    availabilityNote: '',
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
