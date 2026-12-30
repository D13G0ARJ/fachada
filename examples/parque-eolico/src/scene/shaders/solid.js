import { BLADE_LENGTH, HUB_HEIGHT, HUB_REACH } from '../meshes.js';
import { FINISH, HEAD, NOISE } from './common.js';

/** Máquinas, subestación y barcos. Las palas se orientan, giran y se ponen en bandera aquí, no en la CPU. */
export const solidVertex = `${HEAD}
layout(location = 0) in vec3 a_position;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec2 a_kind; // pieza, material
layout(location = 3) in vec4 i_place; // x, z, orientación, giro del rotor
layout(location = 4) in vec4 i_state; // paso de pala, atenuada, señalada, escala
uniform mat4 u_matrix;
uniform vec3 u_eye;
uniform float u_mirror, u_time;
out vec3 v_normal;
out vec3 v_world;
flat out vec2 v_flags;
flat out float v_material;
mat2 spin(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
void main() {
    vec3 p = a_position, n = a_normal;
    if (a_kind.x > 1.5) {
        if (a_kind.x < 4.5) {
            mat2 pitch = spin(i_state.x);
            p.xz = pitch * p.xz;
            n.xz = pitch * n.xz;
        }
        mat2 turn = spin(i_place.w + (a_kind.x < 4.5 ? (a_kind.x - 2.) * 2.0943951 : 0.));
        p.xy = turn * p.xy;
        n.xy = turn * n.xy;
        p += vec3(0., ${HUB_HEIGHT.toFixed(1)}, ${HUB_REACH.toFixed(1)});
    }
    if (a_kind.x > .5) {
        mat2 yaw = spin(i_place.z);
        p.xz = yaw * p.xz;
        n.xz = yaw * n.xz;
    }
    vec3 world = vec3(i_place.x, 0., i_place.y) + p * i_state.w * .001;
    if (u_mirror < 0.) {
        world.y = -world.y;
        n.y = -n.y;
        world.x += sin(world.y * 95. + u_time * 1.6 + i_place.x * 9.) * .012 * smoothstep(0., -.12, world.y);
    }
    v_normal = n;
    v_world = world;
    v_flags = i_state.yz;
    v_material = a_kind.y;
    gl_Position = u_matrix * vec4(world, 1.);
}`;

export const solidFragment = `${HEAD}
in vec3 v_normal;
in vec3 v_world;
flat in vec2 v_flags;
flat in float v_material;
out vec4 outColor;
uniform vec3 u_eye, u_lightDir, u_light, u_deep;
uniform float u_mirror, u_night, u_time;
${NOISE}${FINISH}
const vec3 PAINT[7] = vec3[7](vec3(.72, .74, .74), vec3(.80, .50, .05), vec3(.07, .08, .09), vec3(.58, .07, .05), vec3(1., .72, .36), vec3(.30, .33, .35), vec3(.72, .22, .05));
void main() {
    vec3 normal = normalize(v_normal);
    vec3 view = u_eye - v_world;
    float distance_ = length(view);
    view /= distance_;
    if (dot(normal, view) < 0.) normal = -normal;
    int material = int(v_material + .5);
    vec3 base = PAINT[material];
    float sun = max(dot(normal, u_lightDir), 0.);
    float wrap = max(dot(normal, u_lightDir) * .5 + .5, 0.);
    float rim = pow(1. - max(dot(normal, view), 0.), 2.6) * (.35 + .65 * max(dot(-view, u_lightDir), 0.));
    vec3 half_ = normalize(view + u_lightDir);
    float shine = pow(max(dot(normal, half_), 0.), 38.) * .6;
    vec3 ambient = u_sky * (1.5 + 3.4 * u_night + (.7 + 1.2 * u_night) * normal.y) + u_deep * .9;
    // Luz de trabajo de la plataforma: de noche, la base amarilla se distingue
    float work = u_night * exp(-abs(v_world.y) * 14.) * .22;
    vec3 color = base * (u_light * (sun * .75 + wrap * .12) + ambient + vec3(1., .78, .5) * work) + u_light * (rim * .55 + shine);
    if (material == 4) color = mix(vec3(.05, .06, .07), vec3(1.7, 1.12, .55), u_night);
    color = haze(color, distance_, .012);
    color = mix(color, u_deep * 1.8 + u_sky * .12, v_flags.x * .78);
    color *= 1. + v_flags.y * .35;
    float alpha = 1.;
    if (u_mirror < 0.) alpha = .30 * smoothstep(-.36, 0., v_world.y) * (.6 + .4 * noise(vec2(v_world.x * 30., v_world.y * 90. + u_time)));
    outColor = vec4(finish(color) * alpha, alpha);
}`;
export const ROTOR_RADIUS = BLADE_LENGTH;
