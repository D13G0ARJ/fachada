import { MeshPhysicalMaterial, Vector2 } from 'three';

/*
 * Acabados de relojería calculados en el sombreador, sin texturas: cada píxel sabe en qué sentido corre
 * la raya que tiene debajo, y de ahí sale el brillo en abanico del graneado o el parpadeo del perlado.
 */
const PATTERNS = {
    /** Graneado circular: rayas concéntricas. */
    circular: `
        vec2 d = vPart.xy - uOrigin;
        float r = length(d) + 1e-5;
        groove = vec2(-d.y, d.x) / r;
        across = r;`,
    /** Soleado: rayas que salen del centro. */
    sunray: `
        vec2 d = vPart.xy - uOrigin;
        groove = normalize(d + 1e-5);
        across = atan(d.y, d.x) * 9.;`,
    /** Côtes de Ginebra circulares, con centro en el volante. */
    geneva: `
        vec2 d = vPart.xy - uOrigin;
        float r = length(d);
        float band = r / uScale;
        float t = fract(band);
        groove = normalize(vec2(-d.y, d.x));
        across = r;
        float edge = fwidth(band);
        float ramp = (t - .5) - smoothstep(1. - edge * 1.5 - .02, 1., t);
        tilt = d / r * ramp * .62;
        shade = 1. - .34 * smoothstep(.07 + edge, 0., min(t, 1. - t));`,
    /** Perlado: discos solapados, cada uno pisa al anterior de su fila y a la fila de antes. */
    perlage: `
        vec2 cell = vPart.xy / uScale;
        vec2 base = floor(cell);
        vec2 best = vec2(0.);
        float rank = -1e5;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 2; i++) {
            vec2 id = base + vec2(i, j);
            vec2 at = id + vec2(.5 * mod(id.y, 2.), 0.) + .06 * (hash2(id) - .5);
            float order = id.y * 100. + id.x;
            vec2 q = cell - at;
            if (dot(q, q) < .56 && order > rank) { rank = order; best = q; }
        }
        float r = length(best) + 1e-4;
        groove = vec2(-best.y, best.x) / r;
        across = r * uScale * 2.;
        float edge = fwidth(cell.x) * 1.5;
        tilt = best * .06;
        shade = mix(1., .45, smoothstep(.66 - edge, .745, r)) * mix(.8, 1., smoothstep(.0, .12, r));`,
};

const VERTEX_HEAD = `
varying vec3 vPart;
varying vec3 vAxisX;
varying vec3 vAxisY;
varying vec3 vAxisZ;
`;

const VERTEX_BODY = `
#include <begin_vertex>
vPart = position;
vAxisX = normalMatrix * vec3(1., 0., 0.);
vAxisY = normalMatrix * vec3(0., 1., 0.);
vAxisZ = normalMatrix * vec3(0., 0., 1.);
`;

const FRAGMENT_HEAD = `
varying vec3 vPart;
varying vec3 vAxisX;
varying vec3 vAxisY;
varying vec3 vAxisZ;
uniform vec2 uOrigin;
uniform float uScale;
uniform float uGrain;
uniform float uOcclusion;
float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec2 hash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float line(float x) { float i = floor(x); return mix(hash1(i), hash1(i + 1.), smoothstep(0., 1., fract(x))); }
`;

const brushed = (pattern) => `
#include <normal_fragment_maps>
vec2 groove = vec2(1., 0.);
vec2 tilt = vec2(0.);
float across = 0.;
float shade = 1.;
{ ${pattern} }
float fine = across * 26.;
float visible = 1. - smoothstep(.25, .9, fwidth(fine));
float scratch = (line(fine) - .5) * visible + (line(across * 7.) - .5) * .6;
vec2 side = vec2(-groove.y, groove.x);
tilt += side * scratch * uGrain;
normal = normalize(normal + vAxisX * tilt.x + vAxisY * tilt.y);
diffuseColor.rgb *= shade * (1. + scratch * uGrain * 1.6);
`;

const ALIGN_GROOVES = `
#include <lights_physical_fragment>
vec3 along = normalize(vAxisX * groove.x + vAxisY * groove.y);
material.anisotropyB = normalize(along - normal * dot(along, normal));
material.anisotropyT = cross(material.anisotropyB, normal);
`;

/*
 * Un movimiento es un sándwich: lo de arriba tapa el cielo a lo de abajo. Se mira la sombra de la luz cenital
 * (la segunda) con dos radios, y con ella se apaga también el reflejo del entorno. Sin esto las piezas flotan.
 */
const OCCLUSION = `
#include <lights_fragment_maps>
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1
{
    vec3 at = vDirectionalShadowCoord[1].xyz / vDirectionalShadowCoord[1].w;
    float spin = interleavedGradientNoise(gl_FragCoord.xy) * PI2;
    float open = 0.;
    for (int i = 0; i < OCCLUSION_TAPS; i++) {
        vec2 offset = vogelDiskSample(i, OCCLUSION_TAPS, spin) * (i % 2 == 0 ? .034 : .011);
        open += texture(directionalShadowMap[1], vec3(at.xy + offset, at.z - .0006 - length(offset) * .012));
    }
    open /= float(OCCLUSION_TAPS);
    // Un canto vertical se tapa a sí mismo visto desde arriba: ahí la prueba no vale y se suaviza
    float facing = smoothstep(.1, .75, abs(dot(normal, vAxisZ)));
    float light = mix(1., mix(mix(.55, .10, facing), 1., open), uOcclusion);
    radiance *= light;
    irradiance *= light;
    #ifdef USE_CLEARCOAT
        clearcoatRadiance *= light;
    #endif
}
#endif
`;

export const shared = { occlusion: { value: 1 } };

function finish({ pattern, origin = { x: 0, y: 0 }, scale = 1, grain = 0.05, taps = 12, ...surface }) {
    const material = new MeshPhysicalMaterial({ metalness: 1, ...surface });
    if (pattern) material.anisotropy = surface.anisotropy ?? 0.75;
    material.onBeforeCompile = (shader) => {
        shader.uniforms.uOrigin = { value: new Vector2(origin.x, origin.y) };
        shader.uniforms.uScale = { value: scale };
        shader.uniforms.uGrain = { value: grain };
        shader.uniforms.uOcclusion = shared.occlusion;
        shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>${VERTEX_HEAD}`).replace('#include <begin_vertex>', VERTEX_BODY);
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#define OCCLUSION_TAPS ${taps}\n#include <common>${FRAGMENT_HEAD}`)
            .replace('#include <lights_fragment_maps>', OCCLUSION);
        if (pattern) {
            shader.fragmentShader = shader.fragmentShader
                .replace('#include <normal_fragment_maps>', brushed(PATTERNS[pattern]))
                .replace('#include <lights_physical_fragment>', ALIGN_GROOVES);
        }
    };
    material.customProgramCacheKey = () => `${pattern ?? 'plain'}-${taps}`;
    return material;
}

const ALPACA = '#cbb893';
const GILT = '#e8b06a';
const RUTHENIUM = '#67676c';
const WELL = '#6a6a70';
const STEEL = '#c9ccd2';

export function createFinishes({ wells, taps }) {
    const make = (options) => finish({ taps, ...options });
    return {
        bridge: make({ pattern: 'geneva', origin: wells.balance, scale: 1.55, color: ALPACA, roughness: 0.27, anisotropy: 0.6, grain: 0.05 }),
        bridgeEdge: make({ color: '#f1e2c4', roughness: 0.07 }),
        plate: make({ pattern: 'perlage', scale: 0.98, color: RUTHENIUM, roughness: 0.36, anisotropy: 0.5, grain: 0.05 }),
        barrelWell: make({ pattern: 'circular', origin: wells.barrel, color: WELL, roughness: 0.34, anisotropy: 0.72, grain: 0.06 }),
        balanceWell: make({ pattern: 'circular', origin: wells.balance, color: WELL, roughness: 0.34, anisotropy: 0.72, grain: 0.06 }),
        plateEdge: make({ color: '#8d8c90', roughness: 0.12 }),
        gilt: make({ pattern: 'circular', color: GILT, roughness: 0.27, anisotropy: 0.78, grain: 0.05 }),
        giltEdge: make({ color: '#f3bd74', roughness: 0.13 }),
        gold: make({ color: '#f2b661', roughness: 0.09 }),
        goldSatin: make({ color: '#f2b661', roughness: 0.34 }),
        ratchet: make({ pattern: 'sunray', color: STEEL, roughness: 0.25, anisotropy: 0.75, grain: 0.05 }),
        steelBrushed: make({ pattern: 'circular', color: STEEL, roughness: 0.25, anisotropy: 0.7, grain: 0.04 }),
        steel: make({ color: '#dfe1e6', roughness: 0.06 }),
        steelDark: make({ color: '#8b8e96', roughness: 0.16 }),
        blued: make({ color: '#24429a', roughness: 0.1 }),
        hairspring: make({ color: '#4a69c8', roughness: 0.2 }),
        ruby: make({ color: '#94062e', metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.77, emissive: '#5a0016', emissiveIntensity: 0.4 }),
    };
}
