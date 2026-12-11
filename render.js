// Configuração inicial da renderização 3D

class Cena {

    constructor(canvas) {

        this.canvas = canvas;



        this.pessoa = null;

        this.selecao = null;

        this.centrar();

    }



    iniciar() {

        if (this.programa) return;

        this.gl = this.canvas.getContext("webgl", {

            antialias: true

        });



        if (!this.gl) {

            throw new Error("WebGL nao disponivel");

        }



        this.gl.enable(this.gl.DEPTH_TEST);

        this.programa = prepararCidade(this.gl);







        this.uniformes = {};



        for (const nome of [

            "aspecto", "angulo", "inclinacao", "zoom", "naRua", "olho", "centro", "interfaceAtiva", "passagem", "tempoAgua", "tela", "modelo", "espelho", "planoEspelho", "consultarCelula", "celulaAtiva"

        ]) {

            this.uniformes[nome] =

                this.gl.getUniformLocation(this.programa, nome);

        }

        // As abas da interface final também respondem ao atalho do passeio.

        const aerea = document.getElementById("aerea");

        const pedestre = document.getElementById("pedestre");

        if (this.canvas.id === "map" && aerea && pedestre) {

            window.addEventListener("keydown", evento => {

                if (evento.repeat || evento.ctrlKey || evento.altKey || evento.metaKey ||

                    /^(INPUT|TEXTAREA|SELECT)$/.test(evento.target.tagName)) return;

                if (evento.code === "KeyP") (this.pessoa ? aerea : pedestre).click();

                if (evento.code === "Escape" && this.pessoa) aerea.click();

            });

        }

        this.iniciarSuperficies();

    }



    // Posicao inicial da camera

    centrar() {

        this.cx = 42;

        this.cy = 30;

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

            const frente = Number(teclas.has("KeyW") || teclas.has("ArrowUp")) - Number(teclas.has("KeyS") || teclas.has("ArrowDown"));

            // passoPessoa usa o eixo lateral positivo para a esquerda.

            const lado = Number(teclas.has("KeyA") || teclas.has("ArrowLeft")) - Number(teclas.has("KeyD") || teclas.has("ArrowRight"));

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

        if (!this.programa) return null;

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

                this.pintar(true);

                gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);

            } finally {

                if (dithering) gl.enable(gl.DITHER);

            }

            if (pixel[2] === 255 && pixel[0] < 84 && pixel[1] < 60) {

                indice = pixel[0] + 84 * pixel[1];

            }

        }

        this.selecao = indice;

        this.pintar(false);

        const detalhe = indice === null ? null : {

            coluna: indice % 84, linha: Math.floor(indice / 84), indice

        };

        this.canvas.title = detalhe

            ? `Coluna ${detalhe.coluna} | Linha ${detalhe.linha} | Célula ${indice}`

            : "";

        this.canvas.dispatchEvent(new CustomEvent("celulaselecionada", { detail: detalhe }));

        return indice;

    }



    desenhar(bairro, estado, selecao, pessoa, chuva = false, tempo = 0) {

        this.iniciar();

        if (bairro && estado) {

            this.bairro = bairro;

            this.estado = estado;

            this.selecao = selecao ?? null;

            this.pessoa = pessoa ?? null;

            this.chuva = chuva;

            this.tempo = tempo;

        }

        const escalaPixels = Math.min(window.devicePixelRatio || 1, 1.5);

        const largura = Math.max(1, Math.round(this.canvas.clientWidth * escalaPixels));

        const altura = Math.max(1, Math.round(this.canvas.clientHeight * escalaPixels));

        // Na prévia o tamanho CSS acompanha os atributos do canvas.

        if (this.bairro && (this.canvas.width !== largura || this.canvas.height !== altura)) {

            this.canvas.width = largura;

            this.canvas.height = altura;

        }

        this.atualizarSuperficies();

        this.pintar(false);

        this.canvas.dispatchEvent(new Event("vistatualizada"));

    }



    iniciarSuperficies() {

        const gl = this.gl;

        this.terrenoGPU = new Float32Array(geometria);

        this.aguaGPU = new Float32Array(malhaLamina.vertices);

        this.alturas = new Float64Array(84 * 60).fill(NaN);

        this.dados = new Uint8Array(84 * 60 * 4);

        this.texturaModelo = this.textura(gl.NEAREST);

        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 84, 60, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.dados);

        this.reflexo = this.textura(gl.LINEAR);

        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

        gl.uniform1i(this.uniformes.modelo, 0);

        gl.uniform1i(this.uniformes.espelho, 1);

        // Um triângulo de tela inteira compõe as gotas também sobre o céu.

        const tela = new Float32Array(30);

        tela[0] = -1; tela[1] = -1;

        tela[10] = 3; tela[11] = -1;

        tela[20] = -1; tela[21] = 3;

        gl.bufferData(gl.ARRAY_BUFFER, geometria.byteLength + this.aguaGPU.byteLength + tela.byteLength, gl.DYNAMIC_DRAW);

        gl.bufferSubData(gl.ARRAY_BUFFER, 0, geometria);

        gl.bufferSubData(gl.ARRAY_BUFFER, geometria.byteLength + this.aguaGPU.byteLength, tela);

    }



    textura(filtro) {

        const gl = this.gl;

        const textura = gl.createTexture();

        gl.bindTexture(gl.TEXTURE_2D, textura);

        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro);

        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);

        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);

        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        return textura;

    }



    atualizarSuperficies() {

        if (!this.bairro) return;

        const gl = this.gl;

        const { altura, bueiros } = this.bairro;

        const relevoMudou = this.alturas.some((h, i) => h !== altura[i]);

        if (relevoMudou) {

            this.alturas.set(altura);

            for (let k = 0; k < geometria.length; k += 10) {

                this.terrenoGPU[k + 2] = geometria[k + 2] + alturaVisual(altura, geometria[k], geometria[k + 1]);

            }

            gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.terrenoGPU);

        }

        const desenhoGrelhas = typeof grelhas === "function" ? grelhas(this.bairro) : null;
        let mudou = false;

        this.molhado = false;

        for (let i = 0; i < altura.length; i++) {

            const mm = Math.max(0, this.estado.agua[i]);

            this.molhado ||= mm > 0;

            // Precisão de 1/64 mm na textura usada para a cor. A altura usa o valor original.

            const nivel = Math.min(65535, mm > 0 ? Math.max(1, Math.round(mm * 64)) : 0);

            const k = 4 * i;

            const alto = nivel >> 8, baixo = nivel & 255;

            const grelha = desenhoGrelhas ? desenhoGrelhas[i] : (bueiros.has(i) ? 2 : 0);

            const ocupado = predio[i] ? 255 : 0;

            if (this.dados[k] === alto && this.dados[k+1] === baixo &&

                this.dados[k+2] === grelha && this.dados[k+3] === ocupado) continue;

            this.dados.set([alto, baixo, grelha, ocupado], k);

            mudou = true;

        }

        gl.activeTexture(gl.TEXTURE0);

        gl.bindTexture(gl.TEXTURE_2D, this.texturaModelo);

        if (mudou) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 84, 60, gl.RGBA, gl.UNSIGNED_BYTE, this.dados);

        if (this.molhado && (mudou || relevoMudou || this.ultimoPasso !== this.estado.passo)) {

            for (let v = 0; v < malhaLamina.vertices.length / 10; v++) {

                const k = v * 10;

                this.aguaGPU[k+2] = malhaLamina.vertices[k+2] +

                    alturaVisual(altura, this.aguaGPU[k], this.aguaGPU[k+1]) +

                    alturaVisual(this.estado.agua, this.aguaGPU[k], this.aguaGPU[k+1]);

            }

            gl.bufferSubData(gl.ARRAY_BUFFER, geometria.byteLength, this.aguaGPU);

        }

        this.ultimoPasso = this.estado.passo;

    }



    capturarReflexo() {

        const gl = this.gl;

        const w = this.canvas.width, h = this.canvas.height;

        gl.uniform1i(this.uniformes.passagem, 1);

        gl.drawArrays(gl.TRIANGLES, 0, cidade.length / 10);

        gl.activeTexture(gl.TEXTURE1);

        gl.bindTexture(gl.TEXTURE_2D, this.reflexo);

        if (w !== this.larguraEspelho || h !== this.alturaEspelho) {

            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

            this.larguraEspelho = w;

            this.alturaEspelho = h;

        }

        gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);

        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        gl.uniform1i(this.uniformes.passagem, 0);

    }



    pintar(consulta) {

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

            indice === null ? -1 : indice % 84,

            indice === null ? -1 : Math.floor(indice / 84));



        gl.clear(

            gl.COLOR_BUFFER_BIT |

            gl.DEPTH_BUFFER_BIT

        );



        const aspecto =

            this.canvas.width / this.canvas.height;



        gl.uniform1f(this.uniformes.aspecto, aspecto);

        const pessoa = this.pessoa;

        gl.uniform1i(this.uniformes.naRua, pessoa ? 1 : 0);

        gl.uniform2f(this.uniformes.centro, this.cx, this.cy);

        gl.uniform1i(this.uniformes.interfaceAtiva, this.bairro ? 1 : 0);

        if (pessoa) {

            const i = Math.floor(pessoa.x) + 84 * Math.floor(pessoa.y);

            const altura = this.bairro ? this.bairro.altura[i] * 0.001 : 0;

            gl.uniform3f(this.uniformes.olho, pessoa.x, pessoa.y, 1.64 + altura);

        }

        gl.uniform1f(this.uniformes.angulo, pessoa ? pessoa.yaw : this.ang);

        gl.uniform1f(this.uniformes.inclinacao, pessoa ? pessoa.pitch : this.inclinacao);

        gl.uniform1f(this.uniformes.zoom, this.zoom);



        gl.uniform1i(this.uniformes.passagem, 0);

        gl.uniform1f(this.uniformes.tempoAgua, this.tempo || 0);

        gl.uniform2f(this.uniformes.tela, this.canvas.width, this.canvas.height);

        gl.activeTexture(gl.TEXTURE0);

        gl.bindTexture(gl.TEXTURE_2D, this.texturaModelo);

        gl.activeTexture(gl.TEXTURE1);

        gl.bindTexture(gl.TEXTURE_2D, this.reflexo);

        if (!consulta && this.molhado) {

            const x = pessoa ? pessoa.x : this.cx;

            const y = pessoa ? pessoa.y : this.cy;

            gl.uniform1f(this.uniformes.planoEspelho, alturaVisual(this.alturas, x, y) + 0.04);

            this.capturarReflexo();

        }

        gl.drawArrays(gl.TRIANGLES, 0, geometria.length / 10);

        if (!consulta && this.molhado) {

            gl.enable(gl.BLEND);

            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

            gl.depthMask(false);

            gl.drawArrays(gl.TRIANGLES, geometria.length / 10, this.aguaGPU.length / 10);

            gl.depthMask(true);

            gl.disable(gl.BLEND);

        }

        if (!consulta && this.chuva) {

            gl.uniform1i(this.uniformes.passagem, 2);

            gl.disable(gl.DEPTH_TEST);

            gl.enable(gl.BLEND);

            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

            gl.drawArrays(gl.TRIANGLES, (geometria.length + this.aguaGPU.length) / 10, 3);

            gl.disable(gl.BLEND);

            gl.enable(gl.DEPTH_TEST);

            gl.uniform1i(this.uniformes.passagem, 0);

        }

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

    uniform float planoEspelho;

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

    uniform vec2 centro;

    uniform bool interfaceAtiva;



    varying mediump vec2 posicaoMapa;

    varying mediump float rua;

    varying mediump float superficie;

    varying mediump float incidenciaAgua;

    uniform mediump int passagem;

    varying vec3 corObjeto;

    varying vec3 normalObjeto;



    void main() {



        if (passagem == 2) {

            gl_Position = vec4(pos.xy, 0.0, 1.0);

            return;

        }

        vec3 mundo = pos;

        if (passagem == 1) mundo.z = 2.0 * planoEspelho - mundo.z;

        incidenciaAgua = naRua ? abs(normalize(olho - pos).z) : abs(sin(inclinacao));

        superficie = material;

        corObjeto = cor;

        normalObjeto = normal;

        posicaoMapa = pos.xy;

        rua = material == 9.0 ? 1.0 : 0.0;



        if (naRua) {

            vec3 relativo = mundo - olho;

            vec3 direcao = vec3(cos(angulo) * cos(inclinacao),

                                sin(angulo) * cos(inclinacao), sin(inclinacao));

            vec3 lateral = vec3(sin(angulo), -cos(angulo), 0.0);

            vec3 vertical = cross(lateral, direcao);

            float distancia = dot(relativo, direcao);



            // Campo vertical de 65 graus. Planos de corte em metros.

            float focal = 1.0 / tan(radians(65.0) * 0.5);

            const float perto = 0.05;

            const float longe = 160.0;

            float profundidade = ((longe + perto) * distancia - 2.0 * longe * perto)

                                 / (longe - perto);

            // A interface projeta os marcadores de rua com esta base e focal.

            float horizontal = dot(relativo, lateral);

            if (interfaceAtiva) {

                horizontal = -horizontal;

                focal = max(1.05, 1.05 / aspecto);

            }

            gl_Position = vec4(horizontal * focal / aspecto,

                               dot(relativo, vertical) * focal, profundidade, distancia);

            return;

        }



        vec3 p = mundo - vec3(centro, 2.0);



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

            max(92.0, 124.0 / aspecto);



        float x = dot(p, direita) * escala / aspecto;

        float y = dot(p, cima) * escala;

        float z = dot(p, frente) / 160.0;



        gl_Position = vec4(x, y, z, 1.0);

    }

`;



const FS = `

    precision highp float;

    uniform sampler2D modelo, espelho;

    uniform vec2 tela;

    uniform float tempoAgua;

    uniform bool consultarCelula;

    uniform vec2 celulaAtiva;



    varying mediump vec2 posicaoMapa;

    varying mediump float rua;

    varying mediump float superficie;

    varying mediump float incidenciaAgua;

    uniform mediump int passagem;

    varying vec3 corObjeto;

    varying vec3 normalObjeto;



    // As amostras de profundidade ficam no centro das células.

    float profundidadeNoCentro(vec2 centro) {

        vec2 rg = texture2D(modelo, centro / vec2(84.0, 60.0)).rg;

        return dot(rg, vec2(65280.0, 255.0)) / 64.0;

    }



    float profundidadeNaSuperficie(vec2 posicao) {

        vec2 grade = clamp(posicao - 0.5, vec2(0.0), vec2(83.0, 59.0));

        vec2 centro = floor(grade) + 0.5;

        vec2 peso = fract(grade);

        float sul = mix(profundidadeNoCentro(centro),

                        profundidadeNoCentro(centro + vec2(1.0, 0.0)), peso.x);

        float norte = mix(profundidadeNoCentro(centro + vec2(0.0, 1.0)),

                          profundidadeNoCentro(centro + vec2(1.0, 1.0)), peso.x);

        return mix(sul, norte, peso.y);

    }



    void main() {



        if (passagem == 2) {

            vec2 p = gl_FragCoord.xy;

            float trilha = (p.x + 0.16*p.y) / 14.0;

            float fase = fract(sin(floor(trilha)*17.31)*4375.3);

            float queda = fract(p.y/95.0 + tempoAgua*(3.2+fase) + fase);

            float risco = (1.0-smoothstep(0.018,0.08,abs(fract(trilha)-0.5))) * smoothstep(0.82,0.99,queda);

            gl_FragColor = vec4(0.81,0.88,0.94,0.45*risco);

            return;

        }

        vec2 celula = floor(posicaoMapa);

        vec4 dados = texture2D(modelo, (celula + 0.5) / vec2(84.0,60.0));

        bool chao = superficie > 5.5 && superficie < 9.5 && dados.a < 0.5;

        if (consultarCelula) {

            gl_FragColor = chao ? vec4(celula / 255.0, 1.0, 1.0) : vec4(0, 0, 0, 1);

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



        vec2 local = fract(posicaoMapa) - 0.5;

        float codigo = floor(dados.b*255.0+0.5);
        bool vertical = codigo > 4.0;
        float tipo = vertical ? codigo-4.0 : codigo;
        vec2 uvG = vertical ? local.yx : local;
        vec2 metade = tipo < 1.5 ? vec2(0.20) : tipo < 2.5 ? vec2(0.30) : vec2(0.499,0.30);
        bool bueiro = tipo > 0.5 && all(lessThan(abs(uvG),metade));

        if (chao && bueiro) {

            float borda = max(abs(uvG.x)/metade.x,abs(uvG.y)/metade.y);

            corFinal = borda > 0.86 ? vec3(0.87,0.55,0.22)

                                     : mix(vec3(0.12),vec3(0.40),step(0.5,fract(uvG.x*13.0)));

        }

        float opacidade = 1.0;

        if (superficie > 6.5 && superficie < 7.5) {

            float mm = profundidadeNaSuperficie(posicaoMapa);

            if (mm <= 0.0 || dados.a > 0.5) discard;



            vec2 onda = vec2(sin(posicaoMapa.x*4.5 + posicaoMapa.y + tempoAgua*2.1),

                             cos(posicaoMapa.y*5.2 - posicaoMapa.x + tempoAgua*1.7));

            vec2 uv = clamp(gl_FragCoord.xy/tela + onda*0.0025, 0.001, 0.999);

            vec3 reflexo = texture2D(espelho,uv).rgb;

            float volume = smoothstep(0.0, 75.0, mm);

            float fresnel = 0.035 + 0.965 * pow(1.0-clamp(incidenciaAgua,0.0,1.0), 5.0);

            float reflexividade = mix(0.25, 0.84, fresnel);

            corFinal = mix(vec3(0.25,0.37,0.39), reflexo, reflexividade);

            opacidade = smoothstep(0.0, 2.0, mm) *

                clamp(0.29 + 0.32*volume + 0.26*fresnel, 0.0, 0.82);

        }

        if (chao && all(equal(celula, celulaAtiva))) {

            vec2 bordas = abs(fract(posicaoMapa) - 0.5);

            float mistura = max(bordas.x, bordas.y) > 0.44 ? 0.95 : 0.45;

            corFinal = mix(corFinal, vec3(1.0, 0.68, 0.16), mistura);

        }

        gl_FragColor = vec4(corFinal, opacidade);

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

        for (let v = y; v < y + altura;) {

            const fimY = Math.min((Math.floor(2*v) + 1) / 2, y + altura);

            for (let u = x; u < x + largura;) {

                const fimX = Math.min((Math.floor(2*u) + 1) / 2, x + largura);

                face([u,v,z], [fimX,v,z], [fimX,fimY,z], [u,fimY,z], cor, [0,0,1], material);

                u = fimX;

            }

            v = fimY;

        }

    }



    // Base asfaltada

    plano(0, 0, 84, 60, Z_ASFALTO, asfalto, 9);



    // Calcadas elevadas com meio-fio

    function quarteirao(x, y, w, h, residencial) {

        const z = 0.15;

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



            // Os dois lados do meio-fio usam os mesmos cortes da malha do chão.

            const eixo = a[0] === b[0] ? 1 : 0;

            const inicio = Math.min(a[eixo], b[eixo]);

            const fim = Math.max(a[eixo], b[eixo]);

            for (let u = inicio; u < fim;) {

                const v = Math.min((Math.floor(2*u) + 1) / 2, fim);

                const p = [...a], q = [...b];

                p[eixo] = a[eixo] < b[eixo] ? u : v;

                q[eixo] = a[eixo] < b[eixo] ? v : u;

                face([...p, Z_ASFALTO], [...q, Z_ASFALTO], [...q, z], [...p, z], lateral, normais[i]);

                u = v;

            }

        }

    }



    // Distribuicao dos quarteiroes

    const colunas = QUADRAS_X, linhas = QUADRAS_Y;
    for(const [x1,x2] of colunas)for(const [y1,y2] of linhas){
        quarteirao(x1,y1,x2-x1,y2-y1,false);
        // Juntas das calçadas e faixa de jardim interna.
        for(let x=x1+.6;x<x2-.5;x+=1.5){
            plano(x,y1+.16,.025,1.45,.154,lateral);
            plano(x,y2-1.60,.025,1.44,.154,lateral);
        }
        if(lotes.some(([x,y],i)=>[1,5,7].includes(i)&&x>=x1&&x<x2&&y>=y1&&y<y2))
            plano(x1+1.55,y1+1.55,x2-x1-3.1,y2-y1-3.1,.155,grama);
    }
    const ruasX=[3,22,42,62,81], ruasY=[3,21,39,57];
    // Marcação central interrompida nas interseções.
    for(const y of ruasY)for(const [x1,x2] of colunas){
        for(let x=x1+1;x+1.5<x2-1;x+=3.2)plano(x,y-.045,1.5,.09,Z_ASFALTO+.0002,amarelo,9);
        for(const yy of [y-2.75,y+2.75])plano(x1,yy,x2-x1,.065,Z_ASFALTO+.0002,branco,9);
    }
    for(const x of ruasX)for(const [y1,y2] of linhas){
        for(let y=y1+1;y+1.5<y2-1;y+=3.2)plano(x-.045,y,.09,1.5,Z_ASFALTO+.0002,amarelo,9);
        for(const xx of [x-2.75,x+2.75])plano(xx,y1,.065,y2-y1,Z_ASFALTO+.0002,branco,9);
    }
    for(const x of [22,42,62])for(const y of [21,39]){
        for(let j=0;j<8;j++){
            for(const xx of [x-4.45,x+3.10])plano(xx,y-2.8+j*.70,1.35,.36,Z_ASFALTO+.0002,branco,9);
            for(const yy of [y-4.45,y+3.10])plano(x-2.8+j*.70,yy,.36,1.35,Z_ASFALTO+.0002,branco,9);
        }
    }

    return new Float32Array(vertices);

}



function alturaVisual(alturas, x, y) {

    // Amostras do modelo ficam no centro de cada célula. Conversão de mm para m.

    const u = limitar(x - 0.5, 0, 83), v = limitar(y - 0.5, 0, 59);

    const x0 = Math.floor(u), y0 = Math.floor(v);

    const x1 = Math.min(83, x0 + 1), y1 = Math.min(59, y0 + 1);

    const fx = u - x0, fy = v - y0;

    const baixo = alturas[84*y0+x0]*(1-fx) + alturas[84*y0+x1]*fx;

    const alto = alturas[84*y1+x0]*(1-fx) + alturas[84*y1+x1]*fx;

    return (baixo*(1-fy) + alto*fy)*0.001;

}



function criarLamina(base) {

    const vertices = [];

    function vertice(x, y, k) {

        vertices.push(x, y, base[k+2] + 0.0004, 0, 0, 1,

            base[k+6], base[k+7], base[k+8], 7);

    }

    // Inclui o centro de cada célula na malha para representar a depressão no ralo.

    for (let k = 0; k < base.length; k += 60) {

        // Uma única lâmina parte do asfalto. O teste de profundidade recorta

        // a água contra o chão, o meio-fio e a calçada já desenhados.

        if (base[k+9] !== 9 || Math.abs(base[k+2] - Z_ASFALTO) > 1e-6) continue;

        const fimX = base[k+20], fimY = base[k+21];

        for (let y = base[k+1]; y < fimY;) {

            const y1 = Math.min((Math.floor(2*y) + 1) / 2, fimY);

            for (let x = base[k]; x < fimX;) {

                const x1 = Math.min((Math.floor(2*x) + 1) / 2, fimX);

                vertice(x, y, k); vertice(x1, y, k); vertice(x1, y1, k);

                vertice(x, y, k); vertice(x1, y1, k); vertice(x, y1, k);

                x = x1;

            }

            y = y1;

        }

    }

    return { vertices: new Float32Array(vertices) };

}



const Z_ASFALTO = -0.01;

const piso = criarPiso();

const malhaLamina = criarLamina(piso);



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

