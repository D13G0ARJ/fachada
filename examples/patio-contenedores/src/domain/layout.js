/** Medidas del patio, en metros. x corre a lo largo de los bloques; z crece hacia la puerta. */
export const WIDTH = 2.438;
export const SLOT_PITCH = 13;
export const ROW_PITCH = 2.9;
export const ROWS = 6;
export const SLOTS = 7;
export const MAX_TIER = 4;
export const HALF_OFFSET = 3.2;

export const BLOCKS = [
    { id: 'A', z: 0, crane: 'RTG 1', kind: 'dry' },
    { id: 'B', z: -30, crane: 'RTG 2', kind: 'dry' },
    { id: 'R', z: -60, crane: 'RTG 3', kind: 'reefer' },
];

export const blockOf = (id) => BLOCKS.find((block) => block.id === id);
export const LANE_Z = 3.6; // carril de camiones, delante de la fila 1
export const QUEUE_LANES = [15.4, 20.2];
export const slotX = (slot) => (slot + 0.5) * SLOT_PITCH;
export const rowZ = (block, row) => blockOf(block).z - (row - 0.5) * ROW_PITCH;

/** Impar para 20 pies, par para 40: la numeración que se usa en los patios. */
export const bayNumber = (slot, half) => (half === null ? slot * 4 + 2 : slot * 4 + 1 + half * 2);
export const twoDigits = (n) => String(n).padStart(2, '0');

export function centerX(container) {
    const x = slotX(container.slot);
    return container.half === null ? x : x + (container.half ? HALF_OFFSET : -HALF_OFFSET);
}
