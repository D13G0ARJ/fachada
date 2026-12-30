import { AdditiveBlending, FloatType, HalfFloatType, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, WebGLRenderTarget } from 'three';

/** Muestras que se promedian con la escena quieta: penumbra, cielo ocluido, bordes y enfoque de verdad. */
const SAMPLES = 128;
const FADE_FROM = 20;
const SUN_SPREAD = 0.022;
const APERTURE = 0.13;
const LENS_FOCUS_LIFT = 2;

/** Suma del cielo sobre una superficie horizontal; el color de cada muestra ya cuenta el ángulo. */
const SKY_SAMPLE_INTENSITY = 2 * Math.PI * 0.62;
const SKY_LIVE_INTENSITY = 1.25;

const fullscreenVertex = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/**
 * Dos formas de pintar la misma escena.
 * En movimiento, una pasada con sombra de sol y de cenit. Quieta, un promedio de muestras que afina la luz
 * y después se detiene: con el patio parado no se gasta gráfica ni batería.
 */
export class Pipeline {
    #samples = 0;
    #mix = 0;
    #quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    #quadScene = new Scene();
    #quad;
    #right = new Vector3();
    #up = new Vector3();

    constructor(renderer, scene, rig, lights) {
        Object.assign(this, { renderer, scene, rig, lights });
        const canFloat = renderer.extensions.has('EXT_color_buffer_float') && renderer.extensions.has('EXT_float_blend');
        this.live = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
        this.sample = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
        this.sum = new WebGLRenderTarget(1, 1, { type: canFloat ? FloatType : HalfFloatType, depthBuffer: false });
        this.addMaterial = new ShaderMaterial({
            uniforms: { uMap: { value: this.sample.texture } },
            vertexShader: fullscreenVertex,
            fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; void main() { gl_FragColor = min(texture2D(uMap, vUv), vec4(8.0)); }',
            blending: AdditiveBlending,
            depthTest: false,
            depthWrite: false,
        });
        this.showMaterial = createShowMaterial(this.live.texture, this.sum.texture);
        this.#quad = new Mesh(new PlaneGeometry(2, 2), this.showMaterial);
        this.#quad.frustumCulled = false;
        this.#quadScene.add(this.#quad);
    }

    get settled() {
        return this.#samples >= SAMPLES && this.#mix >= 1;
    }

    resize(width, height, ratio, liveScale) {
        const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
        this.sample.setSize(w, h);
        this.sum.setSize(w, h);
        this.live.setSize(Math.round(w * liveScale), Math.round(h * liveScale));
    }

    /** Compila contra el mismo destino con el que se pinta; si no, habría que compilar dos veces. */
    async compile() {
        this.renderer.setRenderTarget(this.live);
        const scene = this.renderer.compileAsync(this.scene, this.rig.camera);
        this.renderer.setRenderTarget(null);
        await scene;
    }

    renderLive() {
        this.#samples = 0;
        this.#mix = 0;
        this.lights.aimSun(0, 0);
        this.lights.aimSky(-0.16, 1, 0.3, SKY_LIVE_INTENSITY);
        this.rig.applyLens(0, 0, 0, 0, LENS_FOCUS_LIFT);
        this.renderer.setRenderTarget(this.live);
        this.renderer.render(this.scene, this.rig.camera);
        this.#show();
    }

    /** Añade unas cuantas muestras y las funde sobre la imagen en vivo. */
    refine(count, seconds) {
        for (let i = 0; i < count && this.#samples < SAMPLES; i++) this.#addSample();
        if (this.#samples >= FADE_FROM) this.#mix = Math.min(1, this.#mix + seconds * 3.2);
        this.#show();
    }

    #addSample() {
        const i = this.#samples;
        const [a, b, c, d] = [0.7548776662, 0.5698402909, 0.6180339887, 0.4142135624].map((k) => (0.5 + k * (i + 1)) % 1);
        // Cielo: hemisferio repartido por igual, sin acercarse al horizonte
        const height = 0.06 + 0.94 * a;
        const spread = Math.sqrt(1 - height * height);
        const angle = b * Math.PI * 2;
        this.lights.aimSky(Math.cos(angle) * spread, height, Math.sin(angle) * spread, SKY_SAMPLE_INTENSITY);
        const sunRadius = Math.sqrt(c) * SUN_SPREAD;
        this.lights.aimSun(Math.cos(d * 6.2832) * sunRadius, Math.sin(d * 6.2832) * sunRadius);
        const lens = Math.sqrt(d) * APERTURE;
        this.rig.applyLens(a - 0.5, b - 0.5, Math.cos(c * 6.2832) * lens, Math.sin(c * 6.2832) * lens, LENS_FOCUS_LIFT);

        this.renderer.setRenderTarget(this.sample);
        this.renderer.render(this.scene, this.rig.camera);
        this.renderer.setRenderTarget(this.sum);
        if (i === 0) this.renderer.clear();
        this.#draw(this.addMaterial);
        this.#samples++;
        this.rig.applyLens(0, 0, 0, 0, LENS_FOCUS_LIFT);
    }

    #show() {
        const { uniforms } = this.showMaterial;
        uniforms.uMix.value = this.#mix * this.#mix * (3 - 2 * this.#mix);
        uniforms.uScale.value = 1 / Math.max(1, this.#samples);
        this.renderer.setRenderTarget(null);
        this.#draw(this.showMaterial);
    }

    #draw(material) {
        const { autoClear } = this.renderer;
        this.renderer.autoClear = false;
        this.#quad.material = material;
        this.renderer.render(this.#quadScene, this.#quadCamera);
        this.renderer.autoClear = autoClear;
    }

    dispose() {
        for (const item of [this.live, this.sample, this.sum, this.addMaterial, this.showMaterial, this.#quad.geometry]) item.dispose();
    }
}

function createShowMaterial(live, sum) {
    return new ShaderMaterial({
        uniforms: { uLive: { value: live }, uSum: { value: sum }, uMix: { value: 0 }, uScale: { value: 1 } },
        vertexShader: fullscreenVertex,
        fragmentShader: /* glsl */ `
            uniform sampler2D uLive, uSum; uniform float uMix, uScale; varying vec2 vUv;
            /* Curva suave: aguanta los blancos sin lavar los colores de las chapas */
            vec3 develop(vec3 c) {
                c *= 0.98;
                float peak = max(c.r, max(c.g, c.b));
                const float start = 0.62;
                if (peak > start) {
                    float span = 1.0 - start;
                    float pressed = 1.0 - span * span / (peak + span - start);
                    c *= pressed / peak;
                    c = mix(c, vec3(pressed), 1.0 - 1.0 / (0.18 * (peak - pressed) + 1.0));
                }
                return c;
            }
            float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; }
            void main() {
                vec3 color = texture2D(uLive, vUv).rgb;
                if (uMix > 0.0) color = mix(color, texture2D(uSum, vUv).rgb * uScale, uMix);
                color = develop(color);
                color = mix(color, color * color * (3.0 - 2.0 * color), 0.14);
                gl_FragColor = vec4(color, 1.0);
                #include <colorspace_fragment>
                gl_FragColor.rgb += grain(gl_FragCoord.xy) / 255.0;
            }`,
        blending: NoBlending,
        depthTest: false,
        depthWrite: false,
    });
}
