// Pruebas unitarias de configuración por entorno y modo DEBUG (historia H2.2).
import { describe, expect, it, vi } from 'vitest';
import { isDebugActive, loadConfig } from '../../src/shared/config.ts';
import { logger } from '../../src/shared/logger.ts';

describe('Configuración por entorno y modo DEBUG (H2.2)', () => {
  it('activa debug en desarrollo cuando DEBUG=true', () => {
    const cfg = loadConfig({
      DATABASE_URL: 'postgres://app:app@localhost:5433/app',
      DEBUG: 'true',
      NODE_ENV: 'development',
    });
    expect(cfg.debug).toBe(true);
    expect(cfg.isProduction).toBe(false);
  });

  it('desactiva debug obligatoriamente cuando NODE_ENV=production aunque DEBUG=true', () => {
    expect(
      isDebugActive({
        DEBUG: 'true',
        NODE_ENV: 'production',
      }),
    ).toBe(false);
  });

  it('logger.debug no escribe nada en consola cuando NODE_ENV=production', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevDebug = process.env.DEBUG;
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      process.env.NODE_ENV = 'production';
      process.env.DEBUG = 'true';
      logger.debug('mensaje secreto de depuración');
      expect(spy).not.toHaveBeenCalled();

      process.env.NODE_ENV = 'development';
      process.env.DEBUG = 'true';
      logger.debug('traza en desarrollo');
      expect(spy).toHaveBeenCalledOnce();
    } finally {
      process.env.NODE_ENV = prevEnv;
      process.env.DEBUG = prevDebug;
      spy.mockRestore();
    }
  });
});
