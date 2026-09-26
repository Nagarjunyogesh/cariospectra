import React, { createContext, useContext, useEffect, useState } from 'react';
import * as db from '../db/database';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [initializing, setInitializing] = useState(true);

  // Restore the local session on launch.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const u = await db.getSessionUser();
        if (active && u) {
          setUser(u);
          setProfile(await db.getProfile(u.id));
        }
      } catch (e) {
        // fresh/empty DB — ignore
      } finally {
        if (active) setInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const signUp = async (email, password) => {
    const u = await db.signUp(email, password);
    setUser(u);
    setProfile(await db.getProfile(u.id));
    return u;
  };

  const signIn = async (email, password) => {
    const u = await db.signIn(email, password);
    setUser(u);
    setProfile(await db.getProfile(u.id));
    return u;
  };

  const signOut = async () => {
    await db.clearSession();
    setUser(null);
    setProfile(null);
  };

  const saveProfile = async (data) => {
    const p = await db.saveProfile(user.id, data);
    setProfile(p);
    return p;
  };

  return (
    <AuthContext.Provider
      value={{ user, profile, initializing, signUp, signIn, signOut, saveProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

/** A profile counts as complete once the core identity fields are filled. */
export function isProfileComplete(profile) {
  return !!(profile && profile.full_name && profile.dob && profile.sex);
}
