declare module "d3-force-3d" {
  export interface ForceNode3D {
    id: string;
    x?: number;
    y?: number;
    z?: number;
    vx?: number;
    vy?: number;
    vz?: number;
    fx?: number | null;
    fy?: number | null;
    fz?: number | null;
    index?: number;
  }

  export interface ForceLink3D<N extends ForceNode3D = ForceNode3D> {
    source: string | N;
    target: string | N;
    index?: number;
  }

  export interface Simulation3D<N extends ForceNode3D = ForceNode3D> {
    nodes(nodes?: N[]): this;
    force(name: string, force?: unknown): this;
    alpha(alpha?: number): this;
    alphaTarget(target?: number): this;
    alphaDecay(decay?: number): this;
    velocityDecay(decay?: number): this;
    tick(iterations?: number): this;
    stop(): this;
    restart(): this;
    on(typenames: string, callback?: (() => void) | null): this;
  }

  export function forceSimulation<N extends ForceNode3D = ForceNode3D>(
    nodes?: N[],
    numDimensions?: number
  ): Simulation3D<N>;

  export function forceLink<N extends ForceNode3D = ForceNode3D>(
    links?: ForceLink3D<N>[]
  ): {
    id(fn: (d: N) => string): ReturnType<typeof forceLink<N>>;
    distance(d: number | ((link: ForceLink3D<N>) => number)): ReturnType<typeof forceLink<N>>;
    strength(s: number | ((link: ForceLink3D<N>) => number)): ReturnType<typeof forceLink<N>>;
  };

  export function forceManyBody<N extends ForceNode3D = ForceNode3D>(): {
    strength(s: number | ((node: N) => number)): ReturnType<typeof forceManyBody<N>>;
  };

  export function forceCenter(x?: number, y?: number, z?: number): unknown;
  export function forceCollide<N extends ForceNode3D = ForceNode3D>(
    radius?: number | ((node: N) => number)
  ): unknown;
  export function forceX<N extends ForceNode3D = ForceNode3D>(
    x?: number | ((node: N) => number)
  ): {
    strength(s: number): ReturnType<typeof forceX<N>>;
  };
  export function forceY<N extends ForceNode3D = ForceNode3D>(
    y?: number | ((node: N) => number)
  ): {
    strength(s: number): ReturnType<typeof forceY<N>>;
  };
  export function forceZ<N extends ForceNode3D = ForceNode3D>(
    z?: number | ((node: N) => number)
  ): {
    strength(s: number): ReturnType<typeof forceZ<N>>;
  };
}
