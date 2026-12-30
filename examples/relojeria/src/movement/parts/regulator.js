import { BufferAttribute, BufferGeometry, Mesh, MeshDepthMaterial, RGBADepthPacking } from 'three';
import { AXES, BALANCE_RADIUS, LEVER_DIRECTION, SCREWS } from '../calibre.js';
import { arm, box, circle, cut, ringOf, trace, union } from '../geometry/outline.js';
import { solid } from '../geometry/solid.js';
import { addJewel, addScrew, bake, place, rod, rotor, turned } from './kit.js';

const RIM_Z = 3.3;
const SPRING_Z = 4.35;
const COCK_Z = 5.5;
const COCK_THICKNESS = 0.95;
const SPRING = { turns: 11.5, inner: 0.72, outer: 3.35, thickness: 0.055, height: 0.42, steps: 1100 };

/** Columna torneada, con garganta: [radio, altura] desde la base. */
const PILLAR = [
    [1.3, 0], [1.3, 0.5], [1.24, 0.58], [1.02, 0.62], [0.9, 0.72], [0.82, 0.95], [0.8, 1.4], [0.8, 4.1],
    [0.82, 4.55], [0.9, 4.78], [1.02, 4.88], [1.24, 4.92], [1.3, 5], [1.3, 5.44], [0.001, 5.45],
];

function buildBalance(layer, finishes) {
    const balance = rotor(layer, AXES.balance);
    const rim = BALANCE_RADIUS;
    const arms = [0, 1, 2, 3].map((i) => {
        const a = LEVER_DIRECTION + Math.PI / 4 + (i * Math.PI) / 2;
        return { x: (rim - 0.3) * Math.cos(a), y: (rim - 0.3) * Math.sin(a), a };
    });
    const spider = trace(union(0.7, circle(0, 0, 0.85), ...arms.map((tip) => arm({ x: 0, y: 0 }, tip, 0.34, 0.2))), box(rim + 0.5), 0.09);
    place(balance, solid(spider, { depth: 0.26, bevel: 0.07 }), finishes.gilt, finishes.gold, { z: RIM_Z + 0.12 });
    place(balance, solid([{ outer: ringOf(rim, 220), holes: [ringOf(rim - 0.62, 200, { hole: true })] }], { depth: 0.55, bevel: 0.1, bottomBevel: 0.06 }), finishes.gilt, finishes.gold, { z: RIM_Z });

    // Masas de reglaje: discos de oro con una ranura; girarlos acerca o aleja su peso del eje
    const weight = trace(cut(0.03, circle(0, 0, 0.62), arm({ x: 0.1, y: 0 }, { x: 1.2, y: 0 }, 0.1)), box(0.9), 0.05);
    arms.forEach(({ a }, i) => {
        const x = (rim - 1.35) * Math.cos(a);
        const y = (rim - 1.35) * Math.sin(a);
        place(balance, solid(weight, { depth: 0.4, bevel: 0.09 }), finishes.gold, undefined, { x, y, z: RIM_Z + 0.38, turn: a + 0.6 + i * 0.35 });
        place(balance, rod(0.13, 0.3, 14), finishes.blued, undefined, { x, y, z: RIM_Z + 0.55 });
    });
    // Tornillos de llanta
    for (let i = 0; i < 12; i++) {
        const a = arms[0].a + ((i + 0.5) / 12) * Math.PI * 2;
        const screw = turned([[0.2, 0], [0.2, 0.2], [0.17, 0.24], [0.001, 0.25]], 18).rotateY(Math.PI / 2).rotateZ(a);
        place(balance, screw, finishes.gold, undefined, { x: rim * Math.cos(a), y: rim * Math.sin(a), z: RIM_Z + 0.28 });
    }
    place(balance, turned([[0.62, 0], [0.62, 0.32], [0.56, 0.38], [0.2, 0.4]]), finishes.steel, undefined, { z: SPRING_Z - 0.35 });
    place(balance, rod(0.2, 4.6), finishes.steel, undefined, { z: 1.2 });
    // Platillo con la clavija de rubí que golpea la horquilla
    place(balance, turned([[0.8, 0], [0.8, 0.2], [0.74, 0.26], [0.2, 0.27]]), finishes.steel, undefined, { z: 2.55 });
    place(balance, rod(0.11, 0.6, 12), finishes.ruby, undefined, { x: -0.6 * Math.cos(LEVER_DIRECTION), y: -0.6 * Math.sin(LEVER_DIRECTION), z: 2.05 });
    return bake(balance);
}

/**
 * Espiral de Arquímedes hecha de cinta. El extremo interior gira con el volante y el exterior está quieto:
 * cada punto gira la parte que le toca, en el sombreador, y la espiral respira sin rehacer la malla.
 */
function buildHairspring(layer, finishes) {
    const { turns, inner, outer, thickness, height, steps } = SPRING;
    const sides = [
        { across: 1, up: 0, corners: [[1, 0], [1, 1]] },
        { across: 0, up: 1, corners: [[1, 1], [-1, 1]] },
        { across: -1, up: 0, corners: [[-1, 1], [-1, 0]] },
    ];
    const position = [];
    const normal = [];
    const uv = [];
    const index = [];
    sides.forEach(({ across, up, corners }) => {
        const first = position.length / 3;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const angle = t * turns * Math.PI * 2;
            const radius = inner + (outer - inner) * t;
            corners.forEach(([edge, level]) => {
                const r = radius + (edge * thickness) / 2;
                position.push(r * Math.cos(angle), r * Math.sin(angle), level * height);
                normal.push(across * Math.cos(angle), across * Math.sin(angle), up);
                uv.push(t, level);
            });
            if (i < steps) index.push(first + i * 2, first + i * 2 + 2, first + i * 2 + 1, first + i * 2 + 1, first + i * 2 + 2, first + i * 2 + 3);
        }
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    geometry.setIndex(index);

    const twist = { value: 0 };
    const material = twisting(finishes.hairspring, twist);
    const spring = new Mesh(geometry, material);
    spring.customDepthMaterial = twisting(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), twist);
    spring.position.set(AXES.balance.x, AXES.balance.y, SPRING_Z);
    spring.userData.moves = true;
    layer.add(spring);
    // Pitón: donde la espiral se ata al puente
    const end = turns * Math.PI * 2;
    place(layer, rod(0.2, COCK_Z - SPRING_Z + 0.1), finishes.steel, undefined, { x: AXES.balance.x + outer * Math.cos(end), y: AXES.balance.y + outer * Math.sin(end), z: SPRING_Z - 0.05 });
    return twist;
}

function twisting(material, twist) {
    const inherited = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
        inherited?.call(material, shader, renderer);
        shader.uniforms.uTwist = twist;
        const spin = 'float turn = uTwist * (1. - uv.x); mat2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));';
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nuniform float uTwist;')
            .replace('void main() {', `void main() {\n${spin}`)
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal.xy = spin * objectNormal.xy;')
            .replace('#include <project_vertex>', 'transformed.xy = spin * transformed.xy;\n#include <project_vertex>');
    };
    material.customProgramCacheKey = () => `twist-${material.type}`;
    return material;
}

/** Puente pasante, de lado a lado y pulido negro: refleja o no refleja, sin término medio. */
function buildBalanceBridge(layer, finishes) {
    const [left, right] = SCREWS.balanceBridge;
    const { x, y } = AXES.balance;
    const boss = { x, y };
    const field = union(
        1.6,
        circle(left.x, left.y, 1.72),
        circle(right.x, right.y, 1.72),
        circle(x, y, 1.75),
        arm(left, { x: x - 2.4, y: y + 0.15 }, 1.05, 0.5),
        arm({ x: x - 2.4, y: y + 0.15 }, boss, 0.5, 0.75),
        arm(boss, { x: x + 2.6, y: y + 0.15 }, 0.75, 0.5),
        arm({ x: x + 2.6, y: y + 0.15 }, right, 0.5, 1.05),
    );
    const holes = [circle(x, y, 1.02), ...SCREWS.balanceBridge.map((s) => circle(s.x, s.y, 0.92))];
    const shape = trace(cut(0, field, ...holes), box(16), 0.11);
    place(layer, solid(shape, { depth: COCK_THICKNESS, bevel: 0.24, z: COCK_Z }), finishes.steelDark, finishes.steel);
    SCREWS.balanceBridge.forEach((screw) => {
        place(layer, turned(PILLAR, 72), finishes.steel, undefined, screw);
        addScrew(layer, finishes, { ...screw, z: COCK_Z + COCK_THICKNESS, radius: 0.78 });
    });
    addJewel(layer, finishes, { x, y, z: COCK_Z + COCK_THICKNESS, radius: 0.72, chaton: 0.3, pivot: 0.1 });
}

export function buildRegulator(layer, finishes) {
    const twist = buildHairspring(layer, finishes);
    buildBalanceBridge(layer, finishes);
    return { balance: buildBalance(layer, finishes), twist };
}
