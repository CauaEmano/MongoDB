# Revisão das pendências — carga inicial e escrita

## 1. Resultado

As três pendências da auditoria foram corrigidas e validadas no MongoDB local. A evidência executada está em [01-validacao-escrita.txt](01-validacao-escrita.txt); o cabeçalho identifica instante UTC, banco isolado e SHA256 do setup. O executor é `tests/validar-escrita.ps1`.

| Pendência | Correção | Resultado real |
|---|---|---|
| Atendimentos fora dos dias de trabalho | Gerar a próxima data disponível e validar datas explícitas no fuso da clínica | 22 atendimentos compatíveis; domingo solicitado rejeitado |
| RN10 apenas declarada em texto | Receber triagem aprovada, vinculada, com cobertura de serviços e data anterior ao cadastro; preservar subdocumento mínimo | Nove triagens válidas; sete casos inválidos de triagem rejeitados |
| Ausência de evidências | Executor reproduzível com captura antes/depois e saída persistida | Transcript completo em `01-validacao-escrita.txt` |

## 2. Resultados esperados e observados

- Carga: 8 clientes, 6 profissionais, 12 serviços, 4 pacotes, 22 agendamentos, 12 avaliações e 2 pacotes sazonais.
- Reajuste individual: R$ 900 para R$ 950; snapshot antigo permanece R$ 900.
- Desconto corporal: R$ 150/170/750 para R$ 135/153/675.
- Cancelamento: `agd_018` passa de `agendado` para `cancelado`, com motivo.
- `$addToSet`: nova tentativa da mesma tag encontra um documento e modifica zero.
- Renomeação: dois documentos sazonais idênticos antes/depois; rascunho ausente e quatro pacotes permanentes preservados.
- Agenda corrigida: `agd_004` em 14/09/2026, `agd_011` em 05/10/2026 e `agd_018` em 26/10/2026, todas segundas-feiras.
- 27 testes de comportamento e integridade aprovados, sem falhas.
- Verificações adicionais: reexecução recusada sem modificar documentos/índices; base original preservada.

## 3. Escopo e prontidão

Os sete comandos obrigatórios permanecem executáveis: seleção equivalente a USE, `insertOne`, `updateOne`, `updateMany`, `$set`, `$addToSet` e `renameCollection`. As pendências identificadas na auditoria desta responsabilidade estão resolvidas, com evidências para revisão em Pull Request. A conclusão refere-se ao escopo de carga e escrita, segundo a documentação disponível no repositório; o PDF original da disciplina não está disponível.

Nenhum script dos demais integrantes foi alterado. Não houve commit, push ou abertura de Pull Request. A base original `clinica_estetica` não foi migrada: continua com os dados anteriores. Os resultados corrigidos estão no banco isolado identificado no transcript, mantido para inspeção. A eventual migração do banco original é uma ação separada.
