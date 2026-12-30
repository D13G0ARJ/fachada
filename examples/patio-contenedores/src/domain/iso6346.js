/**
 * Código de contenedor: tres letras de propietario, la U, seis cifras y un dígito de control.
 * El dígito se calcula con la regla real; los propietarios son inventados.
 */
const LETTER_VALUES = Object.fromEntries(
    // La norma salta los múltiplos de 11
    [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter, i) => [letter, 10 + i + Math.floor((i + 9) / 10)]),
);

export function checkDigit(body) {
    const sum = [...body].reduce((total, char, i) => total + (LETTER_VALUES[char] ?? Number(char)) * 2 ** i, 0);
    return (sum % 11) % 10;
}

export const makeCode = (owner, serial) => {
    const body = `${owner}${String(serial).padStart(6, '0')}`;
    return `${body}${checkDigit(body)}`;
};

/** ESQU4839201 → { owner: 'ESQU', serial: '483920', check: '1' } */
export const splitCode = (code) => ({ owner: code.slice(0, 4), serial: code.slice(4, 10), check: code.slice(10) });

export const spacedCode = (code) => {
    const { owner, serial, check } = splitCode(code);
    return `${owner} ${serial} ${check}`;
};
