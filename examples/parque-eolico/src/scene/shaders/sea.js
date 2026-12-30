import { FIELD, FINISH, HEAD, NOISE } from './common.js';

/**
 * El mar. El viento lo riza y el rizo decide cuánta luz devuelve: la dispersión de pendientes es la de Cox y Munk (1954),
 * medida en fotos del reflejo del sol. Por eso las estelas se ven como en las imágenes de satélite: agua más lisa.
 */
export const seaFragment = `${HEAD}
in vec2 v_uv;
out vec4 outColor;
uniform vec3 u_eye, u_forward, u_right, u_up, u_lightDir, u_light, u_deep;
uniform vec2 u_shift, u_res;
uniform float u_aspect, u_tan, u_speed, u_waves;
${NOISE}${FINISH}${FIELD}
// Oleaje como suma de ondas, de 700 m a 10 m, abiertas en abanico alrededor del viento. Lo que no cabe en un
// píxel no se dibuja: pasa a rough, la dispersión que ensancha el reflejo. Así no parpadea de lejos.
const int WAVES = 30;
vec2 waveSlope(vec2 q, float force, float footprint, out float rough) {
    vec2 slope = vec2(0.);
    rough = 0.;
    float size = .7;
    for (int i = 0; i < WAVES; i++) {
        float n = float(i);
        float fan = fract(n * .618034 + .13) * 2. - 1.;
        float angle = fan * abs(fan) * 1.1 + sin(n * 4.1) * .2;
        float steep = i < 6 ? .017 * u_waves : mix(.034, .052, n / 30.) * force * (i > 17 ? force : 1.);
        float seen = exp(-pow(footprint / size * 2.6, 2.));
        vec2 k = vec2(cos(angle), sin(angle)) * 6.2831853 / size;
        float pace = sqrt(size) * .16; // las largas corren más que las cortas
        float patch_ = noise(q / size * .31 + n * 7.3);
        float group = .25 + 1.3 * patch_;
        slope += k * size / 6.2831853 * steep * group * seen * cos(dot(k, q) - u_time * pace / size * 6.2831853 * .4 + n * 2.4 + patch_ * 7.);
        rough += steep * steep * .5 * (1. - seen * seen);
        size *= .865;
    }
    return slope;
}
vec3 skyColor(vec3 dir) {
    float low = 1. - clamp(dir.y, 0., 1.);
    float toward = max(dot(normalize(dir.xz + 1e-4), normalize(u_lightDir.xz)), 0.);
    return u_sky * (.45 + .75 * low * low * low) + u_light * .035 * pow(toward, 3.) * low * low;
}
void main() {
    vec2 ndc = v_uv * 2. - 1. - u_shift;
    vec3 ray = normalize(u_forward + u_right * ndc.x * u_tan * u_aspect + u_up * ndc.y * u_tan);
    float distance_ = u_eye.y / max(-ray.y, .012);
    vec2 p = u_eye.xz + ray.xz * distance_;
    float footprint = distance_ * u_tan * 2. / u_res.y / sqrt(max(-ray.y, .02));

    vec2 side = vec2(-u_wind.y, u_wind.x);
    vec2 q = vec2(dot(p, u_wind), dot(p, side));
    vec2 field = fieldAt(p);
    float gusts = noise(vec2(q.x * .42 - u_time * .05, q.y * .7)) * .6 + noise(vec2(q.x * 1.3 - u_time * .09, q.y * 2.1)) * .4;
    float speed = u_speed * (1. - field.r) * (.9 + .2 * gusts);
    float force = clamp(speed / 14., 0., 1.2);

    float rough;
    vec2 local = waveSlope(q, force, footprint, rough);
    vec2 slope = u_wind * local.x + side * local.y;
    vec3 normal = normalize(vec3(-slope.x, 1., -slope.y));

    vec3 view = -ray;
    float facing = max(dot(normal, view), .02);
    float fresnel = .02 + .98 * pow(1. - facing, 5.);
    vec3 bounce = reflect(ray, normal);
    bounce.y = abs(bounce.y);
    vec3 color = u_deep * (.5 + .5 * force) + skyColor(bounce) * fresnel * (.7 + .5 * force);

    // Reflejo del astro: qué parte de las caritas del agua apunta justo a él
    vec3 middle = normalize(view + u_lightDir);
    vec2 needed = -middle.xz / middle.y - slope;
    float spread = .0022 + .0011 * speed + rough * .6;
    float along = dot(needed, u_wind), aside = dot(needed, side);
    float group = .72 + .5 * noise(q * vec2(2.2, 3.) - vec2(u_time * .06, 0.));
    float facets = exp(-(along * along / (1.15 * spread) + aside * aside / (.85 * spread)) * .5) / spread;
    color += u_light * facets * group * .0053 * (.25 + .75 * force);

    // Hileras de espuma: con viento se ordenan en su misma dirección
    float rows = noise(vec2(q.x * .9 - u_time * .05, q.y * 9.)) * noise(vec2(q.x * 1.7 - u_time * .12, q.y * 27. + noise(q * 1.3) * 3.));
    float foam = smoothstep(.34, .72, rows) * smoothstep(.42, .95, force);
    color += (u_sky * .55 + u_light * .05) * foam * .3;

    // El borde de la estela revuelve el agua
    color += (u_sky * .5 + u_light * .03) * field.g * .11 * (.5 + noise(vec2(q.x * 9. - u_time * .3, q.y * 22.)));
    color *= 1. - .74 * smoothstep(.02, .4, field.r);

    color = haze(color, distance_, .012);
    vec2 corner = (v_uv - .5) * vec2(1.05, .9);
    color *= 1. - dot(corner, corner) * .62;
    outColor = vec4(finish(color) + (hash(gl_FragCoord.xy + fract(u_time)) - .5) / 160., 1.);
}`;
