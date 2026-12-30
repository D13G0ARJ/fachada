import { CanvasTexture, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { BLOCKS, HALF_OFFSET, LANE_Z, QUEUE_LANES, ROWS, ROW_PITCH, SLOTS, SLOT_PITCH, WIDTH, bayNumber, slotX, twoDigits } from '../domain/layout.js';
import { createRandom } from '../domain/random.js';
import { PartBuilder } from './PartBuilder.js';
import { SURFACE_GLSL } from './paintMaterial.js';

/** Borde de la losa, en metros. */
export const SLAB = { x0: -15, x1: 103, z0: -88, z1: 27, depth: 1.5 };
const FONT = '"Sofia Sans Semi Condensed", "Arial Narrow", sans-serif';
const WHITE = 'rgba(240, 240, 232, 0.82)';
const YELLOW = 'rgba(222, 164, 44, 0.9)';
const GATE_X = 6;

export function createGround(propMaterial, detail, anisotropy) {
    const group = new Group();
    const width = SLAB.x1 - SLAB.x0;
    const depth = SLAB.z1 - SLAB.z0;
    const texture = new CanvasTexture(paintYard(width, depth, detail));
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = anisotropy;
    const top = new Mesh(new PlaneGeometry(width, depth), new MeshStandardMaterial({ map: texture, roughness: 0.93 }));
    top.rotation.x = -Math.PI / 2;
    top.position.set((SLAB.x0 + SLAB.x1) / 2, 0, (SLAB.z0 + SLAB.z1) / 2);
    top.receiveShadow = true;

    const edge = new PartBuilder();
    const [cx, cz] = [top.position.x, top.position.z];
    edge.paint('#8f908b').box(cx, -0.17, cz, width, 0.32, depth);
    edge.paint('#b9b5aa').box(cx, -0.62, cz, width, 0.58, depth);
    edge.paint('#cfccc2').box(cx, -1.2, cz, width, 0.6, depth);
    const slab = new Mesh(edge.build(), propMaterial);
    slab.position.y = -0.005;
    slab.castShadow = slab.receiveShadow = true;
    group.add(top, slab, createMarsh());
    return group;
}

/** Alrededor, la marisma en láminas de cartón de maqueta: caños y curvas de nivel con su sombra. */
function createMarsh() {
    const material = new MeshStandardMaterial({ color: '#cfd0c8', roughness: 0.95 });
    material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xz;');
        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                varying vec2 vGround;
                ${SURFACE_GLSL}
                float relief(vec2 p) {
                    p += 26.0 * vec2(valueNoise(p * 0.026), valueNoise(p * 0.026 + 7.3)) + 5.0 * valueNoise(p * 0.09);
                    float creek = abs(valueNoise(p * 0.019 + 3.1) - 0.5) * 2.0;
                    return creek * 8.5 + valueNoise(p * 0.05) * 1.3 - 0.25;
                }
                float layer(vec2 p) { return min(floor(relief(p)), 7.0); }`,
            )
            .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                float level = layer(vGround);
                float shade = 0.0;
                /* sombra de cada lámina sobre la de abajo, hacia donde da el sol */
                for (int i = 1; i <= 6; i++) shade += step(level + 0.5, layer(vGround + vec2(-0.97, 0.24) * float(i) * 0.2)) / 6.0;
                float contact = step(level + 0.5, layer(vGround + vec2(0.12, -0.3))) * 0.18;
                diffuseColor.rgb *= 0.9 + level * 0.018;
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.52, 0.53), step(level, 0.5) * 0.75);
                diffuseColor.rgb *= 1.0 - shade * 0.36 - contact;`,
            );
    };
    const marsh = new Mesh(new PlaneGeometry(1400, 1400), material);
    marsh.rotation.x = -Math.PI / 2;
    marsh.position.set(44, -SLAB.depth, -30);
    marsh.receiveShadow = true;
    return marsh;
}

function paintYard(width, depth, scale) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(depth * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.translate(-SLAB.x0, -SLAB.z0);
    const random = createRandom(91);
    paintConcrete(ctx, random);
    ctx.save();
    for (const block of BLOCKS) paintBlock(ctx, block);
    paintGateRoad(ctx);
    ctx.restore();
    paintTraffic(ctx, random);
    return canvas;
}

function paintConcrete(ctx, random) {
    ctx.fillStyle = '#a3a49e';
    ctx.fillRect(SLAB.x0, SLAB.z0, SLAB.x1 - SLAB.x0, SLAB.z1 - SLAB.z0);
    const panel = 5.9;
    for (let x = SLAB.x0; x < SLAB.x1; x += panel) {
        for (let z = SLAB.z0; z < SLAB.z1; z += panel) {
            const light = random.range(-1, 1);
            ctx.fillStyle = light > 0 ? `rgba(255, 252, 240, ${light * 0.075})` : `rgba(40, 44, 44, ${-light * 0.075})`;
            ctx.fillRect(x, z, panel, panel);
        }
    }
    for (let i = 0; i < 260; i++) {
        const [x, z, r] = [random.range(SLAB.x0, SLAB.x1), random.range(SLAB.z0, SLAB.z1), random.range(1, 7)];
        const stain = ctx.createRadialGradient(x, z, 0, x, z, r);
        const tone = random.next() < 0.6 ? '52, 52, 48' : '226, 222, 208';
        stain.addColorStop(0, `rgba(${tone}, ${random.range(0.03, 0.1)})`);
        stain.addColorStop(1, `rgba(${tone}, 0)`);
        ctx.fillStyle = stain;
        ctx.fillRect(x - r, z - r, r * 2, r * 2);
    }
    ctx.lineWidth = 0.05;
    ctx.strokeStyle = 'rgba(48, 50, 48, 0.42)';
    ctx.beginPath();
    for (let x = SLAB.x0; x < SLAB.x1; x += panel) ctx.moveTo(x, SLAB.z0), ctx.lineTo(x, SLAB.z1);
    for (let z = SLAB.z0; z < SLAB.z1; z += panel) ctx.moveTo(SLAB.x0, z), ctx.lineTo(SLAB.x1, z);
    ctx.stroke();
}

function paintBlock(ctx, block) {
    const back = block.z - ROWS * ROW_PITCH;
    const end = SLOTS * SLOT_PITCH;
    ctx.fillStyle = 'rgba(70, 74, 74, 0.16)';
    ctx.fillRect(-0.6, back - 0.4, end + 1.2, ROWS * ROW_PITCH + 0.8);

    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 0.09;
    for (let slot = 0; slot < SLOTS; slot++) {
        for (let row = 1; row <= ROWS; row++) {
            const z = block.z - (row - 0.5) * ROW_PITCH;
            ctx.strokeRect(slotX(slot) - 6.22, z - WIDTH / 2 - 0.12, 12.44, WIDTH + 0.24);
        }
    }

    // Rodadura de la grúa y carril de camiones
    for (const z of [block.z + 7, back - 1.6]) {
        ctx.fillStyle = 'rgba(214, 211, 199, 0.5)';
        ctx.fillRect(-7, z - 0.65, end + 14, 1.3);
        ctx.strokeStyle = YELLOW;
        ctx.lineWidth = 0.14;
        for (const side of [-0.75, 0.75]) line(ctx, -7, z + side, end + 7, z + side);
    }
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 0.13;
    ctx.setLineDash([2.2, 1.5]);
    for (const z of [LANE_Z - 1.9, LANE_Z + 1.9]) line(ctx, -4, block.z + z, end + 4, block.z + z);
    ctx.setLineDash([]);
    for (let slot = 0; slot < SLOTS; slot++) arrow(ctx, slotX(slot) + 4.6, block.z + LANE_Z, 1);

    ctx.fillStyle = WHITE;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 1.7px ${FONT}`;
    for (let slot = 0; slot < SLOTS; slot++) {
        ctx.fillText(twoDigits(bayNumber(slot, null)), slotX(slot), block.z + 0.95);
        ctx.font = `600 1.05px ${FONT}`;
        for (const half of [0, 1]) ctx.fillText(twoDigits(bayNumber(slot, half)), slotX(slot) + (half ? 1 : -1) * HALF_OFFSET, block.z + 0.95);
        ctx.font = `700 1.7px ${FONT}`;
    }
    ctx.font = `700 1.25px ${FONT}`;
    for (let row = 1; row <= ROWS; row++) ctx.fillText(String(row), -1.6, block.z - (row - 0.5) * ROW_PITCH);
    ctx.fillStyle = YELLOW;
    ctx.font = `800 9px ${FONT}`;
    ctx.fillText(block.id, -8.6, block.z - (ROWS * ROW_PITCH) / 2 + 0.6);
}

function paintGateRoad(ctx) {
    const [near, far] = [QUEUE_LANES[1] + 2.4, QUEUE_LANES[0] - 2.4];
    ctx.fillStyle = 'rgba(62, 66, 68, 0.3)';
    ctx.fillRect(SLAB.x0, far, SLAB.x1 - SLAB.x0, near - far);
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 0.15;
    line(ctx, SLAB.x0, near, SLAB.x1, near);
    line(ctx, SLAB.x0, far, SLAB.x1, far);
    ctx.setLineDash([3, 3]);
    line(ctx, GATE_X + 8, (near + far) / 2, SLAB.x1, (near + far) / 2);
    ctx.setLineDash([]);
    for (const z of QUEUE_LANES) {
        ctx.fillStyle = WHITE;
        ctx.fillRect(GATE_X + 7.4, z - 2, 0.5, 4);
        for (const x of [-9, 100]) arrow(ctx, x, z);
        ctx.save();
        ctx.translate(GATE_X + 9.6, z);
        ctx.rotate(Math.PI / 2);
        ctx.font = `800 1.5px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.scale(1, 1.5);
        ctx.fillText('PARE', 0, 0.1);
        ctx.restore();
    }
    // Paso de peatones de la garita
    ctx.fillStyle = WHITE;
    for (let z = far + 0.4; z < near - 0.3; z += 1.1) ctx.fillRect(GATE_X - 7.4, z, 2.6, 0.55);
}

function paintTraffic(ctx, random) {
    const lanes = [...QUEUE_LANES, ...BLOCKS.map((b) => b.z + LANE_Z)];
    for (const z of lanes) {
        for (let i = 0; i < 16; i++) {
            ctx.strokeStyle = `rgba(28, 28, 27, ${random.range(0.02, 0.055)})`;
            ctx.lineWidth = random.range(0.25, 0.55);
            const from = random.range(SLAB.x0, 40);
            const to = random.range(from + 14, SLAB.x1);
            for (const wheel of [-0.95, 0.95]) line(ctx, from, z + wheel + random.range(-0.3, 0.3), to, z + wheel + random.range(-0.3, 0.3));
        }
    }
    for (let i = 0; i < 1500; i++) {
        ctx.fillStyle = random.next() < 0.7 ? `rgba(120, 121, 115, ${random.range(0.1, 0.4)})` : `rgba(30, 30, 28, ${random.range(0.05, 0.25)})`;
        const size = random.range(0.04, 0.3);
        ctx.fillRect(random.range(SLAB.x0, SLAB.x1), random.range(SLAB.z0, SLAB.z1), size * random.range(1, 4), size);
    }
}

function line(ctx, x0, z0, x1, z1) {
    ctx.beginPath();
    ctx.moveTo(x0, z0);
    ctx.lineTo(x1, z1);
    ctx.stroke();
}

function arrow(ctx, x, z, direction = -1) {
    const at = (dx, dz) => [x - direction * dx, z + dz];
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.moveTo(...at(-1.7, 0));
    for (const [dx, dz] of [[-0.4, -0.55], [-0.4, -0.15], [1.6, -0.15], [1.6, 0.15], [-0.4, 0.15], [-0.4, 0.55]]) ctx.lineTo(...at(dx, dz));
    ctx.fill();
}
