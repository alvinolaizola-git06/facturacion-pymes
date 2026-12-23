// Historia H3.2 · Deshacer y rehacer usando la pila Stack<T> ya resuelta de la plantilla.
// Mantiene dos pilas (LIFO): `undoStack` guarda los estados previos y `redoStack`
// guarda los estados que se deshicieron para poder rehacerlos con Ctrl+Y.
import { Stack } from '../shared/structures/stack.ts';

export class UndoRedoHistory<T> {
  #undo = new Stack<T>();
  #redo = new Stack<T>();
  #current: T;

  constructor(initialState: T) {
    this.#current = initialState;
  }

  get current(): T {
    return this.#current;
  }

  get canUndo(): boolean {
    return !this.#undo.isEmpty();
  }

  get canRedo(): boolean {
    return !this.#redo.isEmpty();
  }

  /** Registra un nuevo estado y limpia la pila de rehacer. */
  record(nextState: T): void {
    this.#undo.push(this.#current);
    this.#current = nextState;
    this.#redo.clear();
  }

  /** Ctrl+Z: vuelve al estado anterior si existe. */
  undo(): T | undefined {
    const previous = this.#undo.pop();
    if (previous === undefined) return undefined;
    this.#redo.push(this.#current);
    this.#current = previous;
    return this.#current;
  }

  /** Ctrl+Y: recupera el estado que se acaba de deshacer. */
  redo(): T | undefined {
    const next = this.#redo.pop();
    if (next === undefined) return undefined;
    this.#undo.push(this.#current);
    this.#current = next;
    return this.#current;
  }
}
