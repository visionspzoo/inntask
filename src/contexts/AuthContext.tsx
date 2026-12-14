import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'administrator' | 'user';
  phone?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('user_session');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.rpc('verify_user_login', {
        user_email: email,
        user_password: password
      });

      if (error) {
        return { error: new Error('Nieprawidłowy email lub hasło') };
      }

      if (!data || data === null) {
        return { error: new Error('Nieprawidłowy email lub hasło') };
      }

      const userData = data as User;

      if (userData.role !== 'user') {
        return { error: new Error('Brak uprawnień do logowania w tej aplikacji') };
      }

      setUser(userData);
      localStorage.setItem('user_session', JSON.stringify(userData));
      return { error: null };
    } catch (err) {
      return { error: new Error('Nieprawidłowy email lub hasło') };
    }
  };

  const signOut = async () => {
    setUser(null);
    localStorage.removeItem('user_session');
  };

  const updatePassword = async (newPassword: string) => {
    try {
      if (!user) return { error: new Error('Nie jesteś zalogowany') };

      const passwordHash = await supabase.rpc('crypt', {
        password: newPassword,
        salt: await supabase.rpc('gen_salt', { type: 'bf' })
      });

      const { error } = await supabase
        .from('users')
        .update({ password_hash: passwordHash.data })
        .eq('id', user.id);

      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const resetPassword = async (email: string) => {
    return { error: new Error('Skontaktuj się z administratorem, aby zresetować hasło') };
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, updatePassword, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
