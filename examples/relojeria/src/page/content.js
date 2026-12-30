/** Rótulos de cada capa: punto en milímetros sobre la pieza. `main` son los que caben en un teléfono. */
export const CALLOUTS = [
    [],
    [
        { layer: 'regulator', at: [-0.9, -11.1, 4.75], text: 'Espiral', main: true },
        { layer: 'regulator', at: [1.6, -14.2, 3.85], text: 'Volante', main: true },
        { layer: 'regulator', at: [-4.2, -10.2, 6.45], text: 'Puente pasante', side: 'left' },
    ],
    [
        { layer: 'bridges', at: [-7.1, 4.4, 5], text: 'Rochete', side: 'left', reach: 200 },
        { layer: 'bridges', at: [4.3, 4.3, 4.6], text: 'Rubí en chatón', main: true },
        { layer: 'bridges', at: [0, -1.9, 4.4], text: 'Bisel', main: true },
    ],
    [
        { layer: 'train', at: [-8.2, 7.4, 2.5], text: 'Barrilete', reach: 110, side: 'left' },
        { layer: 'train', at: [-0.8, -5, 2.2], text: 'Centro', side: 'left' },
        { layer: 'train', at: [7.6, 6.6, 2.8], text: 'Tercera', main: true },
        { layer: 'train', at: [10.3, -1.9, 1.5], text: 'Segundera', main: true },
    ],
    [
        { layer: 'escapement', at: [7.7, -2.55, 2.35], text: 'Rueda de escape', main: true },
        { layer: 'escapement', at: [3.25, -8.05, 2.35], text: 'Horquilla', main: true, side: 'left' },
        { layer: 'escapement', at: [6.53, -8.48, 3.1], text: 'Puente de áncora', side: 'left' },
    ],
    [
        { layer: 'plate', at: [-10.5, -5, 0], text: 'Perlado', main: true, side: 'left' },
        { layer: 'plate', at: [6.85, -0.1, 0], text: 'Rubí de la segundera', main: true },
        { layer: 'plate', at: [-4.1, 9.6, -0.7], text: 'Asiento del barrilete', side: 'left' },
    ],
    [
        { layer: 'regulator', at: [6.5, -9.3, 3.85], text: 'Volante y espiral', main: true },
        { layer: 'bridges', at: [15.2, -1, 4], text: 'Puentes', main: true },
        { layer: 'train', at: [10.9, -0.8, 1.5], text: 'Rodaje', main: true },
        { layer: 'escapement', at: [9.2, -4, 2.3], text: 'Escape', main: true },
        { layer: 'plate', at: [16.4, -1, 0.4], text: 'Platina', main: true },
    ],
];

/** Los catorce meses de un encargo. `from` y `to` en meses. */
export const STAGES = [
    { from: 0, to: 1, name: 'Charla', ours: 'Dos horas de charla y otra de medidas. Salimos con una hoja de notas, sin dibujos todavía.', yours: 'Trae un reloj que te guste y otro que no.', payment: 'Nada' },
    { from: 1, to: 3, name: 'Dibujo', ours: 'Esfera, caja y grabados a escala 5:1, en papel. Se corrige hasta que nadie quiera tocar nada.', yours: 'Apruebas el plano y firmas el encargo.', payment: '30 %' },
    { from: 3, to: 8, name: 'Piezas', ours: 'Cortamos platina y puentes, tallamos los dientes y pavonamos los tornillos a 290 °C.', yours: 'Puedes venir un día a ver tu platina en el torno.', payment: 'Nada' },
    { from: 8, to: 12, name: 'Acabado', ours: 'Perlado, côtes y biseles. Solo los biseles de los puentes son unas noventa horas.', yours: 'Decides qué se graba bajo el rochete.', payment: '40 %' },
    { from: 12, to: 14, name: 'Montaje', ours: 'Se monta, se regla en seis posiciones, se desmonta para limpiarlo y se monta otra vez.', yours: 'Vienes a recogerlo. Te enseñamos a darle cuerda.', payment: '30 %' },
];
export const MONTHS = 14;
