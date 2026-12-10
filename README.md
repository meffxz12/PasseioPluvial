# Passeio Pluvial

Simulador de drenagem urbana em um bairro fictício com doze prédios. O projeto permite visualizar o escoamento da água da chuva, acompanhar pontos de alagamento e testar diferentes posições para instalação de bueiros.

## Como executar

1. Mantenha todos os arquivos do projeto na mesma pasta.
2. Abra o arquivo `index.html` em um navegador.
3. O projeto funciona offline e requer suporte a WebGL.

## Funcionalidades

- **Simulação de chuva:** inicia e acompanha o escoamento da água pelo bairro.
- **Modo Maquete:** permite visualizar o bairro de uma perspectiva geral.
- **Modo Passeio:** permite caminhar pelas ruas utilizando as teclas W, A, S e D, as setas do teclado ou o direcional na tela.
- **Câmera:** permite movimentar e girar a visualização do cenário.
- **Visualização lado a lado:** compara o bairro original com a versão modificada, mantendo as câmeras e o relógio sincronizados.
- **Edição do bairro:** permite instalar e retirar bueiros, além de elevar ou baixar partes do terreno.
- **Desfazer alterações:** permite reverter modificações realizadas no cenário.
- **Busca de posição para bueiros:** procura locais adequados para instalação, considerando a área alagada ou a profundidade máxima da água.
- **Aplicação de sugestões:** permite aplicar ao bairro a posição encontrada pela busca.

## Organização dos arquivos

- `index.html`: estrutura principal da aplicação e organização dos elementos da interface.
- `estilo.css`: estilos visuais, layout e adaptação da interface.
- `interface.js`: integração dos componentes, controles e interações do usuário.
- `cidade.js`: construção do cenário, incluindo prédios, ruas, árvores, veículos e elementos da cidade.
- `simulacao-chuva-escoamento.js`: modelo de chuva, escoamento da água e alterações no terreno.
- `render.js`: renderização gráfica em WebGL, câmeras, sombras e efeitos visuais.
- `busca-posicao-bueiro.js`: busca e análise de posições para instalação de bueiros.
- `passeio.js`: controles de caminhada, pontos de navegação e verificação de caminhos livres.
- `testes-simulacao-pluvial.cjs`: testes automatizados da simulação.

## Funcionamento da simulação

O bairro é dividido em células de 1 m². A simulação utiliza intervalos de 5 segundos e representa até 15 minutos de chuva simulada.

A capacidade de drenagem dos bueiros é considerada no cálculo do escoamento, permitindo observar como diferentes posições de instalação podem influenciar o comportamento da água.

A área alagada considera regiões com profundidade de água superior a 10 mm.

## Busca de posições para bueiros

A ferramenta permite procurar posições para instalação de bueiros com base em dois critérios:

- **Menor área alagada:** busca reduzir a extensão das regiões inundadas.
- **Menor profundidade máxima:** busca reduzir o ponto de maior acúmulo de água.

A busca rápida avalia até 16 possibilidades, enquanto a busca completa analisa todas as posições livres disponíveis.

## Testes

Para executar os testes automatizados, utilize:


node testes-simulacao-pluvial.cjs


## Limitações do modelo

A simulação utiliza um modelo simplificado de drenagem urbana. Não considera rede subterrânea de tubulações, infiltração no solo ou contribuição de água proveniente dos telhados.

As métricas apresentadas representam os resultados do modelo simulado e não substituem estudos técnicos de drenagem urbana.