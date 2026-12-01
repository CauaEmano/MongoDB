# Clínica Estética · Projeto MongoDB

Entrega de IF685 — Gerenciamento de Dados e Informação, semestre 2026.2.

**[Documento final para o Classroom](docs/projeto-final.pdf)** · [Checklist dos 30 itens](checklist-rastreabilidade.md) · [Saída das consultas](outputs/entrega-final.txt)

## Executar a entrega

Use uma instância de desenvolvimento com as coleções do projeto ausentes antes da primeira carga. A entrega foi testada com MongoDB Community 8.0.12 e mongosh 2.5.6, com JavaScript no servidor habilitado para o UC22. O servidor pode emitir aviso de depreciação de `$function`.

Na raiz do repositório, execute os quatro arquivos em ordem. Os scripts selecionam `clinica_estetica` e imprimem os resultados por caso de uso.

```sh
mongosh "mongodb://localhost:27017" --file scripts/01-setup-e-escrita.js
mongosh "mongodb://localhost:27017" --file scripts/02-consultas-selecao.js
mongosh "mongodb://localhost:27017" --file scripts/03-busca-filtros-expressoes.js
mongosh "mongodb://localhost:27017" --file scripts/04-agregacoes-lookup.js
```

Use um banco de desenvolvimento vazio. Se qualquer coleção do projeto já existir, o script encerra antes de escrever. Ele não apaga nem sobrescreve a base. Se houver falha durante a carga, as operações anteriores permanecem gravadas: a carga inteira não é uma transação. Inspecione a falha e prepare uma base vazia antes de executar novamente.

A carga final contém 8 clientes, 6 profissionais, 12 serviços, 4 pacotes, 22 agendamentos, 12 avaliações e 2 pacotes sazonais. Inclui arrays vazios e preenchidos, subdocumentos, campos opcionais, indicações, profissionais inativos, 7 atendimentos com múltiplos itens e 3 com pacote. Os agendamentos se distribuem em 13 concluídos, 3 cancelados, 2 faltas e 4 abertos. `agd_013` está concluído com pagamento pendente, permitindo investigar divergências de pagamento.

Antes de inserir atendimentos, o script verifica referências, atividade, todas as especialidades exigidas, contraindicações e composição dos pacotes. As datas geradas avançam até um dia de trabalho do profissional, considerando o fuso `America/Recife`. Uma data explicitamente solicitada fora da agenda é rejeitada.

Serviços com `requer_avaliacao_previa` exigem um registro aprovado em `opcoes.avaliacao_previa`, vinculado ao cliente e ao profissional habilitado, cobrindo todos os serviços exigidos e datado até a criação do agendamento. Nove triagens fictícias são fornecidas explicitamente na carga; a inserção não as aprova automaticamente. O registro mínimo é preservado no subdocumento `agendamentos.avaliacao_previa`, separado das avaliações de satisfação, sem prontuário clínico. Pacotes com serviços de profissionais diferentes não são usados em um único atendimento.

As demonstrações reajustam `srv_003` de R$ 900 para R$ 950 e reduzem os preços corporais em 10%, preservando os snapshots antigos. Adicionam duas vezes a mesma tag com `$addToSet`, cancelam `agd_018` com motivo e publicam `pacotes_rascunho` como `pacotes_sazonais`. Após remover exclusivamente os descartáveis `cli_099` e `ava_099`, recalculam notas e fidelidade a partir dos registros válidos. A saída final confere contagens, motivos de cancelamento e preservação do preço histórico.

## Material de apoio

A [descrição da aplicação](docs/01-descricao-aplicacao.md) detalha as regras e os 27 casos de uso. A [modelagem](docs/02-modelagem-colecoes.md) apresenta campos, índices e decisões de incorporação e referência.

A demonstração complementar em `clinica_estetica_g4_demo` tem 13 exemplos de projeção, paginação e filtros. Para reproduzi-la, execute com `mongosh --file` os arquivos `scripts/01-demo-consultas.js`, `scripts/02-demo-selecao.js` e `scripts/02.5-verificar.js`, nessa ordem.

## Validação

A execução integrada registrou as saídas dos quatro scripts, incluindo 13 atendimentos concluídos no UC14 e 22 agendamentos com cliente e profissional no UC25. A suíte de escrita passou em 27 testes e a demonstração complementar passou em 15 verificações. [Resultados](outputs/entrega-final.txt)

Para repetir a auditoria em PowerShell com MongoDB em localhost e mongosh no PATH, execute `./tests/validar-escrita.ps1` e depois `./tests/validar-merge.ps1`. Esses executores usam bases isoladas e gravam seus relatórios em `outputs/01-validacao-*.txt`.
