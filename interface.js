const el = id => document.getElementById(id);
const duracaoChuva = el('duracaoChuva');
const fimEvento=()=>PASSOS+Number(el('posChuva').value)*12;
function relogioPluvial(seg) { return [Math.floor(seg / 60), seg % 60].map(v => String(v).padStart(2,'0')).join(':'); }

const mapa = el('map'), cena = new Cena(mapa);
const referencia = bairroNovo();
let bairro = bairroNovo(true), a = novo(), b = novo(), editado = true, ativo = false;
let ferramenta = 'ver', selecao = null, historico = [], ultimo = 0, quadro = 0;
const formato = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const outraCena = new Cena(el('refMap'));
let duplo = false, versaoBusca = 0, sugerida = null, planoSugerido = null;
cena.zoom = 1.0;
const inicioPessoa = { x: 22, y: 21, yaw: .12, pitch: -.11 };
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
    const { x, y, yaw, pitch } = pessoa, olho = 1.64 + solo.altura[Math.floor(y) * COLUNAS + Math.floor(x)] * .001;
    const escala = Math.max(1.05, 1.05 / (w / h)) * h / 2;
    botoesDestino.forEach((btn, j) => {
        btn.hidden = true; btn.destino = null; if (!alvos[j]) return;
        const { q, dist } = alvos[j], dx = q.x - x, dy = q.y - y;
        const dz = solo.altura[Math.floor(q.y) * COLUNAS + Math.floor(q.x)] * .001 + .08 - olho;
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
    cena.desenhar(editado ? bairro : referencia, editado ? b : a, selecao, naRua ? pessoa : null, ativo && a.passo<PASSOS, tempoOndas);
    if (duplo) {
        for (const k of ['cx', 'cy', 'ang', 'inclinacao', 'zoom']) outraCena[k] = cena[k];
        outraCena.desenhar(referencia, a, selecao, naRua ? pessoa : null, ativo && a.passo<PASSOS, tempoOndas);
    }
    mostrarSetas();
    el('escala').textContent = formato(cena.zoom) + '×';
}
function atualizar() {
    desenhar();
    el('run').textContent = ativo ? 'Ⅱ Pausar' : a.passo === fimEvento() ? '↻ Repetir chuva' : a.passo ? '▶ Continuar' : '▶ Iniciar chuva';
    el('rate').textContent = formato(+el('rain').value) + ' mm/h';
    const q=+el('rain').value*areaEfetiva/3600;
    const efetiva=[...bairro.bueiros].reduce((t,i)=>{const d=dadosBueiro(bairro,i);return t+d.q*(1-d.ob/100);},0);
    el('estimativa').textContent='Vazão média afluente: '+formato(q)+' L/s · mínimo teórico: '+Math.ceil(q/+el('cap').value)+' do tipo escolhido. Instalados: '+bairro.bueiros.size+' · capacidade efetiva nominal: '+formato(Math.min(efetiva,bairro.rede))+' L/s.';
    el('editarBueiro').disabled=!editado||!bairro.bueiros.has(selecao);
    el('capacity').textContent = el('cap').value + ' L/s';
    const seg = a.passo * 5;
    el('clock').textContent = relogioPluvial(seg) + ' / ' + relogioPluvial(fimEvento() * 5);
    el('metrics').innerHTML = [[a, 'Referência'], [b, 'Editado']].map(([s, nome]) => {
        const m = medidas(s);
        return '<tr><td>' + nome + '</td><td>' + formato(s.areaEvento) + ' m²</td><td>' + formato(s.picoEvento/10) + ' cm</td><td>' + formato(s.drenado) + ' L</td></tr>';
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
        el('pos').textContent = 'Célula ' + (selecao % COLUNAS + 1) + ', ' + (Math.floor(selecao / COLUNAS) + 1) + ' · ' + formato(h/10) + ' cm de água';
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
        for (let k = 0; k < Math.min(32, Math.max(2, Math.ceil(PASSOS / 90))) && a.passo < fimEvento(); k++) {
            const intensidade=a.passo<PASSOS?+el('rain').value:0;
            avancar(a, intensidade, referencia, 0, fimEvento());
            avancar(b, intensidade, bairro, 5 * Number(el('cap').value), fimEvento());
        }
        ultimo = t;
        if (a.passo === fimEvento()) { ativo = false; el('info').textContent = 'Chuva concluída. Alterne os mapas para comparar a distribuição da água.'; }
        atualizar(); ultimaImagem = t;
    } else if (t - ultimaImagem >= 33) { desenhar(); ultimaImagem = t; }
    if (ativo) quadro = requestAnimationFrame(animar);
}
el('run').onclick = () => {
    if(el('analisar').disabled)invalidarBusca();
    if (a.passo === fimEvento()) zerar();
    ativo = !ativo; ultimoFrame = 0;
    if (ativo) quadro = requestAnimationFrame(animar); else cancelAnimationFrame(quadro);
    atualizar();
};
function snapshot() { return { altura: bairro.altura.slice(), bueiros: new Set(bairro.bueiros), config: new Map(bairro.config), rede:bairro.rede }; }
function registrar(anterior) { historico.push(anterior); if (historico.length > 64) historico.shift(); }
function aplicar(i) {
    if (i === null) return;
    if(editado && ferramenta==='instalar') {if(predio[i]||quadra(i%COLUNAS+.5,Math.floor(i/COLUNAS)+.5)){el('info').textContent='Escolha o asfalto junto à calçada.';return;}i=aproximarSarjeta(bairro,i,+el('cap').value);if(i===null){el('info').textContent='Escolha uma sarjeta livre próxima ao meio-fio.';return;}}
    if(editado && (ferramenta==='ver'||ferramenta==='retirar')){for(const j of bairro.bueiros)if(dadosBueiro(bairro,j).q>60&&segundoBueiro(j)===i){i=j;break;}}
    selecao = i;
    const alvo = editado ? bairro : referencia;
    if (!editado || ferramenta === 'ver') {
        el('info').textContent = (predio[i] ? 'Quadra edificada' : alvo.bueiros.has(i) ? 'Bueiro instalado' : 'Área livre') + ' · cota relativa ' + formato(alvo.altura[i]) + ' mm.';
        if(editado&&bairro.bueiros.has(i)){const d=dadosBueiro(bairro,i);el('cap').value=String(d.q);el('obstrucao').value=d.ob;invalidarBusca();}
        atualizar(); return;
    }
    if (predio[i]) { el('info').textContent = 'Selecione uma rua ou área livre. A quadra edificada bloqueia o fluxo.'; atualizar(); return; }
    const anterior = snapshot();
    if (!(ferramenta==='instalar'?configurarBueiro(bairro,i,+el('cap').value,+el('obstrucao').value):alterar(bairro, ferramenta, i))) { el('info').textContent = ferramenta === 'instalar' ? 'Já existe um bueiro aqui.' : ferramenta === 'retirar' ? 'Não há bueiro nessa célula.' : 'O terreno atingiu o limite de edição.'; atualizar(); return; }
    registrar(anterior);
    el('info').textContent = (ferramenta === 'instalar' ? 'Bueiro adicionado.' : ferramenta === 'retirar' ? 'Bueiro removido.' : 'Relevo alterado.') + ' Total de bueiros: ' + bairro.bueiros.size + '.';
    zerar();
}
for (const b of el('tools').querySelectorAll('button')) b.onclick = () => {
    ferramenta = b.dataset.tool;
    el('info').textContent = ({ ver: 'Toque no solo para ler a cota e a lâmina de água.', instalar: 'Toque próximo ao meio-fio para instalar um bueiro.', retirar: 'Toque no bueiro laranja para retirá-lo.', elevar: 'Cada clique eleva a região em até 20 mm.', baixar: 'Cada clique rebaixa a região em até 20 mm.' })[ferramenta];
    atualizar();
};
el('undo').onclick = () => { if (!historico.length) return; bairro = historico.pop(); el('rede').value=bairro.rede; el('info').textContent = 'Última edição desfeita.'; zerar(); };
el('original').onclick = () => { registrar(snapshot()); bairro = bairroNovo(true); configurarBueiro(bairro,BUEIRO_INICIAL,30); bairro.rede=+el('rede').value; editado = true; selecao = null; el('info').textContent = 'Bairro restaurado com um bueiro na baixada.'; zerar(); };
el('reset').onclick = () => { el('info').textContent = 'Tempo zerado. Suas edições foram preservadas.'; zerar(); };
function parametrosChuva(){
 const min=Math.max(5,Math.min(1440,Math.round((+duracaoChuva.value||5)/5)*5));duracaoChuva.value=min;
 const mm=Math.max(0,Math.min(1000,+el('precipitacao').value||0));el('precipitacao').value=mm;
 PASSOS=min*12;el('rain').value=mm*60/min;
 bairro.rede=Math.max(0,+el('rede').value||0);zerar();
}
for(const id of ['precipitacao','duracaoChuva','rede','posChuva'])el(id).onchange=()=>{el('cenarioChuva').value='livre';parametrosChuva();};
el('cenarioChuva').onchange=()=>{const v={forte:[60,60],extremo:[150,120],rs:[213.6,1440]}[el('cenarioChuva').value];if(v){el('precipitacao').value=v[0];duracaoChuva.value=v[1];parametrosChuva();}};
el('cap').onchange=()=>{invalidarBusca();atualizar();};el('obstrucao').onchange=()=>{el('obstrucao').value=Math.max(0,Math.min(100,+el('obstrucao').value||0));invalidarBusca();};
el('editarBueiro').onclick=()=>{if(!editado||!bairro.bueiros.has(selecao))return;const antes=snapshot();if(configurarBueiro(bairro,selecao,+el('cap').value,+el('obstrucao').value)){registrar(antes);zerar();}else el('info').textContent='Sem espaço para esse tamanho na sarjeta.';};
function exibir(mod, lado = false) { duplo = lado; el('painelRef').hidden = !lado; editado = mod; selecao = null; if (!mod) ferramenta = 'ver'; el('info').textContent = mod ? 'Editando o cenário de intervenção.' : 'Visualizando a referência com relevo original e sem bueiros.'; atualizar(); }
el('ref').onclick = () => exibir(false); el('mod').onclick = () => exibir(true);
el('duplo').onclick = () => exibir(true, true);
function focalizar(i) {
    if (i === null) return;
    cena.cx = i % COLUNAS + .5; cena.cy = Math.floor(i / COLUNAS) + .5;
}
function zoom(f) { cena.zoom = Math.min(10, Math.max(.65, cena.zoom * f)); desenhar(); }
el('focar').onclick = () => {
    if (selecao === null) selecao = [...bairro.bueiros][0] ?? BUEIRO_INICIAL;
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
    e.preventDefault(); if (selecao === null) selecao = BUEIRO_INICIAL;
    const x = selecao % COLUNAS, y = Math.floor(selecao / COLUNAS);
    if (e.key === 'Enter') { aplicar(selecao); return; }
    selecao = Math.max(0, Math.min(LINHAS - 1, y + (e.key === 'ArrowDown') - (e.key === 'ArrowUp'))) * COLUNAS +
        Math.max(0, Math.min(COLUNAS - 1, x + (e.key === 'ArrowRight') - (e.key === 'ArrowLeft')));
    atualizar();
};
function invalidarBusca() {
    versaoBusca++; sugerida = null; planoSugerido=null; el('usar').hidden = true; el('cancelar').hidden = true;
    el('analisar').disabled = false; el('analise').textContent = 'O dimensionamento considera os bueiros existentes e testa o pico de todo o evento.';
}
el('cancelar').onclick = () => { invalidarBusca(); el('analise').textContent = 'Busca cancelada.'; };
el('criterio').onchange = invalidarBusca;el('limiteAgua').onchange=invalidarBusca;
el('analisar').onclick = async () => {
    invalidarBusca(); const v=versaoBusca, vigente=()=>v===versaoBusca;
    ativo=false;cancelAnimationFrame(quadro);atualizar();
    el('analisar').disabled=true;el('cancelar').hidden=false;el('analise').textContent='Simulando evento completo…';
    try {
    const objetivo=el('criterio').value,limite=Math.max(0,+el('limiteAgua').value||0)*10;
    const res=await planejarDrenagem(snapshot(),+el('rain').value,+el('cap').value,limite,objetivo,vigente,(r,n)=>{if(vigente())el('analise').textContent='Ensaio '+r+' · '+n+' bueiros…';},fimEvento());
    if(!res||!vigente())return;
    const novos=[...res.bairro.bueiros].filter(i=>!bairro.bueiros.has(i));
    el('analise').textContent=(res.s.picoEvento<=limite?'Limite atendido neste modelo. ':'Limite não atingido nos ensaios. ')+res.bairro.bueiros.size+' bueiros ('+novos.length+' novos) · '+formato(res.capacidade)+' L/s nominal efetivo · pico '+formato(res.inicial.picoEvento/10)+' → '+formato(res.s.picoEvento/10)+' cm · '+res.ensaios+' ensaios.'+(res.vazao>bairro.rede?' Rede insuficiente para a vazão média.':'');
    if(novos.length&&objetivo!=='avaliar'){planoSugerido=res.bairro;sugerida=novos[0];el('usar').hidden=false;}
    }catch(e){if(vigente())el('analise').textContent='Falha no cálculo: '+e.message;}
    finally{if(vigente()){el('analisar').disabled=false;el('cancelar').hidden=true;}}
};
el('usar').onclick=()=>{if(!planoSugerido)return;const plano=planoSugerido,i=sugerida;registrar(snapshot());bairro=plano;exibir(true,duplo);ferramenta='ver';zerar();modoRua(false);selecao=i;focalizar(i);cena.inclinacao=Math.PI/2;cena.zoom=3;atualizar();mapa.scrollIntoView({block:'center',behavior:'smooth'});el('info').textContent='Distribuição aplicada. Inicie a chuva para comparar.';};
window.addEventListener('resize', desenhar);
el('info').textContent = 'O cenário editado começa com um bueiro na baixada, marcado em laranja.';
try { bairro.rede=+el('rede').value; configurarBueiro(bairro,BUEIRO_INICIAL,30); cena.iniciar(); pronto = true; modoRua(false); }
catch (e) { el('info').textContent = 'Falha ao abrir a cena 3D. ' + e.message; el('run').disabled = true; el('configuracao').hidden = false; }

// layout-pluvial-compacto-v1
function mostrarLocalRecomendado() {
    if (sugerida === null) return;
    exibir(true,false); selecao=sugerida;
    modoRua(false);
    focalizar(sugerida);
    cena.inclinacao = Math.PI / 2;
    cena.zoom = Math.max(2.6, Math.min(cena.zoom, 4));
    atualizar();
    mapa.scrollIntoView({block:'center', behavior:'smooth'});
}
(function layoutCompacto() {
    const layout = document.querySelector('.layout');
    const painel = el('configuracao');
    if (!layout || !painel || !mapa) return;
    const filho = node => { while (node && node.parentElement !== layout) node = node.parentElement; return node; };
    const esquerda = filho(mapa), lateral = filho(painel);
    if (!esquerda || !lateral || esquerda === lateral) return;
    layout.classList.add('pluvial-compacto');
    esquerda.classList.add('pluvial-cena');
    lateral.classList.add('pluvial-lateral');
    const estilo = document.createElement('style');
    estilo.textContent = '.pluvial-compacto{align-items:start}.pluvial-lateral{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}.pluvial-cena{min-width:0}.pluvial-resultados{margin-top:12px;min-width:0}.pluvial-resultados summary{cursor:pointer}@media(max-width:850px){.pluvial-lateral{max-height:none!important;overflow:visible}}';
    document.head.appendChild(estilo);
    const altura = () => {
        const area = esquerda.getBoundingClientRect();
        lateral.style.maxHeight = window.innerWidth > 850 && area.height > 0 ? Math.ceil(area.height) + 'px' : '';
    };
    const resultados = el('metrics')?.closest('details');
    if (resultados && !esquerda.contains(resultados) && !lateral.contains(resultados) && !resultados.contains(layout)) {
        resultados.classList.add('pluvial-resultados');
        if (esquerda.tagName !== 'CANVAS') esquerda.appendChild(resultados);
    }
    const ver = document.createElement('button');
    ver.type = 'button'; ver.textContent = 'Ver local recomendado'; ver.hidden = true;
    ver.onclick = mostrarLocalRecomendado;
    el('usar').insertAdjacentElement('beforebegin', ver);
    const sincronizar = () => { ver.hidden = el('usar').hidden; };
    new MutationObserver(sincronizar).observe(el('usar'), {attributes:true,attributeFilter:['hidden']});
    sincronizar();
    new ResizeObserver(altura).observe(esquerda);
    window.addEventListener('resize', altura); altura();
})();
