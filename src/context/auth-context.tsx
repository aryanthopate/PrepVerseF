"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged, User, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from '@/lib/firebase';
import { Student, Parent, AppUser, SignUpData, SignInData } from '@/lib/types';
import { useRouter, usePathname } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  signUp: (data: SignUpData) => Promise<void>;
  signIn: (data: SignInData) => Promise<void>;
  signOut: () => Promise<void>;
  linkStudent: (studentEmail: string, secretKey: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data() as AppUser;
          setUser({ ...userData, uid: firebaseUser.uid });
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signUp = async (data: SignUpData) => {
    const { email, password, name, role } = data;
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      let newUser: Omit<AppUser, 'uid'>;

      if (role === 'student') {
        const secretKey = `prep_${Math.random().toString(36).substring(2, 10)}`;
        newUser = {
          email: firebaseUser.email!,
          name,
          role,
          secretKey,
          linkedParentId: null,
        } as Omit<Student, 'uid'>;
      } else {
        newUser = {
          email: firebaseUser.email!,
          name,
          role,
          linkedStudentId: null,
        } as Omit<Parent, 'uid'>;
      }

      await setDoc(doc(db, "users", firebaseUser.uid), newUser);
      setUser({ ...newUser, uid: firebaseUser.uid });

      if (role === 'student') {
        router.push('/student/dashboard');
      } else {
        router.push('/parent/link');
      }
    } catch (error: any) {
      console.error("Sign up error:", error);
      toast({ variant: "destructive", title: "Sign up failed", description: error.message });
    }
  };

  const signIn = async (data: SignInData) => {
    const { email, password } = data;
    try {
      await signInWithEmailAndPassword(auth, email, password);
      const userDoc = await getDoc(doc(db, "users", auth.currentUser!.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data() as AppUser;
         if (userData.role === 'student') {
            router.push('/student/dashboard');
        } else if (userData.role === 'parent' && !userData.linkedStudentId) {
            router.push('/parent/link');
        }
         else {
            router.push('/parent/dashboard');
        }
      }
    } catch (error: any) {
      console.error("Sign in error:", error);
      toast({ variant: "destructive", title: "Sign in failed", description: error.message });
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      router.push('/login');
    } catch (error: any) {
      console.error("Sign out error:", error);
      toast({ variant: "destructive", title: "Sign out failed", description: error.message });
    }
  };

  const linkStudent = async (studentEmail: string, secretKey: string) => {
    // This is a simplified version. A real implementation would query for the student.
    // For this mock, we'll assume the link is successful and just update the parent's state.
    if (user && user.role === 'parent') {
        try {
            // In a real app, you would query the 'users' collection to find a student
            // with the matching email and secretKey.
            // For now, we'll simulate this.
            const studentId = "mock_student_id"; //
            await setDoc(doc(db, "users", user.uid), { linkedStudentId: studentId }, { merge: true });
            
            setUser(prevUser => {
                if (!prevUser || prevUser.role !== 'parent') return prevUser;
                return { ...prevUser, linkedStudentId: studentId };
            });
            
            toast({ title: "Success", description: "Student account linked successfully." });
            router.push('/parent/dashboard');

        } catch (error: any) {
             toast({ variant: "destructive", title: "Linking failed", description: "Could not find a matching student. Please check the email and secret key." });
        }
    }
  };

  // Route protection logic
  useEffect(() => {
    if (loading) return;

    const isAuthPage = pathname === '/login' || pathname === '/signup';
    const isStudentPage = pathname.startsWith('/student');
    const isParentPage = pathname.startsWith('/parent');
    
    if (!user && (isStudentPage || isParentPage)) {
      router.push('/login');
    }

    if (user) {
      if (isAuthPage) {
        if(user.role === 'student') router.push('/student/dashboard');
        else router.push('/parent/dashboard');
      } else if (isStudentPage && user.role !== 'student') {
        router.push('/parent/dashboard');
      } else if (isParentPage && user.role !== 'parent') {
        router.push('/student/dashboard');
      } else if (user.role === 'parent' && !user.linkedStudentId && pathname !== '/parent/link') {
        router.push('/parent/link');
      }
    }
  }, [user, loading, pathname, router]);

  const value = { user, loading, signUp, signIn, signOut, linkStudent };

  return (
    <AuthContext.Provider value={value}>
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
