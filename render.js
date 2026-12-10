// Configuração inicial da renderização 3D
class Cena {
    constructor(canvas) {
        this.canvas = canvas;

        this.gl = canvas.getContext("webgl", {
            antialias: true
        });

        if (!this.gl) {
            throw new Error("WebGL nao disponivel");
        }

        this.gl.enable(this.gl.DEPTH_TEST);
        this.programa = prepararCidade(this.gl);

        this.selecao = null;
        this.pessoa = null;
        this.centrar();

        this.uniformes = {};

        for (const nome of [
            "aspecto", "angulo", "inclinacao", "zoom", "naRua", "olho", "consultarCelula", "celulaAtiva"
        ]) {
            this.uniformes[nome] =
                this.gl.getUniformLocation(this.programa, nome);
        }
    }

    // Posicao inicial da camera
    centrar() {
        this.ang = Math.PI / 4;
        this.inclinacao = Math.atan(1.5 / Math.sqrt(2));
        this.zoom = 1;
    }

    // Interacao do usuario com a maquete
    configurarControles() {
        const canvas = this.canvas;

        this.configurarPasseio();

        let ponteiro = null;
        let arrastando = false;
        let ultimoX = 0;
        let ultimoY = 0;

        canvas.style.cursor = "grab";
        canvas.style.touchAction = "none";

        canvas.onpointerdown = (evento) => {
            if (evento.button !== 0 || ponteiro !== null) return;

            ponteiro = evento.pointerId;
            arrastando = false;

            ultimoX = evento.clientX;
            ultimoY = evento.clientY;

            canvas.setPointerCapture(evento.pointerId);
            canvas.style.cursor = "grabbing";
        };

        canvas.onpointermove = (evento) => {
            if (ponteiro !== evento.pointerId) return;

            const dx = evento.clientX - ultimoX;
            const dy = evento.clientY - ultimoY;

            if (!arrastando && Math.hypot(dx, dy) < 5) return;
            arrastando = true;

            if (this.pessoa) {
                this.pessoa.yaw -= dx * 0.005;
                this.pessoa.pitch = limitar(this.pessoa.pitch - dy * 0.005, -1.4, 1.4);
            } else {
                this.ang += dx * 0.008;
                this.inclinacao = limitar(this.inclinacao + dy * 0.008, 0.15, Math.PI / 2);
            }

            ultimoX = evento.clientX;
            ultimoY = evento.clientY;

            this.desenhar();
        };

        const finalizar = (evento) => {
            if (ponteiro !== evento.pointerId) return;
            const deslocamento = Math.hypot(evento.clientX - ultimoX, evento.clientY - ultimoY);
            const clique = evento.type === "pointerup" && !arrastando && deslocamento < 5;
            ponteiro = null;
            if (clique && !this.pessoa) {
                const area = canvas.getBoundingClientRect();
                this.selecionar(evento.clientX - area.left, evento.clientY - area.top);
            }
            arrastando = false;
            canvas.style.cursor = "grab";
        };

        canvas.onpointerup = finalizar;
        canvas.onpointercancel = finalizar;
        canvas.onlostpointercapture = finalizar;

        // Controle de aproximacao
        canvas.onwheel = (evento) => {
            if (this.pessoa) return;
            evento.preventDefault();

            const fator = Math.exp(-evento.deltaY * 0.001);

            this.zoom = Math.max(
                0.5,
                Math.min(6, this.zoom * fator)
            );

            this.desenhar();
        };

        // Restaurar camera
        canvas.ondblclick = () => {
            if (this.pessoa) return;
            this.centrar();
            this.desenhar();
        };
    }

    configurarPasseio() {
        const teclas = new Set();
        const movimento = ["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight",
            "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
        let quadro = null;
        let anterior = 0;

        const parar = () => {
            teclas.clear();
            if (quadro !== null) cancelAnimationFrame(quadro);
            quadro = null;
        };

        const caminhar = (agora) => {
            const segundos = Math.min((agora - anterior) / 1000, 0.05);
            anterior = agora;
            const frente =
                Number(teclas.has("KeyW") || teclas.has("ArrowUp")) -
                Number(teclas.has("KeyS") || teclas.has("ArrowDown"));
            // passoPessoa usa o eixo lateral positivo para a esquerda.
            const lado =
                Number(teclas.has("KeyA") || teclas.has("ArrowLeft")) -
                Number(teclas.has("KeyD") || teclas.has("ArrowRight"));
            const norma = Math.hypot(frente, lado);
            if (norma > 0) {
                const correr = teclas.has("ShiftLeft") || teclas.has("ShiftRight");
                const passo = segundos * (correr ? 3.2 : 1.65) / norma;
                passoPessoa(this.pessoa, frente * passo, lado * passo);
                this.desenhar();
            }
            quadro = requestAnimationFrame(caminhar);
        };

        window.addEventListener("keydown", (evento) => {
            if (evento.ctrlKey || evento.altKey || evento.metaKey || evento.repeat) return;
            if (evento.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(evento.target.tagName)) return;

            if (evento.code === "KeyP" || (evento.code === "Escape" && this.pessoa)) {
                parar();
                this.pessoa = this.pessoa ? null : { x: 3.4, y: 10.8, yaw: 0, pitch: 0 };
                this.desenhar();
                return;
            }

            if (!this.pessoa || !movimento.includes(evento.code)) return;
            evento.preventDefault();
            teclas.add(evento.code);
            if (quadro === null) {
                anterior = performance.now();
                quadro = requestAnimationFrame(caminhar);
            }
        });

        window.addEventListener("keyup", (evento) => {
            teclas.delete(evento.code);
            if (teclas.size === 0) parar();
        });
        window.addEventListener("blur", parar);
    }

    // Coordenadas locais do canvas em pixels CSS. Retorna o indice da rua ou null.
    selecionar(x, y) {
        if (this.pessoa) return null;
        const gl = this.gl;
        const area = this.canvas.getBoundingClientRect();
        let indice = null;
        if (x >= 0 && y >= 0 && x < area.width && y < area.height) {
            const px = Math.floor(x * gl.drawingBufferWidth / area.width);
            const py = gl.drawingBufferHeight - 1 - Math.floor(y * gl.drawingBufferHeight / area.height);
            const pixel = new Uint8Array(4);
            const dithering = gl.isEnabled(gl.DITHER);
            gl.disable(gl.DITHER);
            try {
                this.desenhar(true);
                gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
            } finally {
                if (dithering) gl.enable(gl.DITHER);
            }
            if (pixel[2] === 255 && pixel[0] < 42 && pixel[1] < 30) {
                indice = pixel[0] + 42 * pixel[1];
            }
        }
        this.selecao = indice;
        this.desenhar();
        const detalhe = indice === null ? null : {
            coluna: indice % 42, linha: Math.floor(indice / 42), indice
        };
        this.canvas.title = detalhe
            ? `Coluna ${detalhe.coluna} | Linha ${detalhe.linha} | Célula ${indice}`
            : "";
        this.canvas.dispatchEvent(new CustomEvent("celulaselecionada", { detail: detalhe }));
        return indice;
    }

    desenhar(consulta = false) {
        const gl = this.gl;

        gl.viewport(
            0, 0,
            this.canvas.width,
            this.canvas.height
        );

        if (consulta === true) gl.clearColor(0, 0, 0, 1);
        else gl.clearColor(0.69, 0.76, 0.80, 1.0);
        gl.uniform1i(this.uniformes.consultarCelula, consulta === true ? 1 : 0);
        const indice = this.selecao;
        gl.uniform2f(this.uniformes.celulaAtiva,
            indice === null ? -1 : indice % 42,
            indice === null ? -1 : Math.floor(indice / 42));

        gl.clear(
            gl.COLOR_BUFFER_BIT |
            gl.DEPTH_BUFFER_BIT
        );

        const aspecto =
            this.canvas.width / this.canvas.height;

        gl.uniform1f(this.uniformes.aspecto, aspecto);
        const pessoa = this.pessoa;
        gl.uniform1i(this.uniformes.naRua, pessoa ? 1 : 0);
        if (pessoa) gl.uniform3f(this.uniformes.olho, pessoa.x, pessoa.y, 1.64);
        gl.uniform1f(this.uniformes.angulo, pessoa ? pessoa.yaw : this.ang);
        gl.uniform1f(this.uniformes.inclinacao, pessoa ? pessoa.pitch : this.inclinacao);
        gl.uniform1f(this.uniformes.zoom, this.zoom);

        gl.drawArrays(
            gl.TRIANGLES,
            0,
            geometria.length / 10
        );
        this.canvas.dispatchEvent(new Event("vistatualizada"));
    }
}

// Marcadores da câmera em primeira pessoa. Os pontos vêm de passeio.js.
function ativarSetasDePasseio(cena) {
    if (typeof destinos !== "function") throw new Error("Carregue passeio.js antes de ativar as setas.");
    const canvas = cena.canvas;
    let viagem = null;

    function caminhar(alvo) {
        const pessoa = cena.pessoa;
        if (!pessoa || viagem || !corredorLivre(pessoa, alvo)) return;
        const trajeto = { pessoa, tempo: performance.now(), x: pessoa.x, y: pessoa.y };
        viagem = trajeto;
        canvas.focus({ preventScroll: true });
        cena.desenhar();

        function passo(agora) {
            if (viagem !== trajeto) return;
            if (cena.pessoa !== pessoa || pessoa.x !== trajeto.x || pessoa.y !== trajeto.y) {
                viagem = null;
                cena.desenhar();
                return;
            }
            const dx = alvo.x - pessoa.x;
            const dy = alvo.y - pessoa.y;
            const restante = Math.hypot(dx, dy);
            const metros = Math.min(restante, 3.2 * Math.min((agora - trajeto.tempo) / 1000, 0.05));
            trajeto.tempo = agora;
            if (metros > 0) {
                const direcao = Math.atan2(dy, dx) - pessoa.yaw;
                passoPessoa(pessoa, metros * Math.cos(direcao), metros * Math.sin(direcao));
            }
            const bloqueado = metros > 0 && pessoa.x === trajeto.x && pessoa.y === trajeto.y;
            trajeto.x = pessoa.x;
            trajeto.y = pessoa.y;
            if (bloqueado || Math.hypot(alvo.x - pessoa.x, alvo.y - pessoa.y) < 0.025) viagem = null;
            cena.desenhar();
            if (viagem === trajeto) requestAnimationFrame(passo);
        }
        requestAnimationFrame(passo);
    }

    const botoes = Array.from({ length: 3 }, () => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.hidden = true;
        botao.style.cssText = "position:fixed;z-index:2;width:60px;height:42px;border-radius:50%;border:1.5px solid white;background:rgba(30,35,36,.53);color:white;transform:translate(-50%,-50%);cursor:pointer;touch-action:manipulation";
        const seta = document.createElement("span");
        seta.style.cssText = "display:inline-block;width:16px;height:16px;border-top:6px solid white;border-right:6px solid white;transform:translateY(4px) rotate(-45deg)";
        botao.append(seta);
        document.body.append(botao);
        return botao;
    });

    function atualizar() {
        const p = cena.pessoa;
        const area = canvas.getBoundingClientRect();
        const opcoes = p && !viagem ? destinos(p) : [];
        const focal = 1 / Math.tan(65 * Math.PI / 360);
        const aspecto = canvas.width / canvas.height;

        botoes.forEach((botao, i) => {
            botao.hidden = true;
            const opcao = opcoes[i];
            if (!opcao) return;
            const dx = opcao.q.x - p.x;
            const dy = opcao.q.y - p.y;
            const frente = dx * Math.cos(p.yaw) + dy * Math.sin(p.yaw);
            const lado = dx * Math.sin(p.yaw) - dy * Math.cos(p.yaw);
            const dz = 0.04 - 1.64;
            const profundidade = frente * Math.cos(p.pitch) + dz * Math.sin(p.pitch);
            if (profundidade <= 0.05) return;
            const cima = dz * Math.cos(p.pitch) - frente * Math.sin(p.pitch);
            const x = area.width * (1 + focal * lado / (aspecto * profundidade)) / 2;
            const y = area.height * (1 - focal * cima / profundidade) / 2;
            if (x < 30 || x > area.width - 30 || y < 21 || y > area.height - 21) return;
            botao.style.left = (area.left + x) + "px";
            botao.style.top = (area.top + y) + "px";
            botao.setAttribute("aria-label", "Caminhar até o ponto " + (i + 1));
            botao.onclick = () => caminhar(opcao.q);
            botao.hidden = false;
        });
    }

    if (!canvas.hasAttribute("tabindex")) canvas.tabIndex = 0;
    canvas.addEventListener("vistatualizada", atualizar);
    window.addEventListener("scroll", atualizar, { passive: true });
    atualizar();
}

const VS = `
    attribute vec3 pos;
    attribute vec3 cor;
    attribute vec3 normal;
    attribute float material;

    uniform float aspecto;
    uniform float angulo;
    uniform float inclinacao;
    uniform float zoom;
    uniform bool naRua;
    uniform vec3 olho;

    varying mediump vec2 posicaoMapa;
    varying mediump float rua;
    varying vec3 corObjeto;
    varying vec3 normalObjeto;

    void main() {

        corObjeto = cor;
        normalObjeto = normal;
        posicaoMapa = pos.xy;
        rua = material == 9.0 ? 1.0 : 0.0;

        if (naRua) {
            vec3 relativo = pos - olho;
            vec3 direcao = vec3(cos(angulo) * cos(inclinacao),
                                sin(angulo) * cos(inclinacao), sin(inclinacao));
            vec3 lateral = vec3(sin(angulo), -cos(angulo), 0.0);
            vec3 vertical = cross(lateral, direcao);
            float distancia = dot(relativo, direcao);

            // Campo vertical de 65 graus. Planos de corte em metros.
            float focal = 1.0 / tan(radians(65.0) * 0.5);
            const float perto = 0.05;
            const float longe = 90.0;
            float profundidade = ((longe + perto) * distancia - 2.0 * longe * perto)
                                 / (longe - perto);
            gl_Position = vec4(dot(relativo, lateral) * focal / aspecto,
                               dot(relativo, vertical) * focal, profundidade, distancia);
            return;
        }

        vec3 p = pos - vec3(21.0, 15.0, 2.0);

        vec3 frente = vec3(
            -cos(angulo) * cos(inclinacao),
            -sin(angulo) * cos(inclinacao),
            -sin(inclinacao)
        );

        vec3 direita = vec3(
            -sin(angulo),
            cos(angulo),
            0.0
        );

        vec3 cima = cross(direita, frente);

        float escala = 2.0 * zoom /
            max(46.0, 62.0 / aspecto);

        float x = dot(p, direita) * escala / aspecto;
        float y = dot(p, cima) * escala;
        float z = dot(p, frente) / 80.0;

        gl_Position = vec4(x, y, z, 1.0);
    }
`;

const FS = `
    precision mediump float;
    uniform bool consultarCelula;
    uniform vec2 celulaAtiva;

    varying mediump vec2 posicaoMapa;
    varying mediump float rua;
    varying vec3 corObjeto;
    varying vec3 normalObjeto;

    void main() {

        vec2 celula = floor(posicaoMapa);
        if (consultarCelula) {
            gl_FragColor = rua > 0.5 ? vec4(celula / 255.0, 1.0, 1.0) : vec4(0, 0, 0, 1);
            return;
        }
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

        if (rua > 0.5 && all(equal(celula, celulaAtiva))) {
            vec2 bordas = abs(fract(posicaoMapa) - 0.5);
            float mistura = max(bordas.x, bordas.y) > 0.44 ? 0.95 : 0.45;
            corFinal = mix(corFinal, vec3(1.0, 0.68, 0.16), mistura);
        }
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

    const material = gl.getAttribLocation(programa, "material");
    gl.enableVertexAttribArray(material);
    gl.vertexAttribPointer(material, 1, gl.FLOAT, false, 40, 36);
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
    function face(a, b, c, d, cor, normal = [0, 0, 1], material = 6) {
        for (const ponto of [a, b, c, a, c, d]) {
            vertices.push(
                ...ponto,
                ...normal,
                ...cor,
                material
            );
        }
    }

    function plano(x, y, largura, altura, z, cor, material = 6) {
        face(
            [x, y, z],
            [x + largura, y, z],
            [x + largura, y + altura, z],
            [x, y + altura, z],
            cor, [0, 0, 1], material
        );
    }

    // Base asfaltada
    plano(0, 0, 42, 30, -0.01, asfalto, 9);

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
                plano(x, y - 0.04, 0.85, 0.08, 0.005, amarelo, 9);
            }
        }
    }

    // Sinalizacao das ruas transversais
    for (const x of [10.55, 20, 30]) {
        for (const [inicio, fim] of linhas) {
            for (let y = inicio + 1.2; y + 0.7 < fim - 1; y += 1.5) {
                plano(x - 0.035, y, 0.07, 0.7, 0.005, amarelo, 9);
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
                branco, 9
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









// Chuva visual sobre a maquete e a camera em primeira pessoa.
// A interface pode ligar ou desligar o efeito com chuva.definirAtiva(...).
function criarChuvaVisual(mapa) {
    const camada = document.createElement("canvas");
    camada.setAttribute("aria-hidden", "true");
    camada.style.cssText =
        "position:fixed;pointer-events:none;z-index:1;display:none;";
    document.body.append(camada);

    const ctx = camada.getContext("2d");
    const gotas = [];
    let largura = 0;
    let altura = 0;
    let quadro = null;
    let anterior = 0;
    let ativa = false;

    function ajustarCamada() {
        const area = mapa.getBoundingClientRect();
        largura = Math.round(area.width);
        altura = Math.round(area.height);

        camada.style.left = area.left + "px";
        camada.style.top = area.top + "px";
        camada.style.width = largura + "px";
        camada.style.height = altura + "px";

        const escala = Math.min(window.devicePixelRatio || 1, 2);
        camada.width = Math.max(1, Math.round(largura * escala));
        camada.height = Math.max(1, Math.round(altura * escala));
        ctx.setTransform(escala, 0, 0, escala, 0, 0);

        gotas.length = 0;
        const quantidade = Math.min(240, Math.round(largura * altura / 6500));

        for (let i = 0; i < quantidade; i++) {
            const distancia = Math.random();
            gotas.push({
                x: Math.random() * (largura + 20),
                y: Math.random() * altura,
                velocidade: 270 + distancia * 330,
                comprimento: 5 + distancia * 8
            });
        }
    }

    function animar(agora) {
        const dt = Math.min((agora - anterior) / 1000, 0.05);
        anterior = agora;
        ctx.clearRect(0, 0, largura, altura);
        ctx.strokeStyle = "rgba(205, 224, 238, 0.68)";
        ctx.lineWidth = 1;
        ctx.beginPath();

        for (const gota of gotas) {
            const queda = gota.velocidade * dt;
            gota.y += queda;
            gota.x -= queda * 0.16;

            if (gota.y > altura + gota.comprimento) {
                gota.y = -gota.comprimento;
                gota.x = Math.random() * (largura + 20);
            }
            if (gota.x < -gota.comprimento) gota.x = largura + 5;

            ctx.moveTo(gota.x, gota.y);
            ctx.lineTo(
                gota.x - gota.comprimento * 0.16,
                gota.y + gota.comprimento
            );
        }

        ctx.stroke();
        quadro = requestAnimationFrame(animar);
    }

    function definirAtiva(valor) {
        if (ativa === valor) return;
        ativa = valor;

        if (ativa) {
            ajustarCamada();
            camada.style.display = "block";
            anterior = performance.now();
            quadro = requestAnimationFrame(animar);
        } else {
            cancelAnimationFrame(quadro);
            quadro = null;
            camada.style.display = "none";
        }
    }

    const observador = new ResizeObserver(() => {
        if (ativa) ajustarCamada();
    });
    observador.observe(mapa);

    return { definirAtiva };
}
