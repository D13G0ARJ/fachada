/** Dónde está cada cosa. Kilómetros, con x hacia el este y z hacia el sur; el origen es el centro del parque. */

export const ROTOR_KM = 0.164;
export const RATED_MW = 8;

const ROWS = 'ABCDEF';
const PER_ROW = 8;
const ROW_STEP_KM = 1.15; // 7 diámetros
const ROW_HEADING = 66; // de la fila A a la F: casi el viento dominante, el peor caso para las estelas
const COLUMN_STEP_KM = 1.08;
const COLUMN_HEADING = 2; // dentro de cada fila, de sur a norte

/** Rumbo en grados (0 norte, 90 este) a vector del plano. */
export function heading(degrees) {
    const angle = (degrees * Math.PI) / 180;
    return { x: Math.sin(angle), z: -Math.cos(angle) };
}

function placeTurbines() {
    const across = heading(ROW_HEADING);
    const along = heading(COLUMN_HEADING);
    return [...ROWS].flatMap((letter, row) =>
        Array.from({ length: PER_ROW }, (_, column) => {
            const u = (row - (ROWS.length - 1) / 2) * ROW_STEP_KM;
            const v = (column - (PER_ROW - 1) / 2) * COLUMN_STEP_KM;
            return {
                id: `${letter}${String(column + 1).padStart(2, '0')}`,
                index: row * PER_ROW + column,
                x: across.x * u + along.x * v,
                z: across.z * u + along.z * v,
            };
        }),
    );
}

export const TURBINES = placeTurbines();
export const TURBINE_BY_ID = new Map(TURBINES.map((turbine) => [turbine.id, turbine]));
export const INSTALLED_MW = TURBINES.length * RATED_MW;

/** La subestación ocupa un hueco entre cuatro máquinas. */
const [c4, d5] = [TURBINE_BY_ID.get('C04'), TURBINE_BY_ID.get('D05')];
export const SUBSTATION = { x: (c4.x + d5.x) / 2, z: (c4.z + d5.z) / 2 };

/** Por aquí entran los barcos que vienen de puerto. */
export const HARBOUR_GATE = { x: 7.4, z: 5.2 };
