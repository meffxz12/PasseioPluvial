// Configuração inicial da renderização 3D
class Cena {
    constructor(canvas) {
        this.canvas = canvas;

        this.gl = canvas.getContext("webgl", {
            antialias: true
        });

        if (!this.gl) {
            throw new Error("WebGL não disponível");
        }

        this.gl.enable(this.gl.DEPTH_TEST);
        this.programa = prepararCidade(this.gl);
    }

    desenhar() {
        const gl = this.gl;

        gl.viewport(0, 0, this.canvas.width, this.canvas.height);

        gl.clearColor(0.69, 0.76, 0.80, 1.0);

        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const aspecto = this.canvas.width / this.canvas.height;

        gl.uniform1f(
            gl.getUniformLocation(this.programa, "aspecto"),
            aspecto
        );

        gl.drawArrays(gl.TRIANGLES, 0, cidade.length / 10);
    }
}

// Posicionamento dos vertices no espaco 3D
const VS = `
    attribute vec3 pos;
    attribute vec3 cor;

    uniform float aspecto;

    varying vec3 corObjeto;

    void main() {
        vec3 p = pos - vec3(21.0, 15.0, 2.0);

        vec3 direita = normalize(vec3(-1.0, 1.0, 0.0));
        vec3 frente = normalize(vec3(-1.0, -1.0, -1.5));
        vec3 cima = cross(direita, frente);

        float escala = 2.0 / max(38.0, 54.0 / aspecto);

        float x = dot(p, direita) * escala / aspecto;
        float y = dot(p, cima) * escala;
        float z = dot(p, frente) / 80.0;

        gl_Position = vec4(x, y, z, 1.0);

        corObjeto = cor;
    }
`;

// Aplicacao das cores dos objetos
const FS = `
    precision mediump float;

    varying vec3 corObjeto;

    void main() {
        gl_FragColor = vec4(corObjeto, 1.0);
    }
`;

// Compilacao dos shaders
function criarShader(gl, tipo, codigo) {
    const shader = gl.createShader(tipo);

    gl.shaderSource(shader, codigo);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
    }

    return shader;
}


// Preparacao da geometria do bairro
function prepararCidade(gl) {
    const programa = gl.createProgram();

    const vertex = criarShader(gl, gl.VERTEX_SHADER, VS);
    const fragment = criarShader(gl, gl.FRAGMENT_SHADER, FS);

    gl.attachShader(programa, vertex);
    gl.attachShader(programa, fragment);

    gl.linkProgram(programa);

    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(programa));
    }

    gl.useProgram(programa);

    const buffer = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, cidade, gl.STATIC_DRAW);

    // Posicao dos vertices
    const pos = gl.getAttribLocation(programa, "pos");

    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 40, 0);

    // Cores dos objetos
    const cor = gl.getAttribLocation(programa, "cor");

    gl.enableVertexAttribArray(cor);
    gl.vertexAttribPointer(cor, 3, gl.FLOAT, false, 40, 24);

    return programa;
}
