import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { campusDataSource, type MockSession, type SignUpInput } from '@/data';
import { logEvent } from '@/utils/log';

type SessionStatus = 'loading' | 'authenticated' | 'guest';

type SessionContextValue = {
  session: MockSession | null;
  status: SessionStatus;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<MockSession | null>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<MockSession | null>(null);
  const [status, setStatus] = useState<SessionStatus>('loading');

  useEffect(() => {
    let active = true;

    const unsubscribe = campusDataSource.subscribeAuth((next) => {
      if (!active) {
        return;
      }
      setSession(next);
      setStatus(next ? 'authenticated' : 'guest');
    });

    campusDataSource
      .getSession()
      .then((current) => {
        if (!active) {
          return;
        }
        setSession(current);
        setStatus(current ? 'authenticated' : 'guest');
      })
      .catch(() => {
        if (active) {
          setSession(null);
          setStatus('guest');
        }
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const next = await campusDataSource.signIn(email, password);
    setSession(next);
    setStatus('authenticated');
    logEvent('session_sign_in');
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const next = await campusDataSource.signUp(input);
    if (next) {
      setSession(next);
      setStatus('authenticated');
    }
    logEvent('session_sign_up');
    return next;
  }, []);

  const signOut = useCallback(async () => {
    await campusDataSource.signOut();
    setSession(null);
    setStatus('guest');
    logEvent('session_sign_out');
  }, []);

  const value = useMemo(
    () => ({ session, status, signIn, signUp, signOut }),
    [session, status, signIn, signUp, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return value;
}
