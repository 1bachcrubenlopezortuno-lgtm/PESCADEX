// Estado compartido para los mocks de supabase y api en tests de pantallas.
import { vi } from 'vitest';
import type { Species } from '../catalog/types';
import type { Catch, Comment, Lure, Outing, Profile, Reaction, Rod, Spot } from '../data/types';

export const backend = {
  session: null as null | { user: { id: string; email: string } },
  profile: null as Profile | null,
  profiles: [] as Profile[],
  catches: [] as Catch[],
  outings: [] as Outing[],
  customSpecies: [] as Species[],
  lures: [] as Lure[],
  reactions: [] as Reaction[],
  comments: [] as Comment[],
  spots: [] as Spot[],
  rods: [] as Rod[],
};

let n = 0;
export function makeCatch(over: Partial<Catch> = {}): Catch {
  n++;
  return {
    id: `c${n}`, outingId: 'o1', userId: 'u1', speciesId: 'dorada', caughtAt: `2026-01-01T10:${String(n % 60).padStart(2, '0')}:00Z`,
    weightG: null, lengthCm: null, bait: null, note: null, shareExact: false, approx: null, exact: null,
    photoUrls: ['https://foto/1.jpg'], photoPaths: [`u1/c${n}/p.jpg`], gear: null, lureId: null, createdAt: '2026-01-01T12:00:00Z', ...over,
  };
}

export function makeOuting(over: Partial<Outing> = {}): Outing {
  n++;
  return {
    id: `o${n}`, ownerId: 'u1', startedAt: new Date().toISOString(), endedAt: null, mode: 'spinning', note: null, placeName: null, conditions: {},
    companionIds: [], approx: null, exact: null, shareExact: false, gear: null, createdAt: new Date().toISOString(), ...over,
  };
}

export function resetBackend() {
  backend.session = null;
  backend.profile = null;
  backend.profiles = [];
  backend.catches = [];
  backend.outings = [];
  backend.customSpecies = [];
  backend.lures = [];
  backend.reactions = [];
  backend.comments = [];
  backend.spots = [];
  backend.rods = [];
  localStorage.clear();
}

export const authMock = {
  getSession: vi.fn(async () => ({ data: { session: backend.session }, error: null })),
  onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe() {} } } })),
  signInWithPassword: vi.fn(async (): Promise<{ data: unknown; error: null | { message: string } }> => ({ data: {}, error: null })),
  signUp: vi.fn(async (): Promise<{ data: { session: unknown }; error: null | { message: string } }> => ({ data: { session: {} }, error: null })),
  signOut: vi.fn(async () => ({ error: null })),
};

export function asMember(p: Profile = { id: 'u1', displayName: 'Ana', avatarPath: null }) {
  backend.session = { user: { id: p.id, email: 'ana@x.es' } };
  backend.profile = p;
}

/** Implementación en memoria de src/data/api para tests de pantallas. */
export async function apiMock() {
  const actual = await vi.importActual<typeof import('../data/api')>('../data/api');
  return {
    toGameCatch: actual.toGameCatch,
    getMyProfile: vi.fn(async () => backend.profile),
    joinGroup: vi.fn(async () => backend.profile),
    updateMyName: vi.fn(async () => {}),
    updateMyAvatar: vi.fn(async () => {}),
    uploadMyAvatar: vi.fn(async () => {}),
    listProfiles: vi.fn(async () => backend.profiles),
    listCatches: vi.fn(async (f: { userId?: string; outingId?: string } = {}) =>
      backend.catches.filter((c) => (!f.userId || c.userId === f.userId) && (!f.outingId || c.outingId === f.outingId)),
    ),
    getCatch: vi.fn(async (id: string) => {
      const c = backend.catches.find((x) => x.id === id);
      if (!c) throw new Error('not_found');
      return c;
    }),
    listOutings: vi.fn(async (f: { userId?: string } = {}) =>
      backend.outings.filter((o) => !f.userId || o.ownerId === f.userId || o.companionIds.includes(f.userId)),
    ),
    getOuting: vi.fn(async (id: string) => {
      const outing = backend.outings.find((o) => o.id === id);
      if (!outing) throw new Error('not_found');
      return { outing, catches: backend.catches.filter((c) => c.outingId === id) };
    }),
    createOuting: vi.fn(async () => {}),
    endOuting: vi.fn(async () => {}),
    createCatch: vi.fn(async () => {}),
    listCustomSpecies: vi.fn(async () => backend.customSpecies),
    createCustomSpecies: vi.fn(async (input: { commonName: string; scientificName?: string; habitats: ('mar' | 'dulce')[]; rarity: Species['rarity'] }) => {
      const s: Species = {
        id: `custom-${input.commonName.toLowerCase().replace(/\s+/g, '-')}`, commonName: input.commonName, scientificName: input.scientificName ?? '',
        habitats: input.habitats, group: 'Añadidas por el grupo', rarity: input.rarity, legal: 'libre', description: 'Especie añadida por el grupo.',
        bestMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], zones: '—', createdBy: backend.profile?.id,
      };
      backend.customSpecies.push(s);
      return s;
    }),
    listReactions: vi.fn(async () => backend.reactions),
    setReaction: vi.fn(async () => {}),
    listComments: vi.fn(async () => backend.comments),
    addComment: vi.fn(async () => {}),
    deleteComment: vi.fn(async () => {}),
    listSpots: vi.fn(async () => backend.spots),
    createSpot: vi.fn(async () => {}),
    deleteSpot: vi.fn(async () => {}),
    listRods: vi.fn(async () => backend.rods),
    saveRod: vi.fn(async (r: Rod) => { backend.rods = [...backend.rods.filter((x) => x.id !== r.id), r]; }),
    deleteRod: vi.fn(async (id: string) => { backend.rods = backend.rods.filter((x) => x.id !== id); }),
    listLures: vi.fn(async () => backend.lures),
    createLure: vi.fn(async (l: { id: string; name: string; kind: Lure['kind'] }) => {
      const lure: Lure = { id: l.id, createdBy: backend.profile!.id, name: l.name, kind: l.kind, photoPath: `u1/lures/${l.id}.jpg`, photoUrl: 'https://foto/vinilo.jpg' };
      backend.lures.push(lure);
      return lure;
    }),
    deleteLure: vi.fn(async () => {}),
    setCatchLocation: vi.fn(async () => {}),
    deleteCatchPhoto: vi.fn(async () => {}),
    updateCatch: vi.fn(async () => {}),
    deleteOuting: vi.fn(async () => {}),
    updateOuting: vi.fn(async () => {}),
    deleteCatch: vi.fn(async () => {}),
    addCatchPhoto: vi.fn(async () => {}),
  };
}
