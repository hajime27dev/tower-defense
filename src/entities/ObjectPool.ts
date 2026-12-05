/** A small bounded object pool used for repeatedly spawned game entities. */
export class ObjectPool<T> {
  private readonly available: T[] = [];

  constructor(
    private readonly create: () => T,
    private readonly reset: (item: T) => void,
    private readonly maxSize = 64,
  ) {}

  acquire(initialize: (item: T) => void): T {
    const item = this.available.pop() ?? this.create();
    initialize(item);
    return item;
  }

  release(item: T): void {
    this.reset(item);
    if (this.available.length < this.maxSize) this.available.push(item);
  }

  get size(): number {
    return this.available.length;
  }
}
