import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  type FieldValue,
  type Timestamp,
} from 'firebase/firestore';
import { DEFAULT_STATE } from '../data/defaults';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AppSettings,
  AppState,
  CTFSolve,
  ContactData,
  CustomPage,
  PageSection,
  ProfileData,
} from '../types';

const MAX_DOC_BYTES = 900_000;
const MAX_SCREENSHOTS = 6;
const MAX_SECTIONS = 25;

function toIsoDate(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

function estimateBytes(obj: unknown): number {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return 0;
  }
}

export async function loadPublishedPortfolio(): Promise<AppState> {
  let profile: ProfileData = { ...DEFAULT_STATE.profile };
  let settings: AppSettings = { ...DEFAULT_STATE.settings };
  let contact: ContactData = { ...DEFAULT_STATE.contact };
  let solves: CTFSolve[] = [];
  let aboutSections: PageSection[] = [];
  let contactSections: PageSection[] = [];
  let customPages: CustomPage[] = [];

  try {
    const publicSnap = await getDoc(doc(db, 'site_config', 'public'));
    if (publicSnap.exists()) {
      const d = publicSnap.data();
      profile = {
        fullName: typeof d.fullName === 'string' ? d.fullName : DEFAULT_STATE.profile.fullName,
        handle: typeof d.handle === 'string' ? d.handle : '',
        degree: typeof d.degree === 'string' ? d.degree : '',
        institution: typeof d.institution === 'string' ? d.institution : '',
        bio: typeof d.bio === 'string' ? d.bio : '',
        location: typeof d.location === 'string' ? d.location : '',
        focusAreas: typeof d.focusAreas === 'string' ? d.focusAreas : '',
        photoDataUrl: typeof d.photoDataUrl === 'string' ? d.photoDataUrl : null,
      };
      settings = {
        siteBrand: typeof d.siteBrand === 'string' ? d.siteBrand : DEFAULT_STATE.settings.siteBrand,
        accent:
          d.accent === 'cyan' || d.accent === 'amber' || d.accent === 'green' || d.accent === 'lavender'
            ? d.accent
            : DEFAULT_STATE.settings.accent,
        scanlines: typeof d.scanlines === 'boolean' ? d.scanlines : DEFAULT_STATE.settings.scanlines,
        showExtensions:
          typeof d.showExtensions === 'boolean'
            ? d.showExtensions
            : DEFAULT_STATE.settings.showExtensions,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_config/public');
  }

  try {
    const contactSnap = await getDoc(doc(db, 'site_config', 'contact'));
    if (contactSnap.exists()) {
      const d = contactSnap.data();
      contact = {
        displayName:
          typeof d.displayName === 'string' ? d.displayName : DEFAULT_STATE.contact.displayName,
        email: typeof d.email === 'string' ? d.email : '',
        phone: typeof d.phone === 'string' ? d.phone : '',
        linkedinUrl: typeof d.linkedinUrl === 'string' ? d.linkedinUrl : '',
        linkedinLabel: typeof d.linkedinLabel === 'string' ? d.linkedinLabel : '',
        githubUrl: typeof d.githubUrl === 'string' ? d.githubUrl : '',
        availabilityNote: typeof d.availabilityNote === 'string' ? d.availabilityNote : '',
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_config/contact');
  }

  try {
    const solvesQuery = query(
      collection(db, 'solves'),
      where('visibility', '==', 'public'),
      limit(100)
    );
    const solvesSnap = await getDocs(solvesQuery);
    solves = solvesSnap.docs
      .map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          title: typeof d.title === 'string' ? d.title : 'Untitled',
          platform: typeof d.platform === 'string' ? d.platform : 'Custom',
          category: typeof d.category === 'string' ? d.category : 'Misc',
          difficulty:
            d.difficulty === 'Easy' ||
            d.difficulty === 'Medium' ||
            d.difficulty === 'Hard' ||
            d.difficulty === 'Insane'
              ? d.difficulty
              : 'Medium',
          dateSolved: typeof d.dateSolved === 'string' ? d.dateSolved : '2026-01-01',
          points: typeof d.points === 'number' ? d.points : undefined,
          flag: typeof d.flag === 'string' ? d.flag : undefined,
          description: typeof d.description === 'string' ? d.description : '',
          steps: typeof d.steps === 'string' ? d.steps : '',
          commandsAndNotes: typeof d.commandsAndNotes === 'string' ? d.commandsAndNotes : '',
          screenshots: Array.isArray(d.screenshots) ? d.screenshots : [],
          createdAt: toIsoDate(d.createdAt),
          updatedAt: toIsoDate(d.updatedAt),
        } as CTFSolve;
      })
      .sort((a, b) => b.dateSolved.localeCompare(a.dateSolved));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'solves');
  }

  try {
    const pagesQuery = query(
      collection(db, 'pages'),
      where('visibility', '==', 'public'),
      limit(50)
    );
    const pagesSnap = await getDocs(pagesQuery);
    const rawCustom: (CustomPage & { order: number })[] = [];

    pagesSnap.docs.forEach((snap) => {
      const d = snap.data();
      const sections = Array.isArray(d.sections) ? (d.sections as PageSection[]) : [];
      if (snap.id === 'about') {
        aboutSections = sections;
      } else if (snap.id === 'contact') {
        contactSections = sections;
      } else if (d.kind === 'custom') {
        rawCustom.push({
          id: snap.id,
          title: typeof d.title === 'string' ? d.title : 'Custom Page',
          fileName: typeof d.fileName === 'string' ? d.fileName : 'PAGE.DIR',
          description: typeof d.description === 'string' ? d.description : '',
          sections,
          order: typeof d.order === 'number' ? d.order : 0,
        });
      }
    });

    customPages = rawCustom
      .sort((a, b) => a.order - b.order)
      .map(({ order: _order, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pages');
  }

  return {
    version: 1,
    solves,
    profile,
    contact,
    aboutSections,
    contactSections,
    customPages,
    settings,
  };
}

export async function savePublicConfig(
  profile: ProfileData,
  settings: AppSettings,
  ownerUid: string
): Promise<void> {
  const ref = doc(db, 'site_config', 'public');
  const path = 'site_config/public';

  if (profile.photoDataUrl && profile.photoDataUrl.length > 345_000) {
    throw new Error('Profile photo is too large for cloud storage. Please upload a smaller image.');
  }

  try {
    const existingSnap = await getDoc(ref);
    const common = {
      fullName: (profile.fullName.trim() || 'Portfolio Owner').slice(0, 120),
      handle: profile.handle.slice(0, 80),
      degree: profile.degree.slice(0, 160),
      institution: profile.institution.slice(0, 160),
      bio: profile.bio.slice(0, 4000),
      location: profile.location.slice(0, 120),
      focusAreas: profile.focusAreas.slice(0, 300),
      photoDataUrl: profile.photoDataUrl ?? null,
      siteBrand: (settings.siteBrand.trim() || 'CIPHERLOG').slice(0, 60),
      accent: settings.accent,
      scanlines: Boolean(settings.scanlines),
      showExtensions: Boolean(settings.showExtensions),
      updatedAt: serverTimestamp() as FieldValue,
    };

    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ownerUid: existingData.ownerUid,
        visibility: 'public',
        createdAt: existingData.createdAt,
        ...common,
      });
    } else {
      await setDoc(ref, {
        ownerUid,
        visibility: 'public',
        createdAt: serverTimestamp(),
        ...common,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveContactConfig(
  contact: ContactData,
  ownerUid: string
): Promise<void> {
  const ref = doc(db, 'site_config', 'contact');
  const path = 'site_config/contact';

  try {
    const existingSnap = await getDoc(ref);
    const common = {
      displayName: (contact.displayName.trim() || 'Portfolio Owner').slice(0, 120),
      email: contact.email.slice(0, 200),
      phone: contact.phone.slice(0, 60),
      linkedinUrl: contact.linkedinUrl.slice(0, 300),
      linkedinLabel: contact.linkedinLabel.slice(0, 200),
      githubUrl: (contact.githubUrl ?? '').slice(0, 300),
      availabilityNote: contact.availabilityNote.slice(0, 1000),
      updatedAt: serverTimestamp() as FieldValue,
    };

    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ownerUid: existingData.ownerUid,
        visibility: 'public',
        createdAt: existingData.createdAt,
        ...common,
      });
    } else {
      await setDoc(ref, {
        ownerUid,
        visibility: 'public',
        createdAt: serverTimestamp(),
        ...common,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSolveDoc(solve: CTFSolve, ownerUid: string): Promise<void> {
  const safeId = solve.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `solves/${safeId}`;
  const ref = doc(db, 'solves', safeId);

  const boundedScreenshots = solve.screenshots.slice(0, MAX_SCREENSHOTS);
  const payloadBase: Record<string, unknown> = {
    title: solve.title.trim().slice(0, 200),
    platform: (solve.platform.trim() || 'Custom').slice(0, 80),
    category: (solve.category.trim() || 'Misc').slice(0, 80),
    difficulty: solve.difficulty,
    dateSolved: /^\d{4}-\d{2}-\d{2}$/.test(solve.dateSolved)
      ? solve.dateSolved
      : new Date().toISOString().slice(0, 10),
    description: solve.description.trim().slice(0, 10000),
    steps: solve.steps.slice(0, 50000),
    commandsAndNotes: solve.commandsAndNotes.slice(0, 50000),
    screenshots: boundedScreenshots,
    updatedAt: serverTimestamp(),
  };

  if (typeof solve.points === 'number' && Number.isFinite(solve.points)) {
    payloadBase.points = Math.max(0, Math.min(100000, Math.round(solve.points)));
  }
  if (solve.flag) {
    payloadBase.flag = solve.flag.slice(0, 300);
  }

  if (estimateBytes(payloadBase) > MAX_DOC_BYTES) {
    throw new Error(
      'This write-up exceeds the 1MB document size limit (likely due to attached screenshots). Remove or resize an image and try again.'
    );
  }

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ownerUid: existingData.ownerUid,
        visibility: 'public',
        createdAt: existingData.createdAt,
        ...payloadBase,
      });
    } else {
      await setDoc(ref, {
        ownerUid,
        visibility: 'public',
        createdAt: serverTimestamp(),
        ...payloadBase,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSolveDoc(solveId: string): Promise<void> {
  const path = `solves/${solveId}`;
  try {
    await deleteDoc(doc(db, 'solves', solveId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePageDoc(
  page: {
    id: string;
    kind: 'builtin' | 'custom';
    title: string;
    fileName: string;
    description: string;
    order: number;
    sections: PageSection[];
  },
  ownerUid: string
): Promise<void> {
  const safeId = page.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `pages/${safeId}`;
  const ref = doc(db, 'pages', safeId);

  const boundedSections = page.sections.slice(0, MAX_SECTIONS);
  const payloadBase = {
    kind: page.kind,
    title: (page.title.trim() || 'Untitled Page').slice(0, 120),
    fileName: (page.fileName.trim() || 'PAGE.DIR').slice(0, 60),
    description: page.description.slice(0, 600),
    order: Math.max(0, Math.min(1000, Math.round(page.order))),
    sections: boundedSections,
    updatedAt: serverTimestamp(),
  };

  if (estimateBytes(payloadBase) > MAX_DOC_BYTES) {
    throw new Error(
      'This page exceeds the 1MB document size limit (likely due to gallery images). Remove or resize an image and try again.'
    );
  }

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ownerUid: existingData.ownerUid,
        visibility: 'public',
        createdAt: existingData.createdAt,
        ...payloadBase,
      });
    } else {
      await setDoc(ref, {
        ownerUid,
        visibility: 'public',
        createdAt: serverTimestamp(),
        ...payloadBase,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePageDoc(pageId: string): Promise<void> {
  const path = `pages/${pageId}`;
  try {
    await deleteDoc(doc(db, 'pages', pageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importPortfolioToFirestore(
  state: AppState,
  ownerUid: string
): Promise<void> {
  await savePublicConfig(state.profile, state.settings, ownerUid);
  await saveContactConfig(state.contact, ownerUid);

  await savePageDoc(
    {
      id: 'about',
      kind: 'builtin',
      title: 'About Me',
      fileName: 'ABOUT_ME.SYS',
      description: '',
      order: 0,
      sections: state.aboutSections,
    },
    ownerUid
  );
  await savePageDoc(
    {
      id: 'contact',
      kind: 'builtin',
      title: 'Contact',
      fileName: 'CONTACT_LINK.EXE',
      description: '',
      order: 1,
      sections: state.contactSections,
    },
    ownerUid
  );

  for (let i = 0; i < state.customPages.length; i++) {
    const pg = state.customPages[i];
    await savePageDoc(
      {
        id: pg.id,
        kind: 'custom',
        title: pg.title,
        fileName: pg.fileName,
        description: pg.description,
        order: i + 2,
        sections: pg.sections,
      },
      ownerUid
    );
  }

  for (const solve of state.solves) {
    await saveSolveDoc(solve, ownerUid);
  }
}
