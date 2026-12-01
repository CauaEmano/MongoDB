# 02 · Modelagem NoSQL das Coleções

> Este documento é o **contrato de dados** do grupo: os scripts de seed, consulta e agregação devem usar exatamente estes nomes de coleções, campos e `_id`s. Convenções em [`00-convencoes.md`](00-convencoes.md).

## 1. Visão geral

```mermaid
erDiagram
    clientes ||--o{ agendamentos : "cliente_id"
    profissionais ||--o{ agendamentos : "profissional_id"
    pacotes |o--o{ agendamentos : "pacote_id (opcional)"
    servicos }o--o{ pacotes : "servicos_ids[]"
    agendamentos ||--o| avaliacoes : "agendamento_id"
    clientes ||--o{ avaliacoes : "cliente_id"
    profissionais ||--o{ avaliacoes : "profissional_id"
    agendamentos }o..o{ servicos : "itens[] (snapshot)"
```

Embutidos (dentro do documento): `endereco`, `preferencias`, `alergias[]` (clientes) · `contato`, `registro`, `certificacoes[]` (profissionais) · `itens[]`, `pagamento` (agendamentos).

## 2. Decisões: embed vs. referência

| Relação | Decisão | Justificativa |
|---|---|---|
| cliente → `endereco`, `preferencias`, `alergias[]` | **Embed** | 1:1 / 1:poucos, sempre lidos junto do cliente, nunca consultados sozinhos |
| profissional → `contato`, `registro`, `certificacoes[]` | **Embed** | Dados pequenos, ciclo de vida igual ao do profissional |
| agendamento → `itens[]` | **Embed (snapshot)** | Um agendamento tem 1–5 serviços; lê-se tudo junto; preserva o preço da época (RN04) e permite `$filter`, `$size`, `$unwind` |
| agendamento → `pagamento` | **Embed** | 1:1 com o agendamento; atualizado junto |
| agendamento → cliente / profissional | **Referência** | Entidades com vida própria e muitos agendamentos (1:N ilimitado); evita duplicar dados mutáveis; viabiliza `$lookup` |
| agendamento → pacote | **Referência (opcional)** | Pacote é compartilhado; campo ausente quando não há pacote (`$exists`) |
| pacote → serviços | **Referência (`servicos_ids[]`)** | Preço do serviço muda; o pacote deve refletir o catálogo atual; viabiliza `$lookup` + `$addToSet` |
| avaliação → agendamento / cliente / profissional | **Referência (coleção própria)** | Avaliações são consultadas e agregadas **por profissional**, independentemente do agendamento; podem ser moderadas/removidas (`deleteOne`) sem tocar no atendimento |
| profissional → `nota_media` | **Campo calculado (computed pattern)** | Evita agregação a cada leitura da listagem; atualizado por rotina (RN09) |
| serviço → `especialidades_exigidas[]` | **Array de valores** | Permite `$all` na verificação de habilitação (RN02) |

**Resumo da estratégia:** embutir o que nasce e morre junto e é lido junto; referenciar o que é compartilhado, cresce sem limite ou é consultado de forma independente; copiar (*snapshot*) apenas o que precisa ser histórico.

## 3. Esquema das coleções

Legenda: **obrig.** = obrigatório · **opc.** = opcional (pode não existir no documento).

### 3.1 `clientes`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `_id` | string | sim | `cli_NNN` |
| `nome` | string | sim | Nome completo |
| `cpf` | string | sim | Fictício, formato `000.000.000-00`; único |
| `email` | string | sim | Único |
| `telefone` | string | sim | |
| `data_nascimento` | date | sim | |
| `endereco` | objeto | sim | `{ logradouro, numero, bairro, cidade, uf, cep }` |
| `alergias` | array\<string\> | sim | Pode ser `[]` |
| `tipo_pele` | string | opc. | `seca`, `oleosa`, `mista`, `normal`, `sensivel` |
| `preferencias` | objeto | sim | `{ canal_contato, aceita_promocoes }` |
| `pontos_fidelidade` | int | sim | Padrão `0` |
| `indicado_por_cliente_id` | string | **opc.** | Só existe se foi indicado |
| `ativo` | bool | sim | |
| `data_cadastro` | date | sim | |

```json
{
  "_id": "cli_001",
  "nome": "Mariana Lopes",
  "cpf": "111.222.333-44",
  "email": "mariana.lopes@exemplo.com",
  "telefone": "(81) 99999-0001",
  "data_nascimento": { "$date": "1991-04-12T00:00:00Z" },
  "endereco": { "logradouro": "Rua da Aurora", "numero": "100", "bairro": "Boa Vista", "cidade": "Recife", "uf": "PE", "cep": "50050-000" },
  "alergias": ["latex", "lidocaina"],
  "tipo_pele": "mista",
  "preferencias": { "canal_contato": "whatsapp", "aceita_promocoes": true },
  "pontos_fidelidade": 120,
  "ativo": true,
  "data_cadastro": { "$date": "2025-02-10T13:00:00Z" }
}
```

**Índices:** `idx_clientes_cpf` (único) · `idx_clientes_email` (único).

### 3.2 `profissionais`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `_id` | string | sim | `pro_NNN` |
| `nome` | string | sim | |
| `cargo` | string | sim | Ex.: `Biomédica Esteta`, `Dermatologista`, `Esteticista` |
| `registro` | objeto | opc. | `{ conselho, numero }` (esteticistas podem não ter) |
| `especialidades` | array\<string\> | sim | Valores do enum (ver convenções) |
| `certificacoes` | array\<objeto\> | sim | `[{ nome, instituicao, ano }]` — pode ser `[]` |
| `dias_atendimento` | array\<string\> | sim | |
| `comissao_percentual` | number | sim | 0–100 |
| `contato` | objeto | sim | `{ email, telefone }` |
| `nota_media` | number | sim | Calculado (RN09); padrão `0` |
| `total_avaliacoes` | int | sim | Calculado; padrão `0` |
| `ativo` | bool | sim | |
| `data_contratacao` | date | sim | |

```json
{
  "_id": "pro_001",
  "nome": "Dra. Helena Barros",
  "cargo": "Biomédica Esteta",
  "registro": { "conselho": "CRBM", "numero": "12345-PE" },
  "especialidades": ["harmonizacao_facial", "toxina_botulinica"],
  "certificacoes": [
    { "nome": "Harmonização Orofacial", "instituicao": "Instituto Estética Avançada", "ano": 2021 }
  ],
  "dias_atendimento": ["seg", "qua", "sex"],
  "comissao_percentual": 45,
  "contato": { "email": "helena@clinica.exemplo.com", "telefone": "(81) 99999-1001" },
  "nota_media": 4.8,
  "total_avaliacoes": 12,
  "ativo": true,
  "data_contratacao": { "$date": "2023-03-01T12:00:00Z" }
}
```

**Índices:** `idx_profissionais_especialidades` (multikey) · `idx_profissionais_ativo_nota_media`.

### 3.3 `servicos`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `_id` | string | sim | `srv_NNN` |
| `nome` | string | sim | |
| `categoria` | string | sim | `facial`, `corporal`, `injetaveis`, `laser`, `sobrancelhas` |
| `descricao` | string | sim | Texto livre (alimenta o índice de texto) |
| `preco_base` | number | sim | R$ |
| `duracao_min` | int | sim | |
| `tags` | array\<string\> | sim | Ex.: `["acne", "hidratacao"]` |
| `especialidades_exigidas` | array\<string\> | sim | Usado no `$all` (RN02) |
| `contraindicacoes` | array\<string\> | sim | Pode ser `[]`; compará-las com `clientes.alergias` |
| `requer_avaliacao_previa` | bool | sim | |
| `ativo` | bool | sim | |

```json
{
  "_id": "srv_001",
  "nome": "Limpeza de Pele Profunda",
  "categoria": "facial",
  "descricao": "Extração de cravos e impurezas com hidratação final, indicada para pele com acne e oleosidade.",
  "preco_base": 180,
  "duracao_min": 60,
  "tags": ["acne", "hidratacao", "limpeza"],
  "especialidades_exigidas": ["estetica_facial"],
  "contraindicacoes": ["acne_inflamada_grave"],
  "requer_avaliacao_previa": false,
  "ativo": true
}
```

**Índices:** `txt_servicos_busca` (texto sobre `nome`, `descricao`, `tags`, com pesos: `nome: 10`, `tags: 5`, `descricao: 1`, `default_language: "portuguese"`) · `idx_servicos_categoria_preco_base`.

### 3.4 `pacotes`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `_id` | string | sim | `pac_NNN` |
| `nome` | string | sim | |
| `servicos_ids` | array\<string\> | sim | Referências a `servicos._id` (sem duplicatas) |
| `desconto_percentual` | number | sim | 0–100 |
| `validade_dias` | int | sim | |
| `ativo` | bool | sim | |

```json
{
  "_id": "pac_001",
  "nome": "Pacote Noiva",
  "servicos_ids": ["srv_001", "srv_009", "srv_010"],
  "desconto_percentual": 15,
  "validade_dias": 90,
  "ativo": true
}
```

### 3.5 `agendamentos`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `_id` | string | sim | `agd_NNN` |
| `cliente_id` | string | sim | → `clientes._id` |
| `profissional_id` | string | sim | → `profissionais._id` |
| `pacote_id` | string | **opc.** | → `pacotes._id`; ausente se avulso |
| `data_hora_inicio` | date | sim | |
| `status` | string | sim | Ver enum |
| `itens` | array\<objeto\> | sim | Snapshot: `{ servico_id, nome_servico, categoria, preco_cobrado, duracao_min }` (1 a 5 itens) |
| `valor_total` | number | sim | RN05 |
| `pagamento` | objeto | sim | `{ forma, status, valor_pago, data_pagamento? }` (`data_pagamento` só quando `pago`) |
| `motivo_cancelamento` | string | **opc.** | Só existe se `status = cancelado` (RN07) |
| `observacoes` | string | opc. | |
| `avaliacao_previa` | objeto | condicional | Obrigatório quando algum item exige avaliação prévia: `{ cliente_id, profissional_id, servicos_ids, aprovado, data_avaliacao }`. Registro mínimo de autorização; não é a avaliação de satisfação. |
| `data_criacao` | date | sim | |

```json
{
  "_id": "agd_001",
  "cliente_id": "cli_001",
  "profissional_id": "pro_001",
  "data_hora_inicio": { "$date": "2026-10-05T13:00:00Z" },
  "status": "concluido",
  "itens": [
    { "servico_id": "srv_003", "nome_servico": "Toxina Botulínica (Botox)", "categoria": "injetaveis", "preco_cobrado": 900, "duracao_min": 40 }
  ],
  "valor_total": 900,
  "pagamento": { "forma": "pix", "status": "pago", "valor_pago": 900, "data_pagamento": { "$date": "2026-10-05T14:00:00Z" } },
  "data_criacao": { "$date": "2026-09-28T15:00:00Z" }
}
```

**Índices:** `idx_agendamentos_cliente_id_data_hora_inicio` · `idx_agendamentos_profissional_id_data_hora_inicio` · `idx_agendamentos_status`.

### 3.6 `avaliacoes`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `_id` | string | sim | `ava_NNN` |
| `agendamento_id` | string | sim | → `agendamentos._id` (único; RN08) |
| `cliente_id` | string | sim | |
| `profissional_id` | string | sim | |
| `nota` | int | sim | 1 a 5 |
| `comentario` | string | opc. | |
| `recomendaria` | bool | sim | |
| `data_avaliacao` | date | sim | |

```json
{
  "_id": "ava_001",
  "agendamento_id": "agd_001",
  "cliente_id": "cli_001",
  "profissional_id": "pro_001",
  "nota": 5,
  "comentario": "Atendimento excelente e resultado natural.",
  "recomendaria": true,
  "data_avaliacao": { "$date": "2026-10-06T12:00:00Z" }
}
```

**Índices:** `idx_avaliacoes_agendamento_id` (único) · `idx_avaliacoes_profissional_id_nota`.

## 4. Catálogo mínimo do seed

### 4.1 Profissionais

| `_id` | Nome | Cargo | `especialidades` | `ativo` |
|---|---|---|---|---|
| `pro_001` | Dra. Helena Barros | Biomédica Esteta | `harmonizacao_facial`, `toxina_botulinica` | true |
| `pro_002` | Dr. Rafael Moura | Dermatologista | `dermatologia`, `harmonizacao_facial`, `toxina_botulinica`, `tecnologias_esteticas` | true |
| `pro_003` | Camila Duarte | Esteticista | `estetica_facial`, `estetica_corporal` | true |
| `pro_004` | Beatriz Nogueira | Esteticista | `estetica_corporal`, `tecnologias_esteticas` | true |
| `pro_005` | Larissa Campos | Designer de Sobrancelhas | `design_sobrancelhas` | true |
| `pro_006` | Dr. Tiago Menezes | Dermatologista | `dermatologia`, `tecnologias_esteticas` | **false** |

### 4.2 Serviços

| `_id` | Nome | Categoria | `preco_base` | `duracao_min` | `especialidades_exigidas` | Avaliação prévia |
|---|---|---|---|---|---|---|
| `srv_001` | Limpeza de Pele Profunda | facial | 180 | 60 | `estetica_facial` | não |
| `srv_002` | Peeling Químico | facial | 320 | 45 | `dermatologia` | sim |
| `srv_003` | Toxina Botulínica (Botox) | injetaveis | 900 | 40 | `toxina_botulinica` | sim |
| `srv_004` | Preenchimento Labial | injetaveis | 1100 | 50 | `harmonizacao_facial` | sim |
| `srv_005` | Drenagem Linfática | corporal | 150 | 60 | `estetica_corporal` | não |
| `srv_006` | Massagem Modeladora | corporal | 170 | 50 | `estetica_corporal` | não |
| `srv_007` | Criolipólise | corporal | 750 | 70 | `estetica_corporal`, `tecnologias_esteticas` | sim |
| `srv_008` | Depilação a Laser (Axilas) | laser | 120 | 20 | `tecnologias_esteticas` | não |
| `srv_009` | Microagulhamento | facial | 380 | 60 | `estetica_facial` | não |
| `srv_010` | Design de Sobrancelhas | sobrancelhas | 60 | 30 | `design_sobrancelhas` | não |
| `srv_011` | Laser para Manchas | laser | 480 | 40 | `tecnologias_esteticas`, `dermatologia` | sim |
| `srv_012` | Bioestimulador de Colágeno | injetaveis | 1500 | 60 | `harmonizacao_facial`, `dermatologia` | sim |

Os campos `descricao`, `tags` e `contraindicacoes` devem ser escritos com variedade de palavras (ex.: "acne", "rejuvenescimento", "colágeno", "manchas", "flacidez") para a busca de texto ter resultados interessantes.

### 4.3 Pacotes

| `_id` | Nome | `servicos_ids` | Desconto | Validade |
|---|---|---|---|---|
| `pac_001` | Pacote Noiva | `srv_001`, `srv_009`, `srv_010` | 15% | 90 dias |
| `pac_002` | Pacote Corpo em Foco | `srv_005`, `srv_006`, `srv_007` | 12% | 60 dias |
| `pac_003` | Pacote Rejuvenescimento | `srv_003`, `srv_012` | 10% | 120 dias |
| `pac_004` | Pacote Facial Essencial | `srv_001`, `srv_010` | 8% | 45 dias |

### 4.4 Volume e distribuição sugeridos

| Coleção | Qtd. | Observações para que as consultas tenham resultado |
|---|---|---|
| `clientes` | 8 + 1 de teste | ≥ 2 com `indicado_por_cliente_id`; alergias com 0, 1 e 2 itens; cidades variadas (Recife, Olinda, Jaboatão) |
| `profissionais` | 6 | conforme §4.1 |
| `servicos` | 12 | conforme §4.2 |
| `pacotes` | 4 + 1 rascunho | conforme §4.3 |
| `agendamentos` | ≥ 20 | status variados (≥ 12 `concluido`, 3 `cancelado`, 2 `faltou`, 3 `agendado/confirmado`); ≥ 3 com `pacote_id`; ≥ 5 com 2+ itens; ≥ 1 com `valor_pago` ≠ `valor_total`; datas entre set–nov/2026 |
| `avaliacoes` | ≥ 12 + 1 de teste | só para agendamentos `concluido`; notas de 3 a 5 |

## 5. Regras de integridade (o MongoDB não impõe)

O MongoDB não possui chaves estrangeiras. A integridade é de responsabilidade do script/aplicação:

- `cliente_id`, `profissional_id`, `pacote_id`, `servico_id` e `servicos_ids[]` devem existir nas coleções de origem.
- Verificar RN02 (`$all`) **antes** de inserir um agendamento.
- Ao inserir `itens[]`, copiar nome/categoria/preço do serviço (RN04).
- A data deve pertencer a `profissionais.dias_atendimento`, no fuso `America/Recife`. A carga avança datas geradas até o próximo dia disponível; datas explícitas inválidas são rejeitadas.
- RN10: antes de inserir um atendimento com serviço que exige avaliação, receber `avaliacao_previa.aprovado: true`, com o mesmo cliente e profissional habilitado, cobertura dos serviços exigidos e `data_avaliacao` BSON Date anterior ou igual a `data_criacao`. A carga fornece triagens fictícias explícitas e armazena o registro mínimo embutido. Não aprovar automaticamente nem confundir com `avaliacoes` de satisfação.
- Remover um profissional/cliente que já possui agendamentos **não é permitido** nos scripts; usar `ativo: false`.

*(Opcional)* O responsável pelo `01-setup-e-escrita.js` pode criar *schema validation* (`$jsonSchema`) em `agendamentos` e `avaliacoes` com `createCollection`, validando `status` e `nota`.

## 6. Mapa de padrões de modelagem

| Padrão | Onde |
|---|---|
| **Embedding** | `endereco`, `itens[]`, `pagamento` |
| **Referência** | `cliente_id`, `profissional_id`, `servicos_ids[]` |
| **Snapshot / Extended Reference** | `agendamentos.itens[]` (`nome_servico`, `preco_cobrado`) |
| **Computed** | `profissionais.nota_media`, `total_avaliacoes`, `clientes.pontos_fidelidade` |
| **Schema versátil (campos opcionais)** | `indicado_por_cliente_id`, `pacote_id`, `motivo_cancelamento`, `data_pagamento` |

## 7. Dados "descartáveis" para operações destrutivas

Para que `delete*` e `renameCollection` não quebrem as demais consultas, o seed **deve** incluir:

| Registro | Uso |
|---|---|
| `cli_099` — "Cliente Teste", `ativo: false`, sem agendamentos | `deleteOne` / `deleteMany({ ativo: false, ...})` |
| `ava_099` — avaliação com `comentario: "SPAM"`, nota 1, vinculada a um agendamento concluído | `deleteOne` (moderação, UC10) |
| `pacotes_rascunho` com `pac_900` ("Pacote Verão") e `pac_901` | `renameCollection` → `pacotes_sazonais` (UC09) |

> `renameCollection` falha se a coleção de destino já existir. Por isso o rascunho é renomeado para **`pacotes_sazonais`** (`db.pacotes_rascunho.renameCollection("pacotes_sazonais")`), mantendo `pacotes` intacta para as consultas.

## 8. Ordem de execução dos scripts

1. `01-setup-e-escrita.js` — `use`, índices, seed (`insertMany`), depois `insertOne`/`update*`/`rename`/`delete*` (seção final).
2. `01-demo-consultas.js` — seed independente incorporado da main, para `clinica_estetica_g4_demo` (IDs `P01`/`S01`, campos `preco`, `duracaoMinutos` etc.). Preservado separadamente do contrato principal.
3. `02-consultas-selecao.js` e `02.5-verificar.js` — selecionam explicitamente a demo; o segundo verifica os resultados do primeiro.
4. `03-busca-filtros-expressoes.js` — seleciona `clinica_estetica` com `getSiblingDB`.
5. `04-agregacoes-lookup.js` — executar conectado a `mongodb://localhost:27017/clinica_estetica`.

As consultas **não** modificam dados. Ao executar com `mongosh --file`, selecionar o banco por `getSiblingDB` ou pela URI da conexão, conforme os comandos do README. O esquema da demo atende às consultas `02`/`02.5`; o contrato das seções anteriores continua sendo o da base principal, usada por `01`/`03`/`04`.
