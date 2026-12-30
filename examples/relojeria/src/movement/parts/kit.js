import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ringOf } from '../geometry/outline.js';
import { solid } from '../geometry/solid.js';

const ROUND_SEGMENTS = 56;

/** Pone una pieza en su sitio. `edge` es el material del bisel; sin él, toda la pieza lleva el mismo. */
export function place(parent, geometry, face, edge = face, { x = 0, y = 0, z = 0, turn = 0 } = {}) {
    const mesh = new Mesh(geometry, geometry.groups.length ? [face, edge] : face);
    mesh.position.set(x, y, z);
    mesh.rotation.z = turn;
    parent.add(mesh);
    return mesh;
}

/** Pieza de torno: perfil de [radio, altura], desde el canto exterior hacia el eje. */
export function turned(points, segments = ROUND_SEGMENTS) {
    return new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), segments).rotateX(Math.PI / 2);
}

export const rod = (radius, length, segments = 20) => new CylinderGeometry(radius, radius, length, segments).rotateX(Math.PI / 2).translate(0, 0, length / 2);

const between = (from, to, count, at) => Array.from({ length: count + 1 }, (_, i) => at(from + ((to - from) * i) / count));

/** Rubí con su aceitera cóncava, engastado en un chatón de oro. La altura cero es la cara del puente. */
export function addJewel(parent, finishes, { x, y, z, radius = 0.72, chaton = 0.34, pivot = 0.13 }) {
    const bowl = between(0, Math.PI / 2, 8, (a) => [radius * (0.2 + 0.52 * Math.cos(a)), -0.07 - 0.2 * Math.sin(a)]);
    const stone = turned([[radius, -0.6], [radius, -0.12], [radius - 0.015, -0.085], [radius - 0.05, -0.07], ...bowl, [pivot, -0.29], [pivot, -0.6]]);
    place(parent, stone, finishes.ruby, undefined, { x, y, z });
    const outer = radius + chaton;
    const setting = turned([[outer, -0.5], [outer, -0.01], [outer - 0.02, 0.02], [outer - 0.07, 0.035], [radius + 0.14, 0.02], [radius + 0.08, -0.01], [radius + 0.01, -0.09], [radius, -0.12]]);
    place(parent, setting, finishes.gold, undefined, { x, y, z });
    const tip = turned([[pivot * 0.92, -0.6], [pivot * 0.92, -0.2], [pivot * 0.7, -0.15], [0.001, -0.13]], 16);
    place(parent, tip, finishes.steel, undefined, { x, y, z });
}

let headGeometry;

function screwHead() {
    if (headGeometry) return headGeometry;
    const radius = 1;
    const slot = 0.15;
    const start = Math.asin(slot / radius);
    const half = (from) => between(from + start, from + Math.PI - start, 26, (a) => [radius * Math.cos(a), radius * Math.sin(a)]);
    const top = solid([{ outer: half(0) }, { outer: half(Math.PI) }], { depth: 0.34, bevel: 0.1, z: 0.2 });
    const base = solid([{ outer: ringOf(radius, 52) }], { depth: 0.22, bevel: 0.01 });
    headGeometry = mergeGeometries([ungrouped(top), ungrouped(base)]);
    return headGeometry;
}

function ungrouped(geometry) {
    geometry.clearGroups();
    return geometry;
}

/** Tornillo pavonado en su alojamiento. Cada ranura queda como la dejó el destornillador. */
export function addScrew(parent, finishes, { x, y, z, radius = 0.85, turn = x * 2.1 + y }) {
    const head = place(parent, screwHead(), finishes.blued, undefined, { x, y, z: z - 0.3, turn });
    head.scale.set(radius, radius, 0.9);
    place(parent, rod(radius + 0.25, 0.3, 40), finishes.steelDark, undefined, { x, y, z: z - 0.62 });
}

/**
 * Funde en una malla por material todo lo que no se mueve respecto a su grupo.
 * Pasa de unas doscientas llamadas de dibujo a una veintena.
 */
export function bake(group) {
    const buckets = new Map();
    group.updateMatrixWorld(true);
    const toGroup = group.matrixWorld.clone().invert();
    const collect = (node) => {
        node.children.forEach((child) => {
            if (child.userData.moves) return;
            if (child.isMesh && !child.userData.keep) {
                const materials = [child.material].flat();
                const ranges = child.geometry.groups.length ? child.geometry.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
                ranges.forEach(({ start, count, materialIndex }) => {
                    const material = materials[materialIndex] ?? materials[0];
                    if (!buckets.has(material)) buckets.set(material, []);
                    buckets.get(material).push(slice(child, start, count, toGroup));
                });
            }
            collect(child);
        });
    };
    collect(group);
    const removed = [];
    group.traverse((node) => node !== group && !node.userData.moves && !node.userData.keep && node.isMesh && !insideMoving(node, group) && removed.push(node));
    removed.forEach((node) => node.removeFromParent());
    buckets.forEach((parts, material) => group.add(new Mesh(mergeGeometries(parts), material)));
    return group;
}

function insideMoving(node, root) {
    for (let up = node; up && up !== root; up = up.parent) if (up.userData.moves) return true;
    return false;
}

/** Copia un tramo de una malla con solo los vértices que usa, ya en las coordenadas del grupo. */
function slice(mesh, start, count, toGroup) {
    const { index, attributes } = mesh.geometry;
    const used = new Map();
    const order = [];
    const end = Math.min(index.count, start + count);
    const indices = new Uint32Array(end - start);
    for (let i = start; i < end; i++) {
        const vertex = index.getX(i);
        if (!used.has(vertex)) {
            used.set(vertex, order.length);
            order.push(vertex);
        }
        indices[i - start] = used.get(vertex);
    }
    const piece = new BufferGeometry();
    ['position', 'normal', 'uv'].forEach((name) => {
        const source = attributes[name];
        const data = new Float32Array(order.length * source.itemSize);
        order.forEach((vertex, i) => {
            for (let k = 0; k < source.itemSize; k++) data[i * source.itemSize + k] = source.array[vertex * source.itemSize + k];
        });
        piece.setAttribute(name, new BufferAttribute(data, source.itemSize));
    });
    piece.setIndex(new BufferAttribute(indices, 1));
    return piece.applyMatrix4(toGroup.clone().multiply(mesh.matrixWorld));
}

/** Grupo que gira por su cuenta y por tanto no se funde con lo de alrededor. */
export function rotor(parent, { x, y }) {
    const group = new Group();
    group.position.set(x, y, 0);
    group.userData.moves = true;
    parent.add(group);
    return group;
}
