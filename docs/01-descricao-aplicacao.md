# 01 · Descrição Detalhada da Aplicação

**Disciplina:** IF685 – Gerenciamento de Dados e Informação · **Semestre:** 2026.2
**Tema:** Clínica estética, serviços e profissionais especializados
**Banco:** MongoDB (`clinica_estetica`) · **Linguagem:** mongosh / JavaScript

---

## 1. Contexto

A **Clínica Estética** oferece procedimentos faciais, corporais, injetáveis, a laser e de sobrancelhas. Cada procedimento exige **especialidades** específicas (por exemplo, toxina botulínica só pode ser aplicada por profissional habilitado). A clínica precisa controlar:

- quem são seus **clientes** (incluindo alergias e preferências, informações importantes para a segurança do procedimento);
- quais **profissionais** atendem, com quais especialidades e certificações;
- o **catálogo de serviços** e **pacotes promocionais**;
- os **agendamentos** (com vários serviços em um mesmo atendimento, pagamento e status);
- a **satisfação** dos clientes (avaliações).

### Por que MongoDB?

| Característica do domínio | Como o modelo de documentos ajuda |
|---|---|
| Um agendamento reúne vários serviços com preço "congelado" na data | Itens embutidos (`itens[]`) em um único documento |
| Clientes e serviços têm atributos variáveis (alergias, contraindicações, tags) | Arrays e campos opcionais sem migração de schema |
| Busca por termos livres ("acne", "rejuvenescimento") | Índice de texto sobre `servicos` |
| Relatórios gerenciais (receita, ticket médio, ranking) | *Aggregation framework* |

## 2. Objetivos e escopo

**Objetivo geral:** modelar e consultar, com a linguagem do MongoDB, o funcionamento de uma clínica estética, exercitando todos os itens da checklist da disciplina.

**Dentro do escopo:** cadastro de clientes/profissionais/serviços/pacotes, agendamento, pagamento, avaliação e relatórios.
**Fora do escopo:** prontuário clínico detalhado, estoque de insumos, emissão fiscal, autenticação/perfis de acesso, interface gráfica.

## 3. Atores

| Ator | Responsabilidade |
|---|---|
| **Recepcionista** | Cadastra clientes, cria/remarca/cancela agendamentos, registra pagamentos |
| **Profissional** | Consulta sua agenda, conclui atendimentos |
| **Gerente** | Consulta relatórios, gerencia catálogo, pacotes, profissionais e moderação de avaliações |
| **Cliente** | Agenda, paga e avalia atendimentos |

## 4. Regras de negócio

| Código | Regra |
|---|---|
| **RN01** | Todo agendamento pertence a **um cliente** e **um profissional** e contém **um ou mais serviços** (`itens`). |
| **RN02** | O profissional só pode realizar um serviço se `profissionais.especialidades` contiver **todas** as `servicos.especialidades_exigidas` (operador `$all`). |
| **RN03** | Apenas profissionais e serviços com `ativo: true` podem receber novos agendamentos. |
| **RN04** | O preço cobrado de cada item é **copiado** de `servicos.preco_base` no momento do agendamento (*snapshot*); mudanças futuras de preço não alteram agendamentos antigos. |
| **RN05** | `valor_total` = soma de `itens[].preco_cobrado` − desconto do pacote (quando houver `pacote_id`). |
| **RN06** | Estados do agendamento: `agendado → confirmado → concluido`; a partir de `agendado`/`confirmado` pode ir para `cancelado` ou `faltou`. |
| **RN07** | Agendamento `cancelado` **deve** ter `motivo_cancelamento`; nos demais estados o campo **não existe**. |
| **RN08** | Só agendamentos `concluido` podem ser avaliados; uma avaliação por agendamento; `nota` de 1 a 5. |
| **RN09** | `profissionais.nota_media` e `total_avaliacoes` são campos **calculados** a partir de `avaliacoes` e atualizados por rotina administrativa (`updateOne` + `$set`). |
| **RN10** | Serviços com `requer_avaliacao_previa: true` (injetáveis) exigem avaliação antes da aplicação; clientes com alergia listada em `servicos.contraindicacoes` devem ser sinalizados. |
| **RN11** | Cada R$ 10 pagos geram 1 ponto de fidelidade em `clientes.pontos_fidelidade` para agendamentos `concluido` e `pago`. |
| **RN12** | Pacotes têm `validade_dias` e `desconto_percentual`; sazonais nascem em `pacotes_rascunho` e são publicados por renomeação para `pacotes_sazonais`. |

## 5. Modelo de dados (resumo)

Visão completa, com campos, tipos, índices e exemplos em [`02-modelagem-colecoes.md`](02-modelagem-colecoes.md).

| Coleção | Papel | Relacionamentos |
|---|---|---|
| `clientes` | Quem consome os serviços | referenciado por `agendamentos`, `avaliacoes` |
| `profissionais` | Quem executa | referenciado por `agendamentos`, `avaliacoes` |
| `servicos` | Catálogo | referenciado por `pacotes.servicos_ids`; copiado (snapshot) em `agendamentos.itens` |
| `pacotes` | Combos promocionais | referencia `servicos` |
| `agendamentos` | Evento central | referencia `clientes`, `profissionais`, `pacotes`; embute `itens` e `pagamento` |
| `avaliacoes` | Feedback | referencia `agendamentos`, `clientes`, `profissionais` |

## 6. Casos de uso

Cada caso de uso é implementado por pelo menos uma consulta nos scripts, comentada com `[UCnn]` (ver convenções). A coluna **Checklist** indica os itens da disciplina exercitados.

### 6.1 Escrita (script `01-setup-e-escrita.js`)

| UC | Ator | Descrição | Operação | Checklist |
|---|---|---|---|---|
| UC01 | Sistema | Selecionar o banco e criar índices (incluindo o de texto) | `use clinica_estetica`, `createIndex` | USE, TEXT |
| UC02 | Recepcionista | Cadastrar um novo cliente | `insertOne` | INSERTONE |
| UC03 | Gerente | Cadastrar o catálogo, profissionais e demais dados iniciais | `insertMany` (seed) | — |
| UC04 | Gerente | Reajustar preço de um serviço | `updateOne` + `$set` | UPDATEONE, SET |
| UC05 | Gerente | Aplicar reajuste/desconto em toda uma categoria | `updateMany` + `$set`/`$mul` | UPDATEMANY, SET |
| UC06 | Gerente | Adicionar uma tag a um serviço / um serviço a um pacote sem duplicar | `updateOne` + `$addToSet` | ADDTOSET |
| UC07 | Recepcionista | Cancelar um agendamento com motivo | `updateOne` + `$set` | UPDATEONE, SET |
| UC08 | Gerente | Atualizar `nota_media` dos profissionais | `updateMany` + `$set` | UPDATEMANY, SET |
| UC09 | Gerente | Publicar pacotes sazonais aprovados (`pacotes_rascunho` → `pacotes_sazonais`) | `renameCollection` | RENAMECOLLECTION |
| UC10 | Gerente | Remover avaliação indevida e cliente de teste | `deleteOne` / `deleteMany` | — |

### 6.2 Seleção e projeção (script `02-consultas-selecao.js`)

| UC | Ator | Descrição | Operação | Checklist |
|---|---|---|---|---|
| UC11 | Recepcionista | Buscar um cliente pelo CPF/e-mail | `findOne` | FINDONE |
| UC12 | Gerente | Listar serviços caros (≥ R$ 500), só nome, categoria e preço, do mais caro ao mais barato | `find` com projeção, `sort` | FIND, GTE, PROJECT, SORT, PRETTY |
| UC13 | Gerente | Top 5 serviços mais caros | `find().sort().limit()` | SORT, LIMIT |
| UC14 | Gerente | Quantos agendamentos foram concluídos | `countDocuments` | COUNTDOCUMENTS |
| UC15 | Recepcionista | Clientes indicados por outro cliente (campo opcional) | `$exists: true` | EXISTS |
| UC16 | Recepcionista | Clientes com exatamente 2 alergias | `$size` | SIZE |
| UC17 | Gerente | Profissionais que possuem **todas** as especialidades informadas | `$all` | ALL |

### 6.3 Busca, filtros e expressões (script `03-busca-filtros-expressoes.js`)

| UC | Ator | Descrição | Operação | Checklist |
|---|---|---|---|---|
| UC18 | Cliente | Buscar serviços por termo livre (ex.: "acne", "colágeno") | `$text` / `$search` | TEXT, SEARCH |
| UC19 | Gerente | Agendamentos em que o valor pago difere do total | `$expr` comparando `pagamento.valor_pago` e `valor_total` | EXPR |
| UC20 | Recepcionista | Em cada agendamento, listar só os itens injetáveis | `$filter` em projeção | FILTER |
| UC21 | Gerente | Classificar o ticket do atendimento (baixo/médio/alto) | `$cond` | COND |
| UC22 | Gerente | Formatar CPF / gerar rótulo textual com lógica própria | `$function` | FUNCTION |

### 6.4 Agregações e junções (script `04-agregacoes-lookup.js`)

| UC | Ator | Descrição | Operação | Checklist |
|---|---|---|---|---|
| UC23 | Gerente | Receita total e ticket médio por profissional (somente concluídos) | `aggregate`: `$match` → `$group` (`$sum`, `$avg`) → `$sort` | AGGREGATE, MATCH, GROUP, SUM, AVG, SORT |
| UC24 | Gerente | Maior atendimento (valor) por categoria de serviço | `$unwind` + `$group` + `$max` | GROUP, MAX |
| UC25 | Gerente | Agenda detalhada com nome do cliente e do profissional | `$lookup` (×2) + `$project` | LOOKUP, PROJECT |
| UC26 | Gerente | Ranking de profissionais por nota média, top 3 | `$lookup` em `avaliacoes` + `$group` + `$limit` | LOOKUP, AVG, LIMIT |
| UC27 | Gerente | Serviços de cada pacote com preço original e com desconto | `$lookup` em `servicos` + `$cond` | LOOKUP, COND |

> Os itens **USE**, **FIND**, **SIZE**, **AGGREGATE**, **MATCH**, **PROJECT**, **GTE**, **GROUP**, **SUM**, **COUNTDOCUMENTS**, **MAX**, **AVG**, **EXISTS**, **SORT**, **LIMIT**, **EXPR**, **FUNCTION**, **PRETTY**, **ALL**, **SET**, **TEXT**, **SEARCH**, **FILTER**, **UPDATEONE/UPDATEMANY**, **INSERTONE**, **RENAMECOLLECTION**, **COND**, **LOOKUP**, **FINDONE** e **ADDTOSET** estão cobertos. A rastreabilidade item → consulta está em [`../checklist-rastreabilidade.md`](../checklist-rastreabilidade.md).

## 7. Considerações sobre `$search`

O operador `$search` pertence ao **MongoDB Atlas Search** e não funciona em um MongoDB local (Community). O grupo deve escolher **uma** das opções antes de implementar o UC18:

1. **Usar Atlas (camada gratuita)** e criar um índice Atlas Search em `servicos` → `$search` real.
2. **Ficar no MongoDB local**: usar `$text` + `$search` dentro de `$text: { $search: "..." }` (ambos satisfazem "TEXT" e "SEARCH" literalmente no operador `$text`) e documentar a limitação.

Confirmar com a professora qual interpretação ela espera.
