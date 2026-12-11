@'
# PasseioPluvial

Simulador tridimensional de planejamento da drenagem urbana e mitigação de alagamentos, desenvolvido como projeto prático da disciplina de Computação Gráfica do curso de Engenharia da Computação do Instituto Federal do Maranhão (IFMA) — Campus Santa Inês.

## Sobre o projeto

O PasseioPluvial permite simular o comportamento da água da chuva em um ambiente urbano tridimensional, analisar regiões de alagamento e avaliar diferentes alternativas de infraestrutura de drenagem.

A proposta é motivada pelos impactos das chuvas intensas em áreas urbanas brasileiras, incluindo os eventos ocorridos no Rio Grande do Sul em 2024.

O sistema possui finalidade acadêmica e didática, possibilitando a análise comparativa de cenários e intervenções urbanas.

## Objetivos

- Representar um ambiente urbano tridimensional interativo.
- Simular a precipitação e o escoamento superficial da água.
- Identificar regiões com maior concentração de alagamentos.
- Estimar a quantidade e a capacidade de drenagem dos bueiros.
- Avaliar diferentes distribuições da infraestrutura de drenagem.
- Aplicar conceitos de Computação Gráfica em um problema urbano.

## Funcionalidades

### Ambiente tridimensional

- Bairro urbano de 84 x 60 metros.
- Ruas, calçadas, casas, prédios, veículos e vegetação.
- Visualização aérea e navegação em primeira pessoa.
- Controle de câmera, rotação e aproximação.
- Detecção de colisões durante a navegação.
- Renderização dinâmica da água, iluminação e efeitos de chuva.

### Simulação pluvial

- Configuração da precipitação acumulada em milímetros.
- Definição da duração e da intensidade média da chuva.
- Simulação do escoamento superficial.
- Alteração das características do relevo.
- Contribuição simplificada da água proveniente dos telhados.
- Coeficientes diferenciados de escoamento superficial.
- Escoamento após o encerramento da chuva.

### Planejamento da drenagem

- Instalação e remoção de bueiros.
- Instalação em posições adequadas junto às sarjetas.
- Diferentes tamanhos e capacidades de drenagem.
- Configuração individual da vazão e da obstrução.
- Representação visual dos bueiros conforme suas dimensões.
- Estimativa da quantidade necessária de bueiros.
- Distribuição automática dos dispositivos de drenagem.
- Avaliação da capacidade da infraestrutura existente.
- Limite simplificado da capacidade da rede de drenagem.

### Análise dos resultados

- Comparação simultânea entre cenários.
- Área atingida pelo alagamento.
- Profundidade máxima da água.
- Volume de água drenado.
- Avaliação das metas de drenagem.
- Identificação de regiões críticas.

## Tecnologias utilizadas

- HTML5
- CSS3
- JavaScript
- WebGL
- GLSL
- Node.js para execução dos testes automatizados
- Git e GitHub para controle de versão

## Conceitos de Computação Gráfica

O projeto aplica conceitos relacionados à construção e visualização de ambientes tridimensionais, incluindo:

- Modelagem geométrica.
- Vetores e coordenadas tridimensionais.
- Transformações geométricas.
- Projeções e sistemas de câmera.
- Pipeline gráfico.
- Vertex shaders e fragment shaders.
- Iluminação, materiais e reflexos.
- Renderização de superfícies dinâmicas.
- Detecção de colisões.
- Animação e interação em tempo real.

## Funcionamento da simulação

O ambiente urbano é discretizado em uma malha de células de 1 m². Cada célula possui informações relacionadas à elevação do terreno e à quantidade de água acumulada.

A precipitação adiciona água ao modelo, enquanto o escoamento ocorre entre células vizinhas conforme as diferenças de nível.

Os dispositivos de drenagem removem água de acordo com suas capacidades, condições de obstrução e disponibilidade local de água.

O dimensionamento utiliza estimativas de escoamento e uma estratégia heurística de distribuição dos bueiros, permitindo avaliar alternativas de intervenção.

As principais unidades utilizadas são:

- Precipitação: mm.
- Intensidade da chuva: mm/h.
- Profundidade da água: mm ou cm.
- Área: m².
- Volume: litros ou m³.
- Vazão: L/s.

## Organização dos arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| index.html | Estrutura principal da aplicação |
| estilo.css | Estilização e organização visual |
| interface.js | Controles, interação e integração dos módulos |
| cidade.js | Modelagem geométrica do ambiente urbano |
| render.js | Renderização gráfica, câmeras e efeitos visuais |
| passeio.js | Navegação e movimentação pelo ambiente |
| simulacao-chuva-escoamento.js | Modelo de precipitação, escoamento e drenagem |
| busca-posicao-bueiro.js | Dimensionamento e distribuição dos bueiros |
| testes-simulacao-pluvial.cjs | Testes automatizados da simulação e navegação |
| testes-planejamento.cjs | Testes automatizados do planejamento da drenagem |

## Como executar

1. Clone ou baixe o repositório.
2. Mantenha os arquivos do projeto na mesma pasta.
3. Abra o arquivo index.html em um navegador com suporte a WebGL.

A aplicação não necessita de instalação de dependências para sua execução no navegador.

## Controles

- W, A, S e D ou setas direcionais: movimentação.
- Mouse: controle da direção de visualização.
- Controles da interface: alternância de câmera e configuração da simulação.

## Testes automatizados

Com o Node.js instalado, execute na pasta do projeto:


node testes-simulacao-pluvial.cjs
node testes-planejamento.cjs


Os testes verificam aspectos relacionados à simulação, navegação, conservação da água e planejamento da infraestrutura de drenagem.

## Limitações

O PasseioPluvial utiliza um modelo simplificado de escoamento superficial e drenagem urbana.

A aplicação não representa integralmente redes subterrâneas de tubulações, sistemas fluviais, condições meteorológicas reais ou todos os fenômenos hidráulicos envolvidos em eventos extremos.

As dimensões e capacidades dos bueiros são parâmetros didáticos. As recomendações produzidas pelo sistema não constituem projetos executivos de engenharia nem garantem a ausência de alagamentos.

## Trabalhos futuros

- Integração com dados topográficos reais.
- Importação de dados meteorológicos.
- Representação detalhada das redes subterrâneas.
- Aprimoramento dos algoritmos de dimensionamento.
- Validação do modelo com dados de eventos reais.
- Otimização do desempenho gráfico e computacional.

## Equipe

- Maria Eduarda Farias Fernandes
- Ana Alice Barros Taveira
- Paulo Lira Oliveira
- Emilly Pinheiro Oliveira

## Informações acadêmicas

**Instituição:** Instituto Federal do Maranhão — Campus Santa Inês

**Curso:** Engenharia da Computação

**Disciplina:** Computação Gráfica

**Ano:** 2026

Projeto desenvolvido para a avaliação P3.
'@ | Set-Content -Path README.md -Encoding UTF8