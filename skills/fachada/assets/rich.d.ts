type Disposable = { destroy(): void };
type SpringOptions = { stiffness?: number; damping?: number; mass?: number; precision?: number };
export type Shape = (ctx: CanvasRenderingContext2D, width: number, height: number) => void;

export function isReduced(): boolean;
export function canHover(): boolean;
export function range(v: number, a: number, b: number): number;
export function lerp(a: number, b: number, t: number): number;
export function easeOut(t: number): number;
export function smooth(t: number): number;
export function createLoop(element: Element, step: (dt: number, time: number, ms: number) => boolean | void): Disposable & { wake(): void };
export type Quality = { quality: number; tired: boolean };
export function createGovernor(onChange?: (state: Quality) => void): Quality & { frame(ms: number): void };
export class Spring {
    constructor(value?: number, options?: SpringOptions);
    value: number;
    target: number;
    velocity: number;
    step(dt: number): boolean;
    jump(to: number): void;
}
export function particles(
    canvas: HTMLCanvasElement,
    options: { shape: Shape; count?: number; size?: number; repel?: number; stiffness?: number; damping?: number; drift?: number; maxDpr?: number },
): (Disposable & { to(shape: Shape): void; burst(x: number, y: number, force?: number): void }) | null;
export function shader(
    canvas: HTMLCanvasElement,
    options: { fragment: string; values?: Record<string, number>; still?: number; animate?: boolean; spring?: SpringOptions; springs?: Record<string, SpringOptions>; rest?: number; maxDpr?: number; onError?: (error: unknown) => void },
): (Disposable & { set(name: string, value: number): void }) | null;
export function tilt(element: HTMLElement, options?: { max?: number; stiffness?: number; damping?: number }): Disposable;
export function stage(section: HTMLElement, render: (progress: number) => void): Disposable;
