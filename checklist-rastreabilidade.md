# Checklist da entrega

| Nº | Requisito | Caso | Script |
|---:|---|---|---|
| 1 | USE | UC01 | [01-setup-e-escrita.js](scripts/01-setup-e-escrita.js) |
| 2 | FIND | UC12 | [02-consultas-selecao.js](scripts/02-consultas-selecao.js) |
| 3 | SIZE | UC16 | [02-consultas-selecao.js](scripts/02-consultas-selecao.js) |
| 4 | AGGREGATE | UC23 | [04-agregacoes-lookup.js](scripts/04-agregacoes-lookup.js) |
| 5 | MATCH | UC23 | [04-agregacoes-lookup.js](scripts/04-agregacoes-lookup.js) |
| 6 | PROJECT | UC25 | [04-agregacoes-lookup.js](scripts/04-agregacoes-lookup.js) |
| 7 | GTE | UC12 | [02-consultas-selecao.js](scripts/02-consultas-selecao.js) |
| 8 | GROUP | UC23 | [04-agregacoes-lookup.js](scripts/04-agregacoes-lookup.js) |
| 9 | SUM | UC23 | [04-agregacoes-lookup.js](scripts/04-agregacoes-lookup.js) |
| 10 | COUNTDOCUMENTS | UC14 | [02-consultas-selecao.js](scripts/02-consultas-selecao.js) |
| 11 | MAX | UC24 | [04-agregacoes-lookup.js](scripts/04-agregacoes-lookup.js) |
| 12 | AVG | UC23 | [04-agregacoes-lookup.js](scripts/04-agregacoes-lookup.js) |
| 13 | EXISTS | UC15 | [02-consultas-selecao.js](scripts/02-consultas-selecao.js) |
| 14 | SORT | UC12 | [02-consultas-selecao.js](scripts/02-consultas-selecao.js) |
| 15 | LIMIT | UC13 | [02-consultas-selecao.js](scripts/02-consultas-selecao.js) |
| 16 | EXPR | UC19 | [03-busca-filtros-expressoes.js](scripts/03-busca-filtros-expressoes.js) |
| 17 | FUNCTION | UC22 | [03-busca-filtros-expressoes.js](scripts/03-busca-filtros-expressoes.js) |
| 18 | PRETTY | UC12 | [02-consultas-selecao.js](scripts/02-consultas-selecao.js) |
| 19 | ALL | UC17 | [02-consultas-selecao.js](scripts/02-consultas-selecao.js) |
| 20 | SET | UC04 | [01-setup-e-escrita.js](scripts/01-setup-e-escrita.js) |
| 21 | TEXT | UC18 | [03-busca-filtros-expressoes.js](scripts/03-busca-filtros-expressoes.js) |
| 22 | SEARCH | UC18 | [03-busca-filtros-expressoes.js](scripts/03-busca-filtros-expressoes.js) |
| 23 | FILTER | UC20 | [03-busca-filtros-expressoes.js](scripts/03-busca-filtros-expressoes.js) |
| 24 | UPDATEONE/UPDATEMANY | UC04 e UC05 | [01-setup-e-escrita.js](scripts/01-setup-e-escrita.js) |
| 25 | INSERTONE | UC02 | [01-setup-e-escrita.js](scripts/01-setup-e-escrita.js) |
| 26 | RENAMECOLLECTION | UC09 | [01-setup-e-escrita.js](scripts/01-setup-e-escrita.js) |
| 27 | COND | UC21 | [03-busca-filtros-expressoes.js](scripts/03-busca-filtros-expressoes.js) |
| 28 | LOOKUP | UC25 | [04-agregacoes-lookup.js](scripts/04-agregacoes-lookup.js) |
| 29 | FINDONE | UC11 | [02-consultas-selecao.js](scripts/02-consultas-selecao.js) |
| 30 | ADDTOSET | UC06 | [01-setup-e-escrita.js](scripts/01-setup-e-escrita.js) |

USE corresponde a `getSiblingDB` em arquivo mongosh. SEARCH usa o argumento `$search` de `$text` no índice textual da coleção. UC10 demonstra também remoção com `deleteOne` e `deleteMany`.

[Saída da execução integrada](outputs/entrega-final.txt)
