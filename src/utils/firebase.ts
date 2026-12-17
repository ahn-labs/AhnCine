import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

function getFirebaseAppInstance(): FirebaseApp | null {
  if (!isFirebaseConfigured) return null;
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return cachedApp;
}

export function getFirebaseAuthInstance(): Auth | null {
  const app = getFirebaseAppInstance();
  if (!app) return null;
  if (!cachedAuth) {
    cachedAuth = getAuth(app);
    // Complete any pending mobile redirect login cleanly
    void getRedirectResult(cachedAuth).catch(() => {});
  }
  return cachedAuth;
}

export function getFirestoreInstance(): Firestore | null {
  const app = getFirebaseAppInstance();
  if (!app) return null;
  if (!cachedDb) {
    try {
      cachedDb = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } catch {
      cachedDb = getFirestore(app);
    }
  }
  return cachedDb;
}

export function formatFirebaseError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return '로그인이 취소되었습니다.';
    case 'auth/unauthorized-domain':
      return '현재 도메인이 Firebase 승인된 도메인에 등록되지 않았습니다.';
    case 'auth/operation-not-allowed':
      return 'Firebase 콘솔에서 Google 로그인을 활성화해 주세요.';
    case 'permission-denied':
      return 'Firestore 접근 권한이 없습니다. 보안 규칙(Security Rules)을 확인해 주세요.';
    case 'unavailable':
      return '네트워크 연결이 불안정합니다. 오프라인 기록은 로컬에 유지됩니다.';
    default:
      return err instanceof Error ? err.message : 'Firebase 동기화 중 오류가 발생했습니다.';
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    throw new Error('Firebase 설정(VITE_FIREBASE_*)이 아직 구성되지 않았습니다.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const credential = await signInWithPopup(auth, provider);
    return credential.user;
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw new Error(formatFirebaseError(err));
  }
}

export async function signOutFirebase(): Promise<void> {
  const auth = getFirebaseAuthInstance();
  if (!auth) return;
  await signOut(auth);
}

export function subscribeAuthState(callback: (user: User | null) => void): Unsubscribe {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
