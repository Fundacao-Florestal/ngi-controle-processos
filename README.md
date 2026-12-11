# Painel de acompanhamento de prazos: controle de processos 2026

Painel do Núcleo de Governança Institucional (NGI) da Fundação Florestal para acompanhar os expedientes de órgãos de controle: vencidos, vencem hoje, vencem em até 5 dias, tempo em cada etapa, fila de validação no NGI e fila de finalização na Diretoria Executiva.

## Dados publicados

`index.html` e `processos.csv` trazem números de processos SEI e assuntos de expedientes de órgãos de controle. As observações internas da planilha não são publicadas: não inclua a coluna de observações ao atualizar.

## Como usar

Abra `index.html` no navegador. A página é autônoma: os dados vão embutidos nela e só o gráfico (biblioteca D3) é carregado da internet.

## Como atualizar (toda sexta-feira)

1. Atualize a aba ORGÃOS DE CONTROLE da planilha CONTROLE DE PROCESSOS - 2026.
2. Gere de novo o `processos.csv` e a página, ou peça a atualização ao Claude.

Colunas do CSV: linha, sei, orgao, gerencia, unidade, assunto, entrada, prazo, final, retorno, nt, validacao, dnt, dval.

## Regras de cálculo

- Data limite = data de entrada + prazo em dias. Atendido = finalização preenchida.
- Etapas: área/nota técnica, validação (NGI), finalização (DE), concluído.
- Os cálculos usam a data do dia em que a página é aberta.

## Atualização automática

Todos os dias, por volta das 18h (horário de Brasília), uma tarefa agendada lê a planilha no SharePoint, roda `tools/build.py` e publica `index.html` e `processos.csv` novos neste repositório.
Para gerar manualmente: `python3 tools/build.py planilha.xlsx .`
