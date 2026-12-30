const oneDecimal = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const tons = (value) => `${oneDecimal.format(value)}\u00a0t`;
export const celsius = (value) => `${oneDecimal.format(value).replace('-', '\u2212')}\u00a0°C`;
export const degrees = (value) => `${oneDecimal.format(value)}°`;
export const plural = (count, one, many) => `${count}\u00a0${count === 1 ? one : many}`;
export const leaving = (days) => (days === 0 ? 'sale hoy' : days === 1 ? 'sale mañana' : `sale en ${days} días`);
export const place = ({ row, tier }) => `fila ${row}, altura ${tier}`;
export const minutes = (value) => (value < 60 ? `${value}\u00a0min` : `${Math.floor(value / 60)}\u00a0h ${value % 60}\u00a0min`);
