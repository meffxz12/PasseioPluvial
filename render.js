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

        gl.drawArrays(gl.TRIANGLES, 0, geometria.length / 10);
    }
}

// Posicionamento dos vertices no espaco 3D
const VS = `
    attribute vec3 pos;
    attribute vec3 cor;
    attribute vec3 normal;

    uniform float aspecto;

    varying vec3 corObjeto;
    varying vec3 normalObjeto;

    void main() {
        vec3 p = pos - vec3(21.0, 15.0, 2.0);

        vec3 direita = normalize(vec3(-1.0, 1.0, 0.0));
        vec3 frente = normalize(vec3(-1.0, -1.0, -1.5));
        vec3 cima = cross(direita, frente);

        float escala = 2.0 / max(46.0, 62.0 / aspecto);

        float x = dot(p, direita) * escala / aspecto;
        float y = dot(p, cima) * escala;
        float z = dot(p, frente) / 80.0;

        gl_Position = vec4(x, y, z, 1.0);

        corObjeto = cor;
        normalObjeto = normal;
    }
`;

const FS = `
    precision mediump float;

    varying vec3 corObjeto;
    varying vec3 normalObjeto;

    void main() {

        // Direcao da luz solar
        vec3 luz = normalize(vec3(0.8, -0.45, 1.0));

        // Normal da superficie
        vec3 n = normalize(normalObjeto);

        // Iluminacao ambiente
        vec3 ambiente = vec3(0.72, 0.75, 0.80);

        // Intensidade da luz difusa
        float intensidade = max(dot(n, luz), 0.0);

        // Cor da luz solar
        vec3 solar = vec3(0.42, 0.38, 0.32);

        // Combinacao das iluminacoes
        vec3 iluminacao = ambiente + solar * intensidade;

        vec3 corFinal = corObjeto * iluminacao;

        gl_FragColor = vec4(corFinal, 1.0);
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
    gl.bufferData(gl.ARRAY_BUFFER, geometria, gl.STATIC_DRAW);

    // Posicao dos vertices
    const pos = gl.getAttribLocation(programa, "pos");

    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 40, 0);

    // Cores dos objetos
    const cor = gl.getAttribLocation(programa, "cor");

    gl.enableVertexAttribArray(cor);
    gl.vertexAttribPointer(cor, 3, gl.FLOAT, false, 40, 24);

    // Vetores normais das superficies
    const normal = gl.getAttribLocation(programa, "normal");

    gl.enableVertexAttribArray(normal);

    gl.vertexAttribPointer(
        normal,
        3,
        gl.FLOAT,
        false,
        40,
        12
    );

    return programa;
}

// Geracao da superficie do bairro
function criarPiso() {
    const vertices = [];

    // Cores dos materiais
    const asfalto = [0.275, 0.29, 0.31];
    const calcada = [0.76, 0.745, 0.70];
    const grama = [0.48, 0.61, 0.35];
    const meioFio = [0.865, 0.85, 0.79];
    const lateral = [0.55, 0.54, 0.51];
    const amarelo = [0.94, 0.73, 0.25];
    const branco = [0.92, 0.91, 0.86];

    // Superficie formada por dois triangulos
    function face(a, b, c, d, cor, normal = [0, 0, 1]) {
        for (const ponto of [a, b, c, a, c, d]) {
            vertices.push(
                ...ponto,
                ...normal,
                ...cor,
                6
            );
        }
    }

    function plano(x, y, largura, altura, z, cor) {
        face(
            [x, y, z],
            [x + largura, y, z],
            [x + largura, y + altura, z],
            [x, y + altura, z],
            cor
        );
    }

    // Base asfaltada
    plano(0, 0, 42, 30, -0.01, asfalto);

    // Calcadas elevadas com meio-fio
    function quarteirao(x, y, w, h, residencial) {
        const z = 0.09;
        const borda = 0.12;

        plano(x, y, w, h, z, meioFio);

        plano(
            x + borda,
            y + borda,
            w - borda * 2,
            h - borda * 2,
            z + 0.003,
            residencial ? grama : calcada
        );

        const cantos = [
            [x, y],
            [x + w, y],
            [x + w, y + h],
            [x, y + h]
        ];

        const normais = [
            [0, -1, 0],
            [1, 0, 0],
            [0, 1, 0],
            [-1, 0, 0]
        ];

        for (let i = 0; i < 4; i++) {
            const a = cantos[i];
            const b = cantos[(i + 1) % 4];

            face(
                [...a, -0.01],
                [...b, -0.01],
                [...b, z],
                [...a, z],
                lateral,
                normais[i]
            );
        }
    }

    // Distribuicao dos quarteiroes
    const colunas = [
        [0, 9.5],
        [11.6, 18.6],
        [21.4, 28.6],
        [31.4, 42]
    ];

    const linhas = [
        [0, 8.5],
        [11.0, 18.5],
        [20.5, 30]
    ];

    for (const [x1, x2] of colunas) {
        for (const [y1, y2] of linhas) {
            const residencial = lotes.some((lote, indice) => {
                const [x, y] = lote;

                return [1, 5, 7].includes(indice)
                    && x >= x1 && x < x2
                    && y >= y1 && y < y2;
            });

            quarteirao(x1, y1, x2 - x1, y2 - y1, residencial);
        }
    }

    // Sinalizacao horizontal das ruas principais
    for (const y of [9.75, 19.5]) {
        for (const [inicio, fim] of colunas) {
            for (let x = inicio + 1.3; x + 0.85 < fim - 1; x += 1.65) {
                plano(x, y - 0.04, 0.85, 0.08, 0.005, amarelo);
            }
        }
    }

    // Sinalizacao das ruas transversais
    for (const x of [10.55, 20, 30]) {
        for (const [inicio, fim] of linhas) {
            for (let y = inicio + 1.2; y + 0.7 < fim - 1; y += 1.5) {
                plano(x - 0.035, y, 0.07, 0.7, 0.005, amarelo);
            }
        }
    }

    // Faixas de pedestres
    function faixaPedestre(x, y, larguraRua) {
        const quantidade = 7;
        const espaco = larguraRua / quantidade;

        for (let i = 0; i < quantidade; i++) {
            plano(
                x,
                y + i * espaco + espaco * 0.2,
                0.65,
                espaco * 0.55,
                0.012,
                branco
            );
        }
    }

    for (const x of [8.55, 17.65, 27.65]) {
        faixaPedestre(x, 8.5, 2.5);
        faixaPedestre(x, 18.5, 2);
    }

    return new Float32Array(vertices);
}

const piso = criarPiso();

const geometria = new Float32Array(
    cidade.length + piso.length
);

geometria.set(cidade);
geometria.set(piso, cidade.length);





