/** El ejemplo empieza siempre a las 10:42 y desde ahí corre en tiempo real. */
const START_MINUTES = 10 * 60 + 42;
const opened = Date.now();

export const elapsedMinutes = () => Math.floor((Date.now() - opened) / 60000);
export function clockLabel(minutesAgo = 0) {
    const total = (START_MINUTES + elapsedMinutes() - minutesAgo + 1440) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
