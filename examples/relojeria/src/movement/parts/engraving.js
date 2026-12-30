import { CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';

const INK = '#17203f';

/**
 * Grabado rellenado de laca: el texto se dibuja en un lienzo y se apoya sobre el metal.
 * Cada línea es { text, radius, middle, size, track, inward }, en milímetros y grados.
 */
export function engrave(layer, { x = 0, y = 0, z, reach, lines, resolution, ink = INK }) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = resolution;
    const ctx = canvas.getContext('2d');
    const scale = resolution / (reach * 2);
    // alphaMap lee el canal verde: fondo negro opaco, letra blanca
    ctx.fillRect(0, 0, resolution, resolution);
    ctx.translate(resolution / 2, resolution / 2);
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    lines.forEach((line) => writeOnArc(ctx, line, scale));

    const texture = new CanvasTexture(canvas);
    texture.anisotropy = 8;
    const material = new MeshStandardMaterial({ color: ink, roughness: 0.45, metalness: 0.2, alphaMap: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const plane = new Mesh(new PlaneGeometry(reach * 2, reach * 2), material);
    plane.position.set(x, y, z);
    plane.userData.keep = true;
    plane.userData.noShadow = true;
    layer.add(plane);
}

function writeOnArc(ctx, { text, radius, middle, size, track = 0.12, inward = false }, scale) {
    ctx.font = `600 ${size * scale}px Ysabeau, sans-serif`;
    const widths = [...text].map((letter) => ctx.measureText(letter).width / scale + size * track);
    const total = widths.reduce((sum, w) => sum + w, 0);
    const direction = inward ? 1 : -1;
    let angle = (middle * Math.PI) / 180 - (direction * total) / radius / 2;
    [...text].forEach((letter, i) => {
        angle += (direction * widths[i]) / radius / 2;
        ctx.save();
        // El lienzo tiene la Y hacia abajo
        ctx.rotate(-angle);
        ctx.translate(radius * scale, 0);
        ctx.rotate(inward ? -Math.PI / 2 : Math.PI / 2);
        ctx.fillText(letter, 0, 0);
        ctx.restore();
        angle += (direction * widths[i]) / radius / 2;
    });
}
