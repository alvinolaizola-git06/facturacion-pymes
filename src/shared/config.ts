// Configuración por entorno (Unidad 1 · Historia H2.2).
// Equivale a la "compilación condicional" (#ifdef DEBUG) de C: el mismo código
// activa o silencia diagnósticos según el entorno, garantizando que en producción
// (NODE_ENV=production) jamás se emitan trazas de depuración.

export type Config = {
  port: number;
  databaseUrl: string;
  debug: boolean;
  isProduction: boolean;
};

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}. Copia .env.example a .env y revisa sus valores.`);
  }
  return value;
}

export function isDebugActive(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.NODE_ENV === 'production') {
    return false;
  }
  return env.DEBUG === 'true';
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const isProduction = env.NODE_ENV === 'production';
  return {
    port: Number(env.PORT ?? 3000),
    databaseUrl: required(env, 'DATABASE_URL'),
    debug: isDebugActive(env),
    isProduction,
  };
}
