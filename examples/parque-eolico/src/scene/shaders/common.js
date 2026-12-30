export const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

export const NOISE = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
`;

/** Los mismos ajustes de color para todo lo que se pinta, para que mar y máquinas compartan atmósfera. */
export const FINISH = `
uniform vec3 u_sky;
vec3 haze(vec3 color, float distance_, float density) { return mix(u_sky * .62, color, exp(-distance_ * density)); }
vec3 finish(vec3 c) {
    c = c * (1. + c * .16) / (1. + c * .92);
    return pow(max(c, 0.), vec3(1. / 2.2));
}
`;

/** La estela serpentea: el punto donde se consulta el campo se desplaza de lado, más cuanto más lejos. */
export const FIELD = `
uniform sampler2D u_field;
uniform vec2 u_wind;
uniform float u_time;
const float FIELD_KM = 20.;
vec2 fieldAt(vec2 p) {
    vec2 side = vec2(-u_wind.y, u_wind.x);
    vec2 q = vec2(dot(p, u_wind), dot(p, side));
    float sway = noise(vec2(q.x * 1.5 - u_time * .055, q.y * .8)) - .5 + (noise(vec2(q.x * 4.6 - u_time * .13, q.y * 2.6 + 9.)) - .5) * .4;
    return texture(u_field, (p + side * sway * .17) / FIELD_KM + .5).rg;
}
`;
