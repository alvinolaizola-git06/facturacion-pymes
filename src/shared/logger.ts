// Registro estructurado mínimo (historia H2.2).
// Analogía con #ifdef DEBUG en C: `logger.debug` verifica `isDebugActive()` y en
// producción (NODE_ENV === 'production') no imprime absolutamente ningún mensaje DEBUG.
import { isDebugActive } from './config.ts';

function stamp(): string {
  return new Date().toISOString();
}

export const logger = {
  info(message: string): void {
    console.log(`${stamp()} INFO  ${message}`);
  },
  error(message: string, error?: unknown): void {
    console.error(`${stamp()} ERROR ${message}`, error ?? '');
  },
  debug(message: string): void {
    if (isDebugActive(process.env)) {
      console.log(`${stamp()} DEBUG ${message}`);
    }
  },
};
