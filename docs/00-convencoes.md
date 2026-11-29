# 00 · Convenções de Nomenclatura e Padrões do Projeto

> Documento de referência para **todo o grupo**. Antes de escrever qualquer script, leia este arquivo e o `02-modelagem-colecoes.md`.

## 1. Banco de dados

| Item | Padrão | Exemplo |
|---|---|---|
| Nome do banco | `snake_case`, sem acento | `clinica_estetica` |
| Idioma | Português (pt-BR) para domínio; termos MongoDB em inglês | `agendamentos`, `$group` |

## 2. Coleções

- `snake_case`, **plural**, português, **sem acentos nem cedilha**.
- Coleções temporárias/rascunho terminam com `_rascunho`.

| Coleção | Descrição |
|---|---|
| `clientes` | Pessoas atendidas pela clínica |
| `profissionais` | Esteticistas, biomédicos, dermatologistas etc. |
| `servicos` | Catálogo de procedimentos |
| `pacotes` | Combos de serviços com desconto |
| `agendamentos` | Atendimentos marcados/realizados |
| `avaliacoes` | Notas e comentários pós-atendimento |
| `pacotes_rascunho` | Temporária; renomeada para `pacotes_sazonais` (demonstra `renameCollection`) |

## 3. Campos

| Regra | Padrão | Exemplo |
|---|---|---|
| Estilo | `snake_case`, sem acento | `data_nascimento` |
| Escalares | singular | `nome`, `status` |
| Arrays | **plural** | `alergias`, `itens`, `tags` |
| Subdocumentos | substantivo singular | `endereco`, `pagamento`, `contato` |
| Chave primária | `_id` string legível `<prefixo>_<3 dígitos>` | `cli_001` |
| Referência (1 valor) | `<entidade_singular>_id` | `cliente_id`, `profissional_id` |
| Referência (lista) | `<entidade_plural>_ids` | `servicos_ids` |
| Datas | prefixo `data_`, tipo `ISODate` (UTC) | `data_cadastro`, `data_hora_inicio` |
| Booleanos | adjetivo/verbo afirmativo | `ativo`, `aceita_promocoes` |
| Dinheiro | `Number` em reais, 2 casas, prefixo `preco_` ou `valor_` | `preco_base`, `valor_total` |
| Percentuais | sufixo `_percentual`, escala 0–100 | `desconto_percentual` |
| Durações | sufixo `_min` | `duracao_min` |
| Snapshots (cópia histórica) | `<campo>` repetido no item, comentado no schema | `itens[].nome_servico` |

### Prefixos de `_id`

| Coleção | Prefixo | Coleção | Prefixo |
|---|---|---|---|
| `clientes` | `cli_` | `pacotes` | `pac_` |
| `profissionais` | `pro_` | `agendamentos` | `agd_` |
| `servicos` | `srv_` | `avaliacoes` | `ava_` |

> **Por que `_id` legível?** Todos os scripts (de integrantes diferentes) precisam referenciar os mesmos documentos sem depender de `ObjectId` gerado aleatoriamente. IDs fixos tornam os scripts reproduzíveis e a saída do `$lookup` legível na apresentação.

### Valores de enumeração (sempre minúsculos, `snake_case`, sem acento)

| Campo | Valores permitidos |
|---|---|
| `agendamentos.status` | `agendado`, `confirmado`, `concluido`, `cancelado`, `faltou` |
| `agendamentos.pagamento.status` | `pendente`, `pago`, `estornado` |
| `agendamentos.pagamento.forma` | `pix`, `cartao_credito`, `cartao_debito`, `dinheiro` |
| `servicos.categoria` | `facial`, `corporal`, `injetaveis`, `laser`, `sobrancelhas` |
| `profissionais.dias_atendimento` | `seg`, `ter`, `qua`, `qui`, `sex`, `sab` |
| `profissionais.especialidades[]` | `estetica_facial`, `estetica_corporal`, `harmonizacao_facial`, `toxina_botulinica`, `dermatologia`, `tecnologias_esteticas`, `design_sobrancelhas` |

## 4. Índices

| Tipo | Padrão de nome | Exemplo |
|---|---|---|
| Simples/composto | `idx_<colecao>_<campos>` | `idx_agendamentos_cliente_id_data_hora_inicio` |
| Texto | `txt_<colecao>_<finalidade>` | `txt_servicos_busca` |

## 5. Scripts (`scripts/*.js`)

Os scripts são executados com `mongosh` (`mongosh --file scripts/01-setup-e-escrita.js`).

- Nome do arquivo: `NN-descricao-curta.js` (já criados).
- Indentação: 2 espaços. Strings com aspas duplas. Variáveis JS em `camelCase`.
- Todo arquivo começa com o cabeçalho:

```js
/**
 * Arquivo : 02-consultas-selecao.js
 * Projeto : Clínica Estética — IF685 (2026.2)
 * Objetivo: <uma linha>
 * Autor   : <nome>
 * Pré-req.: scripts anteriores executados (ordem em docs/02-modelagem-colecoes.md §8)
 */
```

- Toda consulta tem um comentário **imediatamente acima** neste formato:

```js
// [UC17] Profissionais ativos com todas as especialidades informadas
// Checklist: FIND, ALL, PROJECT, SORT, PRETTY
db.profissionais.find(
  { ativo: true, especialidades: { $all: ["harmonizacao_facial", "toxina_botulinica"] } },
  { nome: 1, especialidades: 1, _id: 0 }
).sort({ nome: 1 }).pretty();
```

  - `[UCnn]` = caso de uso do documento `01-descricao-aplicacao.md`.
  - `Checklist:` = itens da lista do professor exercitados pela consulta (nomes em MAIÚSCULAS, como no PDF).
- Separe seções com `// ====== TÍTULO ======`.
- **Operações destrutivas** (`deleteOne`, `deleteMany`, `renameCollection`) só atuam sobre os registros "descartáveis" definidos em `02-modelagem-colecoes.md` (§7), para não quebrar as consultas dos outros scripts.

## 6. Documento final

- Títulos numerados; termos do MongoDB, nomes de coleções e campos sempre em `código`.
- Cada consulta apresentada no documento deve trazer: **objetivo → script → resultado esperado (print/saída em `outputs/`)**.
- Prints/saídas: `outputs/NN-nome-da-consulta.txt` ou `.png`.
- Todos os dados são **fictícios** (CPFs, e-mails e telefones inventados; LGPD).

## 7. Git

| Item | Padrão |
|---|---|
| Branch | `feat/<area>-<nome>` ou `docs/<assunto>` |
| Commit | [Conventional Commits](https://www.conventionalcommits.org/pt-br/) em português, imperativo |
| Tipos usados | `docs`, `feat` (novos scripts/consultas), `fix`, `refactor`, `chore` |
| Exemplo | `feat(consultas): adiciona agregação de receita por categoria` |
