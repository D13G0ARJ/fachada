/** Sin gráfica de verdad es mejor el plano que un 3D a tirones: el navegador lo dice aquí y no se descarga nada. */
const CONTEXT = { alpha: false, antialias: false, depth: true, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true };

/** Pide el paquete 3D cuando la pantalla ya está pintada y se puede usar. Devuelve null si no se puede. */
export function loadScene(options) {
    return new Promise((resolve) => {
        requestAnimationFrame(() =>
            setTimeout(() => {
                const context = options.canvas.getContext('webgl2', CONTEXT);
                if (!context) {
                    resolve(null);
                    return;
                }
                const script = document.createElement('script');
                script.src = 'dist/scene.js';
                script.onload = async () => resolve(await window.mountYardScene({ ...options, context }));
                script.onerror = () => resolve(null);
                document.head.append(script);
            }),
        );
    });
}
