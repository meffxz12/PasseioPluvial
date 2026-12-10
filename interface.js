const el = id => document.getElementById(id);
const mapa = el('map'), cena = new Cena(mapa);
const referencia = bairroNovo();
let bairro = bairroNovo(true), a = novo(), b = novo(), editado = true, ativo = false;
let ferramenta = 'ver', selecao = null, historico = [], ultimo = 0, quadro = 0;
const formato = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const outraCena = new Cena(el('refMap'));
let duplo = false, versaoBusca = 0, sugerida = null;
cena.zoom = 1.23;
const inicioPessoa = { x: 10.5, y: 10.8, yaw: .12, pitch: -.11 };
const pessoa = { ...inicioPessoa }, passos = new Set();
let naRua = false, pronto = false, andando = 0, anteriorPasso = 0;
let tempoOndas = 0, ultimoFrame = 0, ultimaImagem = 0;
let viagem = 0, assinatura = '';
const botoesDestino = [];
for (let j = 0; j < 3; j++) {
    const botao = document.createElement('button'); botao.className = 'passoRua'; botao.hidden = true;
    botao.onclick = () => { if (botao.destino) irAte(botao.destino); };
    el('setasRua').appendChild(botao); botoesDestino.push(botao);
}
function cancelarViagem() { cancelAnimationFrame(viagem); viagem = 0; assinatura = ''; }
function irAte(q) {
    if (!naRua || !corredorLivre(pessoa, q)) return;
    pararMovimento(); cancelarViagem();
    const x = pessoa.x, y = pessoa.y, inicio = performance.now();
    const duracao = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 510;
    function quadro(t) {
        const f = Math.min(1, (t - inicio) / duracao), suave = f * f * (3 - 2 * f);
        pessoa.x = x + (q.x - x) * suave; pessoa.y = y + (q.y - y) * suave;
        viagem = f < 1 ? requestAnimationFrame(quadro) : 0;
        desenhar();
    }
    viagem = requestAnimationFrame(quadro);
}
function mostrarSetas() {
    const habilitar = naRua && ferramenta === 'ver' && !viagem;
    el('setasRua').hidden = !habilitar;
    if (!habilitar) { assinatura = ''; return; }
    const w = mapa.clientWidth, h = mapa.clientHeight;
    const chave = [w, h, pessoa.x, pessoa.y, pessoa.yaw, pessoa.pitch, editado].join(',');
    if (chave === assinatura) return; assinatura = chave;
    const alvos = destinos(pessoa), solo = editado ? bairro : referencia;
    const { x, y, yaw, pitch } = pessoa, olho = 1.64 + solo.altura[Math.floor(y) * 42 + Math.floor(x)] * .001;
    const escala = Math.max(1.05, 1.05 / (w / h)) * h / 2;
    botoesDestino.forEach((btn, j) => {
        btn.hidden = true; btn.destino = null; if (!alvos[j]) return;
        const { q, dist } = alvos[j], dx = q.x - x, dy = q.y - y;
        const dz = solo.altura[Math.floor(q.y) * 42 + Math.floor(q.x)] * .001 + .08 - olho;
        const horizontal = dx * Math.cos(yaw) + dy * Math.sin(yaw);
        const z = horizontal * Math.cos(pitch) + dz * Math.sin(pitch);
        if (z <= .05) return;
        const px = w / 2 + escala * (-dx * Math.sin(yaw) + dy * Math.cos(yaw)) / z;
        const py = h / 2 - escala * (dz * Math.cos(pitch) - horizontal * Math.sin(pitch)) / z;
        if (px < 20 || px > w - 20 || py < 24 || py > h - 14) return;
        btn.style.left = px + 'px'; btn.style.top = py + 'px'; btn.destino = q; btn.hidden = false;
        btn.setAttribute('aria-label', 'Avançar ' + Math.round(dist) + ' metros pela rua');
    });
}
el('config').onclick = () => {
    const painel = el('configuracao'); painel.hidden = !painel.hidden;
    document.querySelector('.layout').classList.toggle('configAberta', !painel.hidden);
    el('config').setAttribute('aria-expanded', String(!painel.hidden)); desenhar();
    if (!painel.hidden && window.innerWidth < 851) painel.scrollIntoView({ block: 'start', behavior: 'smooth' });
};
function modoRua(valor) {
    cancelarViagem(); naRua = valor; pararMovimento();
    el('orbita').hidden = valor; el('walkcam').hidden = !valor;
    el('pedestre').setAttribute('aria-pressed', valor); el('aerea').setAttribute('aria-pressed', !valor);
    atualizar();
}
function pararMovimento() { passos.clear(); cancelAnimationFrame(andando); andando = 0; anteriorPasso = 0; }
function caminhar(t) {
    if (!naRua || !passos.size) { andando = 0; anteriorPasso = 0; return; }
    const dt = anteriorPasso ? Math.min(.075, (t - anteriorPasso) / 1000) : .018; anteriorPasso = t;
    const frente = Number(passos.has('frente')) - Number(passos.has('tras'));
    const lado = Number(passos.has('direita')) - Number(passos.has('esquerda'));
    const v = 2.55 * dt / (Math.hypot(frente, lado) || 1);
    passoPessoa(pessoa, v * frente, v * lado); desenhar(); andando = requestAnimationFrame(caminhar);
}
function andar(d) { cancelarViagem(); passos.add(d); if (!andando) andando = requestAnimationFrame(caminhar); }
for (const btn of document.querySelectorAll('[data-move]')) {
    const dir = btn.dataset.move;
    btn.onpointerdown = e => { e.preventDefault(); btn.setPointerCapture(e.pointerId); andar(dir); };
    btn.onpointerup = btn.onpointercancel = btn.onlostpointercapture = () => passos.delete(dir);
}
const teclas = { w: 'frente', s: 'tras', a: 'esquerda', d: 'direita', ArrowUp: 'frente', ArrowDown: 'tras', ArrowLeft: 'esquerda', ArrowRight: 'direita' };
window.addEventListener('keydown', e => {
    if (!naRua || !teclas[e.key] || e.altKey || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    e.preventDefault(); andar(teclas[e.key]);
});
window.addEventListener('keyup', e => passos.delete(teclas[e.key]));
window.addEventListener('blur', pararMovimento);
document.addEventListener('visibilitychange', () => { if (document.hidden) pararMovimento(); });
el('partida').onclick = () => { cancelarViagem(); Object.assign(pessoa, inicioPessoa); atualizar(); };
el('pedestre').onclick = () => modoRua(true); el('aerea').onclick = () => modoRua(false);
function desenhar() {
    if (!pronto) return;
    cena.desenhar(editado ? bairro : referencia, editado ? b : a, selecao, naRua ? pessoa : null, ativo, tempoOndas);
    if (duplo) {
        for (const k of ['cx', 'cy', 'ang', 'inclinacao', 'zoom']) outraCena[k] = cena[k];
        outraCena.desenhar(referencia, a, selecao, naRua ? pessoa : null, ativo, tempoOndas);
    }
    mostrarSetas();
    el('escala').textContent = formato(cena.zoom) + '×';
}
function atualizar() {
    desenhar();
    el('run').textContent = ativo ? 'Ⅱ Pausar' : a.passo === PASSOS ? '↻ Repetir chuva' : a.passo ? '▶ Continuar' : '▶ Iniciar chuva';
    el('rate').textContent = el('rain').value + ' mm/h';
    el('capacity').textContent = el('cap').value + ' L/s';
    const seg = a.passo * 5;
    el('clock').textContent = [Math.floor(seg / 60), seg % 60].map(v => String(v).padStart(2, '0')).join(':') + ' / 15:00';
    el('metrics').innerHTML = [[a, 'Referência'], [b, 'Editado']].map(([s, nome]) => {
        const m = medidas(s);
        return '<tr><td>' + nome + '</td><td>' + formato(m.alagadas) + ' m²</td><td>' + formato(m.pico) + ' mm</td><td>' + formato(s.drenado) + ' L</td></tr>';
    }).join('');
    el('undo').disabled = !historico.length || !editado;
    for (const botao of el('tools').querySelectorAll('button')) {
        botao.disabled = !editado && botao.dataset.tool !== 'ver';
        botao.setAttribute('aria-pressed', botao.dataset.tool === ferramenta);
    }
    el('mod').setAttribute('aria-pressed', editado && !duplo);
    el('duplo').setAttribute('aria-pressed', duplo); el('painelRef').hidden = !duplo; el('tag').textContent = editado ? 'Editado' : 'Referência';
    el('ref').setAttribute('aria-pressed', !editado);
    if (selecao !== null) {
        const h = (editado ? b : a).agua[selecao];
        el('pos').textContent = 'Célula ' + (selecao % COLUNAS + 1) + ', ' + (Math.floor(selecao / COLUNAS) + 1) + ' · ' + formato(h) + ' mm de água';
    } else el('pos').textContent = naRua ? 'Arraste para olhar em 360° · toque na seta do asfalto para avançar' : 'Arraste para girar · role para aproximar';
}
function zerar() {
    invalidarBusca();
    cancelAnimationFrame(quadro);
    ativo = false; ultimo = 0; tempoOndas = 0; ultimoFrame = 0; a = novo(); b = novo(); atualizar();
}
function animar(t) {
    if (!ativo) return;
    if (ultimoFrame) tempoOndas += Math.min(.1, (t - ultimoFrame) / 1000);
    ultimoFrame = t;
    if (t - ultimo >= 140) {
        for (let k = 0; k < 2; k++) {
            avancar(a, +el('rain').value, referencia, 0);
            avancar(b, +el('rain').value, bairro, 5 * Number(el('cap').value));
        }
        ultimo = t;
        if (a.passo === PASSOS) { ativo = false; el('info').textContent = 'Chuva concluída. Alterne os mapas para comparar a distribuição da água.'; }
        atualizar(); ultimaImagem = t;
    } else if (t - ultimaImagem >= 33) { desenhar(); ultimaImagem = t; }
    if (ativo) quadro = requestAnimationFrame(animar);
}
el('run').onclick = () => {
    if (a.passo === PASSOS) zerar();
    ativo = !ativo; ultimoFrame = 0;
    if (ativo) quadro = requestAnimationFrame(animar); else cancelAnimationFrame(quadro);
    atualizar();
};
function snapshot() { return { altura: bairro.altura.slice(), bueiros: new Set(bairro.bueiros) }; }
function registrar(anterior) { historico.push(anterior); if (historico.length > 64) historico.shift(); }
function aplicar(i) {
    if (i === null) return;
    selecao = i;
    const alvo = editado ? bairro : referencia;
    if (!editado || ferramenta === 'ver') {
        el('info').textContent = (predio[i] ? 'Quadra edificada' : alvo.bueiros.has(i) ? 'Bueiro instalado' : 'Área livre') + ' · cota relativa ' + formato(alvo.altura[i]) + ' mm.';
        atualizar(); return;
    }
    if (predio[i]) { el('info').textContent = 'Selecione uma rua ou área livre. A quadra edificada bloqueia o fluxo.'; atualizar(); return; }
    const anterior = snapshot();
    if (!alterar(bairro, ferramenta, i)) { el('info').textContent = ferramenta === 'instalar' ? 'Já existe um bueiro aqui.' : ferramenta === 'retirar' ? 'Não há bueiro nessa célula.' : 'O terreno atingiu o limite de edição.'; atualizar(); return; }
    registrar(anterior);
    el('info').textContent = (ferramenta === 'instalar' ? 'Bueiro adicionado.' : ferramenta === 'retirar' ? 'Bueiro removido.' : 'Relevo alterado.') + ' Total de bueiros: ' + bairro.bueiros.size + '.';
    zerar();
}
for (const b of el('tools').querySelectorAll('button')) b.onclick = () => {
    ferramenta = b.dataset.tool;
    el('info').textContent = ({ ver: 'Toque no solo para ler a cota e a lâmina de água.', instalar: 'Toque em uma célula livre para instalar um bueiro.', retirar: 'Toque no bueiro laranja para retirá-lo.', elevar: 'Cada clique eleva a região em até 20 mm.', baixar: 'Cada clique rebaixa a região em até 20 mm.' })[ferramenta];
    atualizar();
};
el('undo').onclick = () => { if (!historico.length) return; bairro = historico.pop(); el('info').textContent = 'Última edição desfeita.'; zerar(); };
el('original').onclick = () => { registrar(snapshot()); bairro = bairroNovo(true); editado = true; selecao = null; el('info').textContent = 'Bairro restaurado com um bueiro na baixada.'; zerar(); };
el('reset').onclick = () => { el('info').textContent = 'Tempo zerado. Suas edições foram preservadas.'; zerar(); };
for (const id of ['rain', 'cap']) el(id).oninput = () => { el('info').textContent = 'Parâmetro atualizado. Inicie a chuva para comparar.'; zerar(); };
function exibir(mod, lado = false) { duplo = lado; el('painelRef').hidden = !lado; editado = mod; selecao = null; if (!mod) ferramenta = 'ver'; el('info').textContent = mod ? 'Editando o cenário de intervenção.' : 'Visualizando a referência com relevo original e sem bueiros.'; atualizar(); }
el('ref').onclick = () => exibir(false); el('mod').onclick = () => exibir(true);
el('duplo').onclick = () => exibir(true, true);
function focalizar(i) {
    if (i === null) return;
    cena.cx = i % COLUNAS + .5; cena.cy = Math.floor(i / COLUNAS) + .5;
}
function zoom(f) { cena.zoom = Math.min(10, Math.max(.65, cena.zoom * f)); desenhar(); }
el('focar').onclick = () => {
    if (selecao === null) selecao = [...bairro.bueiros][0] ?? 996;
    focalizar(selecao); cena.zoom = Math.max(4, cena.zoom); atualizar();
};
el('in').onclick = () => zoom(1.2); el('out').onclick = () => zoom(1 / 1.2);
el('left').onclick = () => { cena.ang -= Math.PI / 8; desenhar(); };
el('right').onclick = () => { cena.ang += Math.PI / 8; desenhar(); };
el('top').onclick = () => { cena.ang = 0; cena.inclinacao = Math.PI / 2; desenhar(); };
el('home').onclick = () => { cena.centrar(); desenhar(); };
function navegar(tela, vista, auxiliar) {
    const toques = new Map(); let gesto = null, distancia = 0;
    const ponto = e => { const r = tela.getBoundingClientRect(); return vista.selecionar(e.clientX - r.left, e.clientY - r.top); };
    tela.addEventListener('wheel', e => {
        if (naRua) return; e.preventDefault(); const i = ponto(e); if (i !== null && e.deltaY < 0) focalizar(i);
        zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2);
    }, { passive: false });
    const separar = () => { const [p, q] = [...toques.values()]; return Math.hypot(p.x - q.x, p.y - q.y); };
    tela.onpointerdown = e => {
        if (!pronto) return;
        if (toques.size >= (naRua ? 1 : 2)) return;
        tela.setPointerCapture(e.pointerId); tela.focus();
        toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (toques.size === 2) {
            distancia = separar(); gesto = null;
            const [p, q] = [...toques.values()];
            const i = ponto({ clientX: (p.x + q.x) / 2, clientY: (p.y + q.y) / 2 }); focalizar(i); return;
        }
        gesto = { x: e.clientX, y: e.clientY, ang: cena.ang, tilt: cena.inclinacao, yaw: pessoa.yaw, pitch: pessoa.pitch, arrastou: false };
    };
    tela.onpointermove = e => {
        if (!toques.has(e.pointerId)) return;
        toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (toques.size === 2) {
            const d = separar(); if (distancia > 1 && d > 1) zoom(d / distancia); distancia = d; return;
        }
        if (!gesto) return;
        const dx = e.clientX - gesto.x, dy = e.clientY - gesto.y;
        if (Math.hypot(dx, dy) > 5) gesto.arrastou = true;
        if (gesto.arrastou) {
            if (naRua) { pessoa.yaw = gesto.yaw + dx * .006; pessoa.pitch = limitar(gesto.pitch + dy * .005, -.99, .7); desenhar(); return; }
            cena.ang = gesto.ang + dx * .008; cena.inclinacao = Math.max(.25, Math.min(Math.PI / 2, gesto.tilt + dy * .008)); desenhar();
        }
    };
    tela.onpointerup = e => {
        if (!toques.delete(e.pointerId)) return;
        if (gesto && !gesto.arrastou) {
            const i = ponto(e);
            if (auxiliar) { selecao = i; el('info').textContent = 'A referência usa o relevo original. Faça as edições no mapa Editado.'; atualizar(); }
            else aplicar(i);
        }
        gesto = null;
    };
    tela.onpointercancel = e => { toques.delete(e.pointerId); gesto = null; };
}
navegar(mapa, cena, false); navegar(el('refMap'), outraCena, true);
mapa.onkeydown = e => {
    if (naRua) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) return;
    e.preventDefault(); if (selecao === null) selecao = 996;
    const x = selecao % COLUNAS, y = Math.floor(selecao / COLUNAS);
    if (e.key === 'Enter') { aplicar(selecao); return; }
    selecao = Math.max(0, Math.min(LINHAS - 1, y + (e.key === 'ArrowDown') - (e.key === 'ArrowUp'))) * COLUNAS +
        Math.max(0, Math.min(COLUNAS - 1, x + (e.key === 'ArrowRight') - (e.key === 'ArrowLeft')));
    atualizar();
};
function invalidarBusca() {
    versaoBusca++; sugerida = null; el('usar').hidden = true; el('cancelar').hidden = true;
    el('analisar').disabled = false; el('analise').textContent = 'A busca considera os bueiros já instalados.';
}
el('cancelar').onclick = () => { invalidarBusca(); el('analise').textContent = 'Busca cancelada.'; };
el('alcance').onchange = invalidarBusca; el('criterio').onchange = invalidarBusca;
el('analisar').onclick = async () => {
    invalidarBusca(); const v = versaoBusca, objetivo = el('criterio').value;
    const vigente = () => v === versaoBusca;
    el('analisar').disabled = true; el('cancelar').hidden = false;
    el('analise').textContent = 'Calculando o cenário atual…';
    await new Promise(resolve => setTimeout(resolve, 10));
    if (!vigente()) return;
    const res = await buscarPosicao(snapshot(), +el('rain').value, +el('cap').value, objetivo,
        el('alcance').value === 'todas', vigente, (k, n) => { if (vigente()) el('analise').textContent = 'Testando posições: ' + k + ' de ' + n + '.'; });
    if (!res || !vigente()) return;
    el('cancelar').hidden = true; el('analisar').disabled = false;
    if (!res.melhor) { el('analise').textContent = 'Nenhuma célula livre para um novo bueiro.'; return; }
    sugerida = res.melhor.i; modoRua(false); exibir(true, duplo); selecao = sugerida; focalizar(selecao); cena.zoom = Math.max(2.6, cena.zoom);
    const unidade = objetivo === 'pico' ? ' mm' : ' m²', nome = objetivo === 'pico' ? 'Pico' : 'Área alagada';
    const coordenada = (sugerida % COLUNAS + 1) + ', ' + (Math.floor(sugerida / COLUNAS) + 1);
    el('analise').textContent = 'Melhor entre ' + res.n + ' posições: célula (' + coordenada + '), marcada em amarelo. ' + nome +
        ' sem o novo bueiro: ' + formato(res.base[objetivo]) + unidade + '; com ele: ' + formato(res.melhor.m[objetivo]) + unidade + '.';
    el('usar').hidden = false; atualizar();
};
el('usar').onclick = () => {
    if (sugerida === null) return;
    const i = sugerida; exibir(true, duplo); ferramenta = 'instalar'; aplicar(i);
};
window.addEventListener('resize', desenhar);
el('info').textContent = 'O cenário editado começa com um bueiro na baixada, marcado em laranja.';
try { cena.iniciar(); pronto = true; modoRua(true); }
catch (e) { el('info').textContent = 'Falha ao abrir a cena 3D. ' + e.message; el('run').disabled = true; el('configuracao').hidden = false; }
