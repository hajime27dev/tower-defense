type GameEventMap = {
  'menu:startRequested': [];
  'game:ready': [];
};

type EventName = keyof GameEventMap;
type Listener<K extends EventName> = (...args: GameEventMap[K]) => void;

/** A small typed event bus for communication between game systems and UI. */
export class EventBus {
  private readonly listeners = new Map<
    EventName,
    Set<(...args: never[]) => void>
  >();

  on<K extends EventName>(event: K, listener: Listener<K>): () => void {
    const listeners = this.listeners.get(event) ?? new Set();
    listeners.add(listener as (...args: never[]) => void);
    this.listeners.set(event, listeners);
    return () => this.off(event, listener);
  }

  once<K extends EventName>(event: K, listener: Listener<K>): () => void {
    let unsubscribe: () => void = () => {};
    const wrapped: Listener<K> = (...args) => {
      unsubscribe();
      listener(...args);
    };
    unsubscribe = this.on(event, wrapped);
    return unsubscribe;
  }

  off<K extends EventName>(event: K, listener: Listener<K>): void {
    const listeners = this.listeners.get(event);
    listeners?.delete(listener as (...args: never[]) => void);
    if (listeners?.size === 0) this.listeners.delete(event);
  }

  emit<K extends EventName>(event: K, ...args: GameEventMap[K]): void {
    this.listeners
      .get(event)
      ?.forEach((listener) => listener(...(args as never[])));
  }
}

export const eventBus = new EventBus();
