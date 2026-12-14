import { createContext, useContext, useState } from 'react';
import { supabase } from '../lib/supabase';

interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: 'administrator' | 'user';
  phone?: string;
}

interface AdminAuthContextType {
  adminUser: AdminUser | null;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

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

      const admin = data as AdminUser;

      if (admin.role !== 'administrator') {
        return { error: new Error('Brak uprawnień administratora') };
      }

      setAdminUser(admin);
      localStorage.setItem('admin_session', JSON.stringify(admin));
      return { error: null };
    } catch (err) {
      return { error: new Error('Nieprawidłowy email lub hasło') };
    }
  };

  const signOut = () => {
    setAdminUser(null);
    localStorage.removeItem('admin_session');
  };

  return (
    <AdminAuthContext.Provider value={{ adminUser, signIn, signOut }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
