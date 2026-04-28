import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { db } from '../db/drizzle';
import migrations from '../drizzle/migrations';

export function useDatabase() {
  const { success, error } = useMigrations(db, migrations);
  return { success, error };
}
