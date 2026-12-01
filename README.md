# MongoDB — Clínica Estética

## Carga inicial e escrita

Na pasta `MongoDB`, com uma instância MongoDB em execução e `mongosh` instalado:

```powershell
mongosh "mongodb://localhost:27017" --file scripts/01-setup-e-escrita.js
```

O script seleciona `clinica_estetica`, cria explicitamente as coleções e os índices do contrato em `docs/02-modelagem-colecoes.md`. Requer MongoDB 4.2 ou superior para o update com pipeline e `$round`. Não exige Atlas Search.

Use um banco de desenvolvimento vazio. Se qualquer coleção do projeto já existir, o script encerra antes de escrever. Ele não apaga nem sobrescreve a base. Se houver falha durante a carga, as operações anteriores permanecem gravadas: a carga inteira não é uma transação. Inspecione a falha e prepare uma base vazia antes de executar novamente.

A carga final contém 8 clientes, 6 profissionais, 12 serviços, 4 pacotes, 22 agendamentos, 12 avaliações e 2 pacotes sazonais. Inclui arrays vazios e preenchidos, subdocumentos, campos opcionais, indicações, profissionais inativos, 7 atendimentos com múltiplos itens e 3 com pacote. Os agendamentos se distribuem em 13 concluídos, 3 cancelados, 2 faltas e 4 abertos. `agd_013` está concluído com pagamento pendente, permitindo investigar divergências de pagamento.

Antes de inserir atendimentos, o script verifica referências, atividade, todas as especialidades exigidas, contraindicações e composição dos pacotes. As datas geradas avançam até um dia de trabalho do profissional, considerando o fuso `America/Recife`. Uma data explicitamente solicitada fora da agenda é rejeitada.

Serviços com `requer_avaliacao_previa` exigem um registro aprovado em `opcoes.avaliacao_previa`, vinculado ao cliente e ao profissional habilitado, cobrindo todos os serviços exigidos e datado até a criação do agendamento. Nove triagens fictícias são fornecidas explicitamente na carga; a inserção não as aprova automaticamente. O registro mínimo é preservado no subdocumento `agendamentos.avaliacao_previa`, separado das avaliações de satisfação, sem prontuário clínico. Pacotes com serviços de profissionais diferentes não são usados em um único atendimento.

As demonstrações reajustam `srv_003` de R$ 900 para R$ 950 e reduzem os preços corporais em 10%, preservando os snapshots antigos. Adicionam duas vezes a mesma tag com `$addToSet`, cancelam `agd_018` com motivo e publicam `pacotes_rascunho` como `pacotes_sazonais`. Após remover exclusivamente os descartáveis `cli_099` e `ava_099`, recalculam notas e fidelidade a partir dos registros válidos. A saída final confere contagens, motivos de cancelamento e preservação do preço histórico.

## Consultas incorporadas da main

A carga principal e os scripts `03`/`04` usam `clinica_estetica`, com IDs `pro_001`/`srv_001` e campos como `preco_base`. As consultas `02` e as verificações `02.5` usam uma demonstração independente, `clinica_estetica_g4_demo`, com IDs `P01`/`S01` e campos como `preco`. Ambos os conjuntos foram preservados; seus documentos não devem ser misturados.

O seed de demonstração que veio da main foi preservado em `scripts/01-demo-consultas.js`, com os mesmos documentos e upserts por `$setOnInsert`. Execute-o antes de `02` e `02.5`. Ele preserva documentos existentes; as verificações pressupõem os dados fictícios originais.

Na pasta `MongoDB`, após carregar a base principal vazia:

```powershell
mongosh "mongodb://localhost:27017" --file scripts/01-demo-consultas.js
mongosh "mongodb://localhost:27017" --file scripts/02-consultas-selecao.js
mongosh "mongodb://localhost:27017" --file scripts/02.5-verificar.js
mongosh "mongodb://localhost:27017" --file scripts/03-busca-filtros-expressoes.js
mongosh "mongodb://localhost:27017/clinica_estetica" --file scripts/04-agregacoes-lookup.js
```

O script `04` usa o banco da conexão; por isso seu comando inclui `/clinica_estetica`. O script `03` seleciona explicitamente o banco com JavaScript compatível com `--file`.

## Validação reproduzível

Na pasta `MongoDB`:

```powershell
./tests/validar-escrita.ps1
# Se mongosh ainda não estiver no PATH:
./tests/validar-escrita.ps1 -Mongosh "C:/caminho/para/mongosh.exe"
# Depois, validar a integração dos scripts incorporados da main:
./tests/validar-merge.ps1 -Mongosh "C:/caminho/para/mongosh.exe"
```

O executor cria um banco `clinica_estetica_testes_<instante UTC>`, substitui o destino do setup somente em memória e executa os testes contra o servidor local. Confere os estados antes/depois, preservação da renomeação, bloqueio de casos inválidos e reexecução sem alterações. Compara documentos e índices de `clinica_estetica` antes e depois para garantir sua preservação. O banco de testes permanece disponível para inspeção; nenhum banco é apagado.

As evidências reais da última execução ficam em [`outputs/01-validacao-escrita.txt`](outputs/01-validacao-escrita.txt), com data UTC, banco isolado e SHA256 do setup. O resultado da revisão está em [`outputs/01-revisao-da-auditoria.md`](outputs/01-revisao-da-auditoria.md). O runner requer PowerShell e mongosh; os testes não dependem de bibliotecas externas.

`validar-merge.ps1` usa o banco principal isolado da última validação de escrita e prepara outra base isolada para a demo. Executa `02` e suas 15 verificações em `02.5`, consome efetivamente os cursores de `03`/`04` e verifica a preservação das duas bases existentes. A instrumentação é temporária, sem modificar as consultas originais. Evidências em [`outputs/01-validacao-merge.txt`](outputs/01-validacao-merge.txt).

As correções foram validadas em banco isolado. A base `clinica_estetica` previamente carregada foi preservada e ainda contém a versão anterior dos dados; executar o setup sobre ela continua sendo bloqueado. A atualização dessa base exige uma migração separada.
