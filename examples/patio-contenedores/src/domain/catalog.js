/** Líneas inventadas, con nombres de plantas y aves de marisma. Pinturas gastadas por el sol, no de catálogo. */
export const LINES = [
    { name: 'ESPARTINA', owner: 'ESQU', paints: ['#7a473d', '#854f43', '#6d403a'], ink: '#ece7e0' },
    { name: 'GARCETA', owner: 'GZXU', paints: ['#455c6b', '#506875', '#3d5261'], ink: '#eceeed' },
    { name: 'TARAY', owner: 'TYXU', paints: ['#627467', '#586a5f', '#6d7b6e'], ink: '#edeee8' },
    { name: 'SALICOR', owner: 'SLQU', paints: ['#a57c4a', '#ab8759', '#987043'], ink: '#f3eee5' },
    { name: 'JUNCAL', owner: 'JNXU', paints: ['#909594', '#838887', '#9da09d'], ink: '#2d3332' },
    { name: 'LIMONIO', owner: 'LMQU', paints: ['#547373', '#607e7c', '#4c6868'], ink: '#eef2ef' },
    { name: 'ALMAJO', owner: 'AJQU', paints: ['#a15c46', '#965744', '#ab6852'], ink: '#f4eee7' },
    { name: 'BRISA SUR', owner: 'BQXU', paints: ['#cdcbc1', '#d5d3cb', '#c3c0b7'], ink: '#37454c' },
];

export const REEFER_PAINTS = ['#dedfd9', '#d6d8d3', '#e4e4de'];

/** Tipos ISO con sus medidas exteriores, en metros. */
export const TYPES = {
    '22G1': { label: '20 pies', length: 6.058, height: 2.591, maxGross: 30.48 },
    '42G1': { label: '40 pies', length: 12.192, height: 2.591, maxGross: 30.48 },
    '45G1': { label: '40 pies alto', length: 12.192, height: 2.896, maxGross: 30.48 },
    '45R1': { label: '40 pies refrigerado', length: 12.192, height: 2.896, maxGross: 34 },
};
