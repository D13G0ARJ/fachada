import { MeshStandardMaterial } from 'three';

/**
 * Pintura al sol: chapa ondulada, polvo que escurre, óxido en los bajos y techo comido por la luz.
 * Se calcula en el sombreador, sin texturas: nítido a cualquier distancia y sin peso de descarga.
 */
export const SURFACE_GLSL = /* glsl */ `
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float valueNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
/* x: pendiente de la chapa; y: cuánto hunde. Se apaga antes de hacer aguas a lo lejos */
vec2 corrugation(float along, float period, float steep) {
    float f = fract(along / period);
    float visible = 1.0 - smoothstep(0.22, 0.6, fwidth(along) / period);
    float e = 0.05;
    float down = smoothstep(0.28 - e, 0.28, f) - smoothstep(0.46, 0.46 + e, f);
    float up = smoothstep(0.78 - e, 0.78, f) - smoothstep(0.95, 0.95 + e, f);
    float deep = smoothstep(0.28, 0.48, f) - smoothstep(0.76, 0.96, f);
    return vec2((down - up) * steep, deep) * visible + vec2(0.0, 0.4) * (1.0 - visible);
}
`;

const PLASTER = 'vec3(0.71, 0.72, 0.70)';

export function createContainerMaterial() {
    const material = new MeshStandardMaterial({ roughness: 0.62, metalness: 0 });
    material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                `#include <common>
                attribute vec3 aTan; attribute float aKind; attribute vec3 aState; attribute vec3 color;
                varying vec3 vTangentView; varying vec3 vLocal; varying vec3 vState; varying vec2 vMeters; varying vec3 vPart; varying vec3 vLocalNormal;
                flat varying float vKind;`,
            )
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                vTangentView = normalize(normalMatrix * mat3(instanceMatrix) * aTan);
                vLocal = position; vState = aState; vMeters = uv; vKind = aKind; vPart = color; vLocalNormal = normal;`,
            );
        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                varying vec3 vTangentView; varying vec3 vLocal; varying vec3 vState; varying vec2 vMeters; varying vec3 vPart; varying vec3 vLocalNormal;
                flat varying float vKind;
                ${SURFACE_GLSL}
                vec2 wave; float grime;`,
            )
            .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                {
                    int kind = int(vKind + 0.5);
                    wave = vec2(0.0);
                    if (kind == 1) wave = corrugation(vMeters.x, 0.278, 0.72);
                    if (kind == 4) wave = corrugation(vMeters.x, 0.14, 0.2) * vec2(1.0, 0.35);
                    float seed = vState.y * 91.0;
                    bool painted = kind != 3 && kind != 5 && kind != 6;
                    vec3 paint = painted ? diffuseColor.rgb * vPart : vPart;

                    float broad = valueNoise(vLocal.xz * 0.55 + vLocal.y * 0.7 + seed);
                    float fine = valueNoise(vLocal.xy * 5.0 + vLocal.zz * 4.0 + seed);
                    float roof = step(0.7, vLocalNormal.y);
                    float streak = valueNoise(vec2((vLocal.x + vLocal.z) * 5.5 + seed, vLocal.y * 0.45));
                    grime = 0.0;
                    if (painted) {
                        float luma = dot(paint, vec3(0.3, 0.59, 0.11));
                        /* el techo pierde color antes que los costados */
                        paint = mix(paint, mix(vec3(luma), vec3(0.62, 0.58, 0.52), 0.35), roof * (0.16 + 0.3 * vState.y * broad) + 0.1);
                        paint *= 0.94 + 0.13 * broad;
                        grime = smoothstep(0.5, 0.95, streak) * (1.0 - roof) * smoothstep(0.0, 2.3, vLocal.y) * 0.24;
                        grime += (1.0 - smoothstep(0.0, 0.75, vLocal.y)) * (0.14 + 0.12 * fine) * (1.0 - roof);
                        grime += roof * smoothstep(0.52, 0.9, broad * 0.6 + fine * 0.45) * 0.22;
                        paint = mix(paint, paint * vec3(0.52, 0.47, 0.42), grime);
                        float low = (1.0 - smoothstep(0.05, 0.5, vLocal.y)) + roof * 0.75 + (kind == 0 ? 0.35 : 0.0);
                        float flake = valueNoise(vLocal.xz * 11.0 + vLocal.y * 9.0 + seed);
                        float rust = smoothstep(0.78, 1.0, fine * 0.42 + broad * 0.38 + flake * 0.24 + vState.y * 0.08) * clamp(low, 0.0, 1.0);
                        paint = mix(paint, vec3(0.16, 0.085, 0.05), rust * 0.62);
                    }
                    if (kind == 2) {
                        float seam = 1.0 - smoothstep(0.012, 0.03, abs(vLocal.z));
                        float recess = corrugation(vMeters.y + 0.12, 0.52, 0.5).y;
                        paint *= mix(1.0, 0.86, recess);
                        paint = mix(paint, vec3(0.03), seam);
                    }
                    if (painted) paint = mix(paint, paint * vec3(0.74, 0.27, 0.19), vState.z);
                    paint *= 1.0 - wave.y * 0.13;
                    diffuseColor.rgb = mix(paint, ${PLASTER} * (1.0 - wave.y * 0.06), vState.x);
                }`,
            )
            .replace(
                '#include <normal_fragment_maps>',
                `#include <normal_fragment_maps>
                {
                    float dent = (valueNoise(vLocal.xy * 1.3 + vState.y * 40.0) - 0.5) * 0.05 * step(0.5, vKind);
                    normal = normalize(normal - normalize(vTangentView) * (wave.x + dent));
                }`,
            )
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + grime * 0.9 + vState.x * 0.2, 0.0, 1.0);')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vKind > 5.5) totalEmissiveRadiance += vec3(0.18, 0.5, 0.34) * (1.0 - vState.x);');
    };
    return material;
}

/** Grúas, camiones, bastidores: color por vértice y el mismo polvo, más discreto. */
export function createPropMaterial() {
    const material = new MeshStandardMaterial({ roughness: 0.55, metalness: 0, vertexColors: true });
    material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nattribute float aKind; varying vec3 vLocal; flat varying float vKind;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position; vKind = aKind;');
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vLocal; flat varying float vKind;\n${SURFACE_GLSL}`)
            .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                float dust = valueNoise(vLocal.xy * 1.7 + vLocal.z * 1.1);
                float speck = valueNoise(vLocal.xy * 9.0 + vLocal.z * 7.0);
                diffuseColor.rgb *= 0.93 + dust * 0.12;
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.13, 0.08), smoothstep(0.84, 0.97, speck * 0.7 + dust * 0.35) * 0.4);`,
            )
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vKind > 6.5) roughnessFactor = 0.12;');
    };
    return material;
}
