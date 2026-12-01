// Seleção e projeção sobre a carga da clínica (executar após 01).
db = db.getSiblingDB("clinica_estetica");

// [UC11] Localizar o cadastro pelo e-mail.
print("UC11 — Cadastro por e-mail");
printjson(db.clientes.findOne({ email: "cliente1@example.com" }, { nome: 1 }));

// [UC12] Projetar os serviços ativos a partir de R$ 500.
print("UC12 — Serviços a partir de R$ 500");
db.servicos.find({ ativo: true, preco_base: { $gte: 500 } },
  { _id: 0, nome: 1, categoria: 1, preco_base: 1 })
  .sort({ preco_base: -1, _id: 1 }).pretty().forEach(doc => printjson(doc));

// [UC13] Consultar os cinco maiores preços ativos.
print("UC13 — Cinco serviços mais caros");
db.servicos.find({ ativo: true }, { nome: 1, preco_base: 1 })
  .sort({ preco_base: -1, _id: 1 }).limit(5).forEach(doc => printjson(doc));

// [UC14] Contar atendimentos concluídos.
print("UC14 — Atendimentos concluídos");
printjson(db.agendamentos.countDocuments({ status: "concluido" }));

// [UC15] Identificar os clientes cadastrados por indicação.
print("UC15 — Clientes indicados");
db.clientes.find({ indicado_por_cliente_id: { $exists: true } },
  { nome: 1, indicado_por_cliente_id: 1 }).sort({ _id: 1 }).forEach(doc => printjson(doc));

// [UC16] Encontrar clientes com exatamente duas alergias.
print("UC16 — Clientes com duas alergias");
db.clientes.find({ alergias: { $size: 2 } }, { nome: 1, alergias: 1 })
  .sort({ _id: 1 }).forEach(doc => printjson(doc));

// [UC17] Selecionar profissionais ativos com ambas as habilitações.
print("UC17 — Profissionais de harmonização e toxina botulínica");
db.profissionais.find({ ativo: true,
  especialidades: { $all: ["harmonizacao_facial", "toxina_botulinica"] }
}, { nome: 1, especialidades: 1 }).sort({ _id: 1 }).forEach(doc => printjson(doc));
