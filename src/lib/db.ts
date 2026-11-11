import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let database: NeonQueryFunction<false, false> | undefined;

export function getDatabase(): NeonQueryFunction<false, false> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL belum dikonfigurasi.');
  }

  database ??= neon<false, false>(connectionString);
  return database;
}

export function asRows<T>(result: unknown): T[] {
  if (!Array.isArray(result)) {
    throw new Error('Neon Database API mengembalikan format hasil query yang tidak valid.');
  }
  return result as T[];
}
