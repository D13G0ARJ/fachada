/** Rutas en la almohadilla, para que funcionen también abriendo el archivo con doble clic. */
const ROUTES = [
    { pattern: /^#\/containers\/([A-Z0-9]+)$/, name: 'container', param: 'code' },
    { pattern: /^#\/reefers$/, name: 'reefers' },
    { pattern: /^#\/orders$/, name: 'orders' },
    { pattern: /^#\/gate$/, name: 'gate' },
];

export function currentRoute() {
    for (const { pattern, name, param } of ROUTES) {
        const match = location.hash.match(pattern);
        if (match) return { name, ...(param && { [param]: match[1] }) };
    }
    return null;
}

export const paths = {
    gate: '#/gate',
    reefers: '#/reefers',
    orders: '#/orders',
    container: (code) => `#/containers/${code}`,
};
