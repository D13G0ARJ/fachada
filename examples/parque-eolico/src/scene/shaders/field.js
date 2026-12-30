import { WAKE_GROWTH, WAKE_ORIGIN } from '../../model/wakes.js';
import { HEAD } from './common.js';

/**
 * El campo de estelas visto desde arriba: r, parte del viento que se pierde; g, turbulencia añadida.
 * Misma fórmula que model/wakes.js, con el rotor a la escala a la que se dibuja la máquina.
 */
export const FULLSCREEN = `${HEAD}
out vec2 v_uv;
void main() { v_uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v_uv * 2. - 1., 0., 1.); }`;

export const fieldFragment = (count) => `${HEAD}
in vec2 v_uv;
out vec4 outColor;
uniform vec4 u_rotors[${count}]; // x, z, empuje, diámetro dibujado en km
uniform vec2 u_wind;
void main() {
    vec2 p = (v_uv - .5) * 20.;
    float squares = 0., churn = 0.;
    for (int i = 0; i < ${count}; i++) {
        vec4 rotor = u_rotors[i];
        vec2 d = (p - rotor.xy) / rotor.w;
        float behind = dot(d, u_wind);
        if (behind < -.2) continue;
        float aside = dot(d, vec2(-u_wind.y, u_wind.x));
        float width = ${WAKE_GROWTH.toFixed(4)} * max(behind, 0.) * 1.15 + ${WAKE_ORIGIN.toFixed(3)};
        float wide = max(width, .4);
        float root = 1. - rotor.z / (8. * wide * wide);
        float lost = (1. - sqrt(max(root, 0.))) * exp(-aside * aside / (2. * width * width)) * smoothstep(-.2, .5, behind);
        squares += lost * lost;
        float edge = abs(aside) - width * 1.3;
        churn += rotor.z * exp(-edge * edge * 30.) * exp(-behind * .22) * smoothstep(-.1, .3, behind);
    }
    outColor = vec4(sqrt(squares), min(churn, 1.), 0., 1.);
}`;
