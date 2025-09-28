
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase-client';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';

interface UserProfile {
  id: string;
  name: string | null;
  role: 'student' | 'parent';
  photoURL?: string | null;
  email?: string;
}

interface User extends SupabaseUser, UserProfile {}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ role: 'student' | 'parent' }>;
  signup: (email: string, password: string, firstName: string, lastName: string, role: 'student' | 'parent') => Promise<void>;
  logout: () => Promise<void>;
  linkStudent: (secretKey: string) => Promise<void>;
  refetchUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const fetchUserProfile = useCallback(async (sessionUser: SupabaseUser | null): Promise<User | null> => {
    if (!sessionUser) {
      setUser(null);
      return null;
    }
    
    try {
        const { data: profile } = await supabase
        .from('profiles')
        .select('id, name, role, avatar_url, email')
        .eq('id', sessionUser.id)
        .single();
        
        if (profile) {
        const fullUser: User = {
            ...sessionUser,
            id: profile.id,
            name: profile.name,
            role: profile.role,
            photoURL: profile.avatar_url,
            email: profile.email || sessionUser.email,
        };
        setUser(fullUser);
        return fullUser;
        }
    } catch (error) {
        console.error("Error fetching user profile, signing out.", error);
        await supabase.auth.signOut();
    }
    
    setUser(null);
    return null;
  }, []);

  const refetchUser = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    await fetchUserProfile(session?.user ?? null);
  }, [fetchUserProfile]);


  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setLoading(true);
        if (event === 'SIGNED_OUT') {
          setUser(null);
          router.push('/login');
        } else if (session?.user){
          await fetchUserProfile(session.user);
        } else {
           setUser(null);
        }
        setLoading(false);
      }
    );
    
    // Initial load
    const checkInitialSession = async () => {
       const { data: { session } } = await supabase.auth.getSession();
       await fetchUserProfile(session?.user || null);
       setLoading(false);
    }
    checkInitialSession();


    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, [fetchUserProfile, router]);


  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data.user) {
        const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();
        if (profile) {
            return { role: profile.role as 'student' | 'parent' };
        }
    }
    throw new Error("User profile not found.");
  };

  const signup = async (email: string, password: string, firstName: string, lastName: string, role: 'student' | 'parent') => {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: `${firstName} ${lastName}`,
                role: role,
                email: email, // Pass email in metadata
            }
        }
    });

    if (error) throw error;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const linkStudent = async (secretKey: string) => {
    if (!user || user.role !== 'parent') {
      throw new Error("Only parents can link students.");
    }
    
    const { error } = await supabase.rpc('link_student_by_key', {
      p_parent_id: user.id,
      p_secret_key: secretKey
    });

    if (error) {
      console.error('Error linking student:', error);
      throw new Error(error.message || "Could not link student account.");
    }
  };

  useEffect(() => {
    if (loading) return;

    const isAuthRoute = pathname === '/login' || pathname === '/signup';
    const isProtectedRoute = pathname.startsWith('/student') || pathname.startsWith('/parent');
    
    if (!user && isProtectedRoute) {
        router.push('/login');
    }
    
    if (user && isAuthRoute) {
        router.push(user.role === 'student' ? '/student/dashboard' : '/parent/dashboard');
    }

  }, [user, loading, pathname, router]);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, linkStudent, refetchUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
