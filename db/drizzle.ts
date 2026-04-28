import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import * as schema from './schema';

const expoDb = openDatabaseSync('eventra.db');

// Migration handled via useDatabase hook and drizzle-kit

export const db = drizzle(expoDb, { schema });
