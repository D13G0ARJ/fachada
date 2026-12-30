import { FIELD, FINISH, HEAD, NOISE } from './common.js';

/** Aro sobre el agua: es un medidor. El círculo entero son los 8 MW y el arco, lo que da ahora. */
export const ringVertex = `${HEAD}
layout(location = 0) in vec4 i_place; // x, z, potencia (0 a 1), estado
layout(location = 1) in vec4 i_state; // posible (0 a 1), atenuada, señalada, radio en km
uniform mat4 u_matrix;
out vec2 v_at;
flat out vec4 v_place;
flat out vec4 v_state;
void main() {
    vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
    v_at = corner * 1.35;
    v_place = i_place;
    v_state = i_state;
    vec2 p = i_place.xy + v_at * i_state.w;
    gl_Position = u_matrix * vec4(p.x, .002, p.y, 1.);
}`;

export const ringFragment = `${HEAD}
in vec2 v_at;
flat in vec4 v_place;
flat in vec4 v_state;
out vec4 outColor;
uniform vec3 u_ink, u_alert, u_warn;
uniform float u_level;
const float TURN = 6.2831853;
float band(float r, float at, float half_, float soft) { return smoothstep(half_ + soft, half_ - soft * .3, abs(r - at)); }
void main() {
    float r = length(v_at);
    float soft = fwidth(r) * .8;
    float angle = fract(atan(v_at.x, -v_at.y) / TURN);
    float power = v_place.z, state = v_place.w, possible = v_state.x;
    vec3 ink = state > .5 ? (state < 1.5 ? u_alert : u_warn) : u_ink;
    float track = band(r, 1., .012, soft) * (state > .5 ? .55 : .2);
    if (state > 1.5 && state < 2.5) track *= step(.5, fract(angle * 18.));
    float arc = band(r, 1., .024, soft) * step(angle, power) * step(.004, power) * .74;
    float lost = band(r, 1., .024, soft) * step(power, angle) * step(angle, possible) * .34;
    float picked = band(r, 1.2, .016, soft) * v_state.z;
    // Sombra de contacto y espuma en la base
    float shade = smoothstep(.42, .0, r) * .5;
    float froth = smoothstep(.1, .05, r) * .25;
    float alpha = max(max(track, arc), max(lost, picked)) * (1. - v_state.y * .8);
    vec3 color = mix(ink, u_ink, picked) * alpha * u_level + vec3(.5) * froth * .5 * u_level;
    outColor = vec4(color, clamp(alpha + shade * (1. - alpha), 0., 1.));
}`;

/** Hilos de viento a ras de agua: van con él, se alargan con la velocidad y se apagan en las estelas. */
export const THREAD_JOINTS = 14;
export const threadVertex = `${HEAD}
layout(location = 0) in vec4 i_seed;
uniform mat4 u_matrix;
uniform vec2 u_res;
uniform float u_speed, u_width;
out float v_alpha;
out float v_edge;
${NOISE}${FIELD}
const float SPAN = 15.;
vec3 pointAt(float along, float across) {
    vec2 side = vec2(-u_wind.y, u_wind.x);
    across += (noise(vec2(along * .7 - u_time * .02, across * 2. + i_seed.z * 7.)) - .5) * .3;
    vec2 p = u_wind * along + side * across;
    return vec3(p.x, .03 + .05 * i_seed.z, p.y);
}
void main() {
    float joint = float(gl_VertexID >> 1), end = float(gl_VertexID & 1) * 2. - 1.;
    float s = joint / ${(THREAD_JOINTS - 1).toFixed(1)};
    float life = fract(i_seed.x + u_time * u_speed * .0021 * (.8 + .4 * i_seed.w));
    float head = (life - .5) * SPAN, across = (i_seed.y - .5) * SPAN;
    float reach = u_speed * .11 * (.6 + .8 * i_seed.w);
    vec3 a = pointAt(head - s * reach, across), b = pointAt(head - s * reach - .05, across);
    vec4 ca = u_matrix * vec4(a, 1.), cb = u_matrix * vec4(b, 1.);
    vec2 dir = normalize((ca.xy / ca.w - cb.xy / cb.w) * u_res + 1e-5);
    ca.xy += vec2(-dir.y, dir.x) * end * u_width / u_res * ca.w;
    float lost = fieldAt(a.xz).r;
    v_alpha = pow(1. - s, 1.6) * smoothstep(0., .08, s + .02) * smoothstep(0., .06, life) * smoothstep(1., .94, life) * clamp(1. - lost * 3.4, 0., 1.) * (.25 + .75 * i_seed.w);
    v_edge = end;
    gl_Position = ca;
}`;

export const threadFragment = `${HEAD}
in float v_alpha;
in float v_edge;
out vec4 outColor;
uniform vec3 u_ink;
uniform float u_level;
void main() {
    float alpha = v_alpha * (1. - v_edge * v_edge) * .2 * u_level;
    outColor = vec4(u_ink * alpha, alpha);
}`;

/** Balizas y luces, con su reflejo estirado en el agua. */
export const glowVertex = `${HEAD}
layout(location = 0) in vec4 i_place; // x, y, z, tamaño en px
layout(location = 1) in vec4 i_color; // color, reflejo (1) o luz (0)
uniform mat4 u_matrix;
uniform vec2 u_res;
out vec2 v_at;
flat out vec4 v_color;
void main() {
    v_at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
    v_color = i_color;
    vec4 center = u_matrix * vec4(i_place.xyz, 1.);
    vec2 size = i_color.w > .5 ? vec2(.55, 3.4) : vec2(1.);
    center.xy += v_at * size * i_place.w / u_res * center.w;
    gl_Position = center;
}`;

export const glowFragment = `${HEAD}
in vec2 v_at;
flat in vec4 v_color;
out vec4 outColor;
void main() {
    float r = length(v_at);
    float halo = pow(max(1. - r, 0.), 3.) * .55, core = v_color.w > .5 ? 0. : smoothstep(.2, .08, r);
    float level = v_color.w > .5 ? halo * .5 : halo + core;
    outColor = vec4(v_color.rgb * level + vec3(core * .25) * length(v_color.rgb), 0.);
}`;
