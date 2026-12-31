import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { DjProfile, MixDocument, MixLike } from '../types';

export function subscribePublicMixes(
  onUpdate: (mixes: MixDocument[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'mixes'), where('isPublic', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const rows: MixDocument[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MixDocument, 'id'>),
      }));
      rows.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      onUpdate(rows);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'mixes');
    },
  );
}

export function subscribeUserMixes(
  uid: string,
  onUpdate: (mixes: MixDocument[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'mixes'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const rows: MixDocument[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MixDocument, 'id'>),
      }));
      rows.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      onUpdate(rows);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'mixes');
    },
  );
}

export function subscribeMixLikes(
  onUpdate: (likes: MixLike[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'mixLikes'));
  return onSnapshot(
    q,
    (snap) => {
      const rows: MixLike[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MixLike, 'id'>),
      }));
      onUpdate(rows);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'mixLikes');
    },
  );
}

export async function saveMixToCloud(
  mix: Omit<MixDocument, 'id'>,
  existingMixId?: string,
): Promise<string> {
  const cleanPayload: Record<string, unknown> = {
    ownerId: mix.ownerId,
    ownerName: mix.ownerName.slice(0, 60),
    title: mix.title.trim().slice(0, 80),
    clubId: mix.clubId,
    genre: mix.genre.slice(0, 50),
    bpm: Math.max(60, Math.min(200, Math.round(mix.bpm))),
    transpose: Math.max(-6, Math.min(6, Math.round(mix.transpose))),
    bars: mix.bars,
    clips: mix.clips.slice(0, 240),
    trackStates: mix.trackStates.slice(0, 20),
    fxState: mix.fxState,
    isPublic: Boolean(mix.isPublic),
    createdAt: mix.createdAt,
    updatedAt: mix.updatedAt,
  };

  if (mix.customPattern) {
    cleanPayload.customPattern = mix.customPattern;
  }
  if (mix.userLoops && mix.userLoops.length > 0) {
    cleanPayload.userLoops = mix.userLoops.slice(0, 24);
  }
  if (typeof mix.loopStartBar === 'number') {
    cleanPayload.loopStartBar = Math.max(0, Math.min(32, mix.loopStartBar));
  }
  if (typeof mix.loopEndBar === 'number') {
    cleanPayload.loopEndBar = Math.max(0, Math.min(32, mix.loopEndBar));
  }
  if (mix.remixedFromId) {
    cleanPayload.remixedFromId = mix.remixedFromId.slice(0, 128);
  }
  if (mix.remixedFromTitle) {
    cleanPayload.remixedFromTitle = mix.remixedFromTitle.slice(0, 80);
  }

  try {
    if (existingMixId) {
      const { ownerId: _owner, createdAt: _created, ...updatePayload } = cleanPayload;
      await updateDoc(doc(db, 'mixes', existingMixId), updatePayload);
      return existingMixId;
    }
    const created = await addDoc(collection(db, 'mixes'), cleanPayload);
    return created.id;
  } catch (err) {
    handleFirestoreError(err, existingMixId ? OperationType.UPDATE : OperationType.CREATE, 'mixes');
  }
}

export async function toggleMixVisibility(mixId: string, isPublic: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'mixes', mixId), {
      isPublic,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `mixes/${mixId}`);
  }
}

export async function deleteMixFromCloud(mixId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mixes', mixId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `mixes/${mixId}`);
  }
}

export async function toggleMixLike(mixId: string, uid: string, currentlyLiked: boolean): Promise<void> {
  const likeId = `${mixId}_${uid}`;
  const ref = doc(db, 'mixLikes', likeId);
  try {
    if (currentlyLiked) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        mixId,
        ownerId: uid,
        createdAt: new Date().toISOString(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, currentlyLiked ? OperationType.DELETE : OperationType.CREATE, `mixLikes/${likeId}`);
  }
}

export async function loadOrInitDjProfile(uid: string, fallbackName: string): Promise<DjProfile> {
  const ref = doc(db, 'profiles', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as DjProfile;
    }
    const fresh: DjProfile = {
      ownerId: uid,
      djName: (fallbackName || 'Resident DJ').slice(0, 60),
      homeClubId: 'joburg-amapiano',
      bio: 'Crafting global club grooves on Club World.',
      xp: 100,
      playedClubs: ['joburg-amapiano'],
      updatedAt: new Date().toISOString(),
    };
    await setDoc(ref, fresh);
    return fresh;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `profiles/${uid}`);
  }
}

export async function saveDjProfile(profile: DjProfile): Promise<void> {
  const ref = doc(db, 'profiles', profile.ownerId);
  try {
    await setDoc(ref, {
      ownerId: profile.ownerId,
      djName: profile.djName.trim().slice(0, 60) || 'Resident DJ',
      homeClubId: profile.homeClubId,
      bio: profile.bio.trim().slice(0, 240),
      xp: Math.max(0, Math.min(1000000, Math.round(profile.xp))),
      playedClubs: Array.from(new Set(profile.playedClubs)).slice(0, 20),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `profiles/${profile.ownerId}`);
  }
}
