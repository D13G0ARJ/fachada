import { CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial } from 'three';
import { LINES, TYPES } from '../domain/catalog.js';
import { spacedCode } from '../domain/iso6346.js';
import { SURFACE_GLSL } from './paintMaterial.js';

const SIZE = 2048;
const CODE = { columns: 10, width: 204, height: 28 };
const BRAND = { columns: 2, width: 1024, height: 150, top: 1280 };
const TYPE_TOP = 1920;
const FONT = '"Sofia Sans Semi Condensed", "Arial Narrow", sans-serif';

/** Un solo lienzo con todos los códigos, las líneas y los tipos. Blanco sobre negro: es una máscara. */
export function createDecalAtlas(codes) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    ctx.textBaseline = 'middle';

    ctx.font = `700 27px ${FONT}`;
    codes.forEach((code, i) => drawCode(ctx, spacedCode(code), cellX(i), Math.floor(i / CODE.columns) * CODE.height));
    LINES.forEach((line, i) => drawBrand(ctx, line.name, i));
    ctx.textAlign = 'left';
    ctx.font = `700 25px ${FONT}`;
    Object.keys(TYPES).forEach((iso, i) => ctx.fillText(iso, cellX(i) + 4, TYPE_TOP + CODE.height / 2 + 1));

    const texture = new CanvasTexture(canvas);
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.anisotropy = 8;
    return texture;
}

const cellX = (i) => (i % CODE.columns) * CODE.width;

/** El dígito de control va recuadrado, como en la chapa de verdad. */
function drawCode(ctx, text, x, y) {
    const main = text.slice(0, -1);
    const check = text.at(-1);
    const middle = y + CODE.height / 2 + 1;
    ctx.textAlign = 'left';
    ctx.fillText(main, x + 4, middle, 172);
    ctx.textAlign = 'center';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 179, y + 2.5, 20, 23);
    ctx.fillText(check, x + 189, middle, 16);
}

function drawBrand(ctx, name, i) {
    const x = (i % BRAND.columns) * BRAND.width;
    const y = BRAND.top + Math.floor(i / BRAND.columns) * BRAND.height;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `800 150px ${FONT}`;
    ctx.letterSpacing = '22px';
    ctx.fillText(name, x + BRAND.width / 2 + 11, y + BRAND.height / 2 + 6, BRAND.width - 40);
    ctx.restore();
}

/** Esquina superior izquierda de cada código y de cada línea, en coordenadas del atlas. */
export const codeCell = (i) => [cellX(i) / SIZE, (Math.floor(i / CODE.columns) * CODE.height) / SIZE];
export const brandCell = (name) => {
    const i = LINES.findIndex((line) => line.name === name);
    return [(i % BRAND.columns) * 0.5, (BRAND.top + Math.floor(i / BRAND.columns) * BRAND.height) / SIZE];
};

export function createDecalMaterial(atlas, iso, reefer) {
    const typeIndex = Object.keys(TYPES).indexOf(iso);
    const material = new MeshStandardMaterial({ roughness: 0.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const uniforms = {
        uAtlas: { value: atlas },
        uTypeCell: { value: [cellX(typeIndex) / SIZE, TYPE_TOP / SIZE] },
        uCodeSize: { value: [CODE.width / SIZE, CODE.height / SIZE] },
        uBrandSize: { value: [BRAND.width / SIZE, BRAND.height / SIZE] },
        uPlaster: { value: new Color('#9a9c98') },
    };
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                `#include <common>
                attribute vec3 aTan; attribute float aDecal; attribute float aAlong; attribute vec3 aState; attribute vec4 aCells;
                uniform vec2 uTypeCell; uniform vec2 uCodeSize; uniform vec2 uBrandSize;
                varying vec2 vAtlas; varying vec3 vTangentView; varying float vAlong; varying vec3 vState; varying vec3 vLocal; varying float vBrand;`,
            )
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                bool brand = aDecal > 0.5 && aDecal < 1.5;
                vec2 cell = brand ? aCells.zw : aDecal > 1.5 ? uTypeCell : aCells.xy;
                vec2 size = brand ? uBrandSize : uCodeSize;
                vAtlas = vec2(cell.x + uv.x * size.x, 1.0 - cell.y - (1.0 - uv.y) * size.y);
                vTangentView = normalize(normalMatrix * mat3(instanceMatrix) * aTan);
                vAlong = aAlong; vState = aState; vLocal = position; vBrand = brand ? 1.0 : 0.0;`,
            );
        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                uniform sampler2D uAtlas; uniform vec3 uPlaster;
                varying vec2 vAtlas; varying vec3 vTangentView; varying float vAlong; varying vec3 vState; varying vec3 vLocal; varying float vBrand;
                ${SURFACE_GLSL}`,
            )
            .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                float mask = smoothstep(0.25, 0.75, texture2D(uAtlas, vAtlas).r);
                float peel = valueNoise(vLocal.xy * 6.0 + vLocal.z * 5.0 + vState.y * 60.0) * 0.6 + valueNoise(vLocal.xy * 17.0 + vState.y * 30.0) * 0.4;
                mask *= 1.0 - smoothstep(0.6, 0.8, peel) * 0.65 * vBrand;
                diffuseColor.a = mask * mix(0.9 - 0.16 * vBrand, 0.16, vState.x);
                diffuseColor.rgb = mix(diffuseColor.rgb, uPlaster, vState.x);
                if (diffuseColor.a < 0.01) discard;`,
            )
            .replace(
                '#include <normal_fragment_maps>',
                `#include <normal_fragment_maps>
                normal = normalize(normal - normalize(vTangentView) * corrugation(vAlong, ${reefer ? '0.14, 0.04' : '0.278, 0.72'}).x * step(0.001, vAlong));`,
            );
    };
    return material;
}
