// Pruebas unitarias de deshacer y rehacer con Stack<T> (H3.2).
import { describe, expect, it } from 'vitest';
import { UndoRedoHistory } from '../../src/invoices/invoice-history.ts';

describe('UndoRedoHistory con Stack (H3.2)', () => {
  it('deshace con undo() y rehace con redo() respetando el orden LIFO', () => {
    const history = new UndoRedoHistory({ description: '', price: '100' });
    expect(history.canUndo).toBe(false);
    expect(history.canRedo).toBe(false);

    history.record({ description: 'Consultoría', price: '100' });
    history.record({ description: 'Consultoría fiscal', price: '250' });

    expect(history.canUndo).toBe(true);
    expect(history.undo()).toEqual({ description: 'Consultoría', price: '100' });
    expect(history.canRedo).toBe(true);
    expect(history.undo()).toEqual({ description: '', price: '100' });
    expect(history.undo()).toBeUndefined();

    expect(history.redo()).toEqual({ description: 'Consultoría', price: '100' });
    expect(history.redo()).toEqual({ description: 'Consultoría fiscal', price: '250' });
    expect(history.redo()).toBeUndefined();
  });

  it('limpia la pila de rehacer cuando se registra una acción nueva tras deshacer', () => {
    const history = new UndoRedoHistory('A');
    history.record('B');
    history.record('C');
    history.undo(); // ahora en B
    history.record('D');

    expect(history.current).toBe('D');
    expect(history.canRedo).toBe(false);
    expect(history.redo()).toBeUndefined();
    expect(history.undo()).toBe('B');
  });
});
