import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { db } from '../../db/drizzle';
import { users } from '../../db/schema';
import { eq } from 'drizzle-orm';

interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'user' | 'admin';
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (userData: Omit<User, 'id'> & { password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  async function loadUser() {
    try {
      const storedUser = await SecureStore.getItemAsync('user_session');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        // Verify user still exists in DB
        const dbUser = await db.query.users.findFirst({
          where: eq(users.id, userData.id)
        });
        if (dbUser) {
          setUser(dbUser as User);
        } else {
          await SecureStore.deleteItemAsync('user_session');
        }
      }
    } catch (e) {
      console.error('Failed to load user session', e);
    } finally {
      setIsLoading(false);
    }
  }

  async function signIn(email: string, password: string) {
    const trimmedEmail = email.trim();
    const dbUser = await db.query.users.findFirst({
      where: (users, { sql }) => sql`lower(${users.email}) = lower(${trimmedEmail})`
    });

    if (!dbUser || dbUser.password !== password) {
      throw new Error('Invalid email or password');
    }

    const { password: _, ...userData } = dbUser;
    setUser(userData as User);
    await SecureStore.setItemAsync('user_session', JSON.stringify(userData));
  }

  async function signUp(userData: Omit<User, 'id'> & { password: string }) {
    const trimmedEmail = userData.email.trim();
    const existing = await db.query.users.findFirst({
      where: (users, { sql }) => sql`lower(${users.email}) = lower(${trimmedEmail})`
    });

    if (existing) {
      throw new Error('User already exists');
    }

    const result = await db.insert(users).values({
      ...userData,
      email: trimmedEmail.toLowerCase()
    }).returning();
    const newUser = result[0];
    
    const { password: _, ...sessionData } = newUser;
    setUser(sessionData as User);
    await SecureStore.setItemAsync('user_session', JSON.stringify(sessionData));
  }

  async function signOut() {
    setUser(null);
    await SecureStore.deleteItemAsync('user_session');
  }

  async function resetPassword(email: string, newPassword: string) {
    const trimmedEmail = email.trim();
    
    // Find user using case-insensitive comparison
    const dbUser = await db.query.users.findFirst({
      where: (users, { sql }) => sql`lower(${users.email}) = lower(${trimmedEmail})`
    });

    if (!dbUser) {
      throw new Error('No account found with this email address.');
    }

    // Update password using the specific user ID for precision
    await db.update(users)
      .set({ password: newPassword })
      .where(eq(users.id, dbUser.id))
      .execute();
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut, resetPassword }}>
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
