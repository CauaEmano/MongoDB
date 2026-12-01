# Rastreabilidade — carga inicial e escrita

| Item | Caso de uso | Implementação em `scripts/01-setup-e-escrita.js` |
|---|---|---|
| USE | UC01 | `db.getSiblingDB("clinica_estetica")`, equivalente a `use` |
| INSERTONE | UC02, UC03 | Cliente completo, atendimentos com snapshots e avaliações vinculadas |
| UPDATEONE | UC04, UC07, UC08 | Reajuste individual, cancelamento condicionado e notas calculadas |
| UPDATEMANY | UC05, UC08 | Desconto corporal e inicialização dos indicadores |
| SET | UC04, UC05, UC07, UC08 | Preços, status com motivo e indicadores |
| ADDTOSET | UC06 | Tag `pele_saudavel`, adicionada duas vezes sem duplicação |
| RENAMECOLLECTION | UC09 | `pacotes_rascunho` → `pacotes_sazonais` |
| TEXT | UC01 | Índice ponderado de nome, tags e descrição em português |

UC03 também utiliza `insertMany` na carga das entidades. UC10 remove somente os descartáveis previstos no contrato. Os itens de leitura e agregação pertencem aos scripts `02`, `03` e `04`; esta tabela registra apenas o escopo da carga e escrita.

## Evidências executadas

Objetivos: comprovar carga completa, estados antes/depois dos reajustes e cancelamento, ausência de duplicação por `$addToSet` e preservação dos pacotes publicados por `renameCollection`.

- Setup: `scripts/01-setup-e-escrita.js`.
- Executor: `tests/validar-escrita.ps1`; casos positivos e negativos: `tests/validar-escrita.js`.
- Saída real: [`outputs/01-validacao-escrita.txt`](outputs/01-validacao-escrita.txt).
- Resultado esperado e confirmado: 8 clientes, 6 profissionais, 12 serviços, 4 pacotes, 22 agendamentos, 12 avaliações, 2 pacotes sazonais; 27 testes aprovados, reexecução recusada sem alterações e base original preservada.
- RN10: nove registros explícitos de triagem aprovados; ausência, reprovação, vínculo incorreto, cobertura incompleta e data inválida/posterior são rejeitados.
- Agenda: nenhum atendimento fora dos dias de trabalho; domingo explicitamente solicitado é rejeitado.
