/** Ayudas mínimas de WebGL2: programa con sus uniforms y mallas repetidas. */

export function createProgram(gl, vertex, fragment) {
    const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return shader;
    };
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const program = gl.createProgram();
    const shaders = [compile(gl.VERTEX_SHADER, vertex), compile(gl.FRAGMENT_SHADER, fragment)];
    shaders.forEach((shader) => gl.attachShader(program, shader));
    gl.linkProgram(program);
    const places = new Map();
    const place = (name) => {
        if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
        return places.get(name);
    };
    return {
        program,
        /** Preguntar por el resultado antes de tiempo congela la página: con la extensión, primero se mira si ya está. */
        done: () => !parallel || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR),
        check() {
            if (gl.getProgramParameter(program, gl.LINK_STATUS)) return;
            throw new Error(shaders.map((shader) => gl.getShaderInfoLog(shader)).join('\n') || gl.getProgramInfoLog(program));
        },
        use(values) {
            gl.useProgram(program);
            for (const [name, value] of Object.entries(values)) {
                if (typeof value === 'number') gl.uniform1f(place(name), value);
                else if (value.length === 2) gl.uniform2fv(place(name), value);
                else if (value.length === 3) gl.uniform3fv(place(name), value);
                else if (value.length === 16) gl.uniformMatrix4fv(place(name), false, value);
                else gl.uniform4fv(place(name), value);
            }
        },
    };
}

/** Lista de copias: `layout` da cuántos números lleva cada atributo. Devuelve su matriz y cómo subirla. */
export function createInstances(gl, count, layout, { mesh = null, firstLocation = 0 } = {}) {
    const stride = layout.reduce((sum, size) => sum + size, 0);
    const data = new Float32Array(count * stride);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    if (mesh) {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
        [[3, 0], [3, 12], [2, 24]].forEach(([size, offset], location) => {
            gl.enableVertexAttribArray(location);
            gl.vertexAttribPointer(location, size, gl.FLOAT, false, 32, offset);
        });
    }
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    let offset = 0;
    layout.forEach((size, i) => {
        const location = (mesh ? 3 : firstLocation) + i;
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset);
        gl.vertexAttribDivisor(location, 1);
        offset += size * 4;
    });
    gl.bindVertexArray(null);
    return {
        data,
        stride,
        upload() {
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
        },
        draw(mode, vertices, copies = count) {
            gl.bindVertexArray(vao);
            gl.drawArraysInstanced(mode, 0, vertices, copies);
        },
    };
}
