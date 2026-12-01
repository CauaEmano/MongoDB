/**
 * Arquivo : 01-setup-e-escrita.js
 * Projeto : Clínica Estética — IF685 (2026.2)
 * Objetivo: Criar coleções, índices, carga inicial e demonstrar escrita com regras de negócio.
 * Autor   : Equipe do projeto
 * Pré-req.: mongosh conectado a um banco de desenvolvimento vazio.
 */

// ====== BANCO E COLEÇÕES ======
// [UC01] Equivalente ao comando interativo: use clinica_estetica
// Checklist: USE
db = db.getSiblingDB("clinica_estetica");
const colecoes = ["clientes", "profissionais", "servicos", "pacotes", "agendamentos", "avaliacoes", "pacotes_rascunho"];
const existentes = db.getCollectionNames();
if ([...colecoes, "pacotes_sazonais"].some(nome => existentes.includes(nome))) {
  throw new Error("Carga interrompida: existem coleções do projeto. Use uma base vazia; nenhum dado foi removido.");
}
function exigir(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem);
}
function id(prefixo, numero) {
  return prefixo + "_" + String(numero).padStart(3, "0");
}
function dinheiro(valor) {
  return Math.round(valor * 100) / 100;
}
colecoes.forEach(nome => db.createCollection(nome));

// [UC01] Índices de identidade, relacionamentos, agenda e busca textual
// Checklist: TEXT
db.clientes.createIndex({ cpf: 1 }, { name: "idx_clientes_cpf", unique: true });
db.clientes.createIndex({ email: 1 }, { name: "idx_clientes_email", unique: true });
db.profissionais.createIndex({ especialidades: 1 }, { name: "idx_profissionais_especialidades" });
db.profissionais.createIndex({ ativo: 1, nota_media: -1 }, { name: "idx_profissionais_ativo_nota_media" });
db.servicos.createIndex({ nome: "text", descricao: "text", tags: "text" }, {
  name: "txt_servicos_busca", weights: { nome: 10, tags: 5, descricao: 1 }, default_language: "portuguese"
});
db.servicos.createIndex({ categoria: 1, preco_base: 1 }, { name: "idx_servicos_categoria_preco_base" });
db.agendamentos.createIndex({ cliente_id: 1, data_hora_inicio: 1 }, { name: "idx_agendamentos_cliente_id_data_hora_inicio" });
db.agendamentos.createIndex({ profissional_id: 1, data_hora_inicio: 1 }, { name: "idx_agendamentos_profissional_id_data_hora_inicio" });
db.agendamentos.createIndex({ status: 1 }, { name: "idx_agendamentos_status" });
db.avaliacoes.createIndex({ agendamento_id: 1 }, { name: "idx_avaliacoes_agendamento_id", unique: true });
db.avaliacoes.createIndex({ profissional_id: 1, nota: -1 }, { name: "idx_avaliacoes_profissional_id_nota" });

// ====== CLIENTES, PROFISSIONAIS E CATÁLOGO ======
// Dados inteiramente fictícios; CPFs são identificadores de demonstração.
function cliente(numero, nome, alergias, cidade) {
  return {
    _id: id("cli", numero), nome, cpf: "000.000.000-" + String(numero).padStart(2, "0"),
    email: "cliente" + numero + "@example.com", telefone: "(81) 90000-" + String(numero).padStart(4, "0"),
    data_nascimento: ISODate("1991-04-12T00:00:00Z"),
    endereco: { logradouro: "Rua Fictícia", numero: String(100 + numero), bairro: "Centro", cidade, uf: "PE", cep: "50000-000" },
    alergias, preferencias: { canal_contato: numero % 2 ? "whatsapp" : "email", aceita_promocoes: numero % 2 === 1 },
    pontos_fidelidade: 0, ativo: numero !== 99, data_cadastro: ISODate("2026-08-01T12:00:00Z")
  };
}
// [UC03] Clientes com arrays vazios, indicações e campos opcionais ausentes
// Checklist: INSERTONE (cadastro individual no UC02 abaixo)
const clientes = [
  cliente(1, "Mariana Lopes", ["latex", "lidocaina"], "Recife"),
  cliente(2, "João Almeida", [], "Olinda"),
  cliente(3, "Ana Silva", ["niquel"], "Jaboatão"),
  cliente(4, "Bruno Costa", [], "Recife"),
  cliente(5, "Carla Souza", ["latex", "perfume"], "Olinda"),
  cliente(6, "Diego Santos", [], "Jaboatão"),
  cliente(7, "Elisa Lima", ["perfume"], "Recife"),
  cliente(99, "Cliente Teste", [], "Recife")
];
clientes[0].tipo_pele = "mista";
clientes[2].indicado_por_cliente_id = "cli_001";
clientes[4].indicado_por_cliente_id = "cli_002";
db.clientes.insertMany(clientes);
// [UC02] Cadastro completo de cliente indicado, com preferências e endereço
// Checklist: INSERTONE
db.clientes.insertOne({ ...cliente(8, "Fernanda Rocha", [], "Olinda"), tipo_pele: "sensivel", indicado_por_cliente_id: "cli_003" });

// [UC03] Profissionais com habilitações distintas e um cadastro inativo
// Checklist: USE (carga no banco selecionado)
const profissionais = [
  ["Dra. Helena Barros", "Biomédica Esteta", ["harmonizacao_facial", "toxina_botulinica"]],
  ["Dr. Rafael Moura", "Dermatologista", ["dermatologia", "harmonizacao_facial", "toxina_botulinica", "tecnologias_esteticas"]],
  ["Camila Duarte", "Esteticista", ["estetica_facial", "estetica_corporal"]],
  ["Beatriz Nogueira", "Esteticista", ["estetica_corporal", "tecnologias_esteticas"]],
  ["Larissa Campos", "Designer de Sobrancelhas", ["design_sobrancelhas"]],
  ["Dr. Tiago Menezes", "Dermatologista", ["dermatologia", "tecnologias_esteticas"]]
].map(([nome, cargo, especialidades], i) => ({
  _id: id("pro", i + 1), nome, cargo, especialidades,
  certificacoes: i === 4 ? [] : [{ nome: "Formação em " + especialidades[0], instituicao: "Instituto Fictício", ano: 2024 }],
  dias_atendimento: ["seg", "ter", "qua", "qui", "sex", "sab"], comissao_percentual: i < 2 ? 45 : 30,
  contato: { email: "profissional" + (i + 1) + "@example.com", telefone: "(81) 90001-000" + (i + 1) },
  nota_media: 0, total_avaliacoes: 0, ativo: i !== 5, data_contratacao: ISODate("2023-03-01T12:00:00Z"),
  ...(i < 2 || i === 5 ? { registro: { conselho: i === 0 ? "CRBM" : "CRM", numero: "FICTICIO-" + (i + 1) } } : {})
}));
db.profissionais.insertMany(profissionais);
const catalogo = [
  ["Limpeza de Pele Profunda", "facial", 180, 60, ["estetica_facial"], false, ["acne", "hidratacao"], ["acne_inflamada_grave"], "Extração de cravos, controle da acne e hidratação."],
  ["Peeling Químico", "facial", 320, 45, ["dermatologia"], true, ["manchas", "renovacao"], ["acidos"], "Renovação da pele e cuidado com manchas."],
  ["Toxina Botulínica (Botox)", "injetaveis", 900, 40, ["toxina_botulinica"], true, ["rugas", "rejuvenescimento"], ["toxina_botulinica"], "Suavização de rugas de expressão após avaliação."],
  ["Preenchimento Labial", "injetaveis", 1100, 50, ["harmonizacao_facial"], true, ["labios", "volume"], ["lidocaina"], "Harmonização e volume dos lábios."],
  ["Drenagem Linfática", "corporal", 150, 60, ["estetica_corporal"], false, ["edema", "bem_estar"], [], "Cuidado corporal para redução de edema."],
  ["Massagem Modeladora", "corporal", 170, 50, ["estetica_corporal"], false, ["modeladora", "corpo"], ["perfume"], "Massagem para cuidado do contorno corporal."],
  ["Criolipólise", "corporal", 750, 70, ["estetica_corporal", "tecnologias_esteticas"], true, ["gordura_localizada", "corpo"], ["frio"], "Tecnologia para gordura localizada após avaliação."],
  ["Depilação a Laser (Axilas)", "laser", 120, 20, ["tecnologias_esteticas"], false, ["depilacao", "laser"], [], "Redução progressiva dos pelos das axilas."],
  ["Microagulhamento", "facial", 380, 60, ["estetica_facial"], false, ["colageno", "acne"], ["niquel"], "Estímulo de colágeno e cuidado de marcas de acne."],
  ["Design de Sobrancelhas", "sobrancelhas", 60, 30, ["design_sobrancelhas"], false, ["sobrancelhas", "design"], [], "Desenho personalizado das sobrancelhas."],
  ["Laser para Manchas", "laser", 480, 40, ["tecnologias_esteticas", "dermatologia"], true, ["manchas", "laser"], [], "Tratamento de manchas com tecnologia laser."],
  ["Bioestimulador de Colágeno", "injetaveis", 1500, 60, ["harmonizacao_facial", "dermatologia"], true, ["colageno", "flacidez"], ["lidocaina"], "Estímulo de colágeno para flacidez e rejuvenescimento."]
];
db.servicos.insertMany(catalogo.map(([nome, categoria, preco_base, duracao_min, especialidades_exigidas, requer_avaliacao_previa, tags, contraindicacoes, descricao], i) => ({
  _id: id("srv", i + 1), nome, categoria, preco_base, duracao_min, especialidades_exigidas,
  requer_avaliacao_previa, tags, contraindicacoes, descricao, ativo: true
})));
db.pacotes.insertMany([
  { _id: "pac_001", nome: "Pacote Noiva", servicos_ids: ["srv_001", "srv_009", "srv_010"], desconto_percentual: 15, validade_dias: 90, ativo: true },
  { _id: "pac_002", nome: "Pacote Corpo em Foco", servicos_ids: ["srv_005", "srv_006", "srv_007"], desconto_percentual: 12, validade_dias: 60, ativo: true },
  { _id: "pac_003", nome: "Pacote Rejuvenescimento", servicos_ids: ["srv_003", "srv_012"], desconto_percentual: 10, validade_dias: 120, ativo: true },
  { _id: "pac_004", nome: "Pacote Facial Essencial", servicos_ids: ["srv_001", "srv_010"], desconto_percentual: 8, validade_dias: 45, ativo: true }
]);

// ====== AGENDAMENTOS E AVALIAÇÕES ======
function diaAtendimento(data) {
  const dias = { Sun: "dom", Mon: "seg", Tue: "ter", Wed: "qua", Thu: "qui", Fri: "sex", Sat: "sab" };
  return dias[new Intl.DateTimeFormat("en-US", { timeZone: "America/Recife", weekday: "short" }).format(data)];
}
function dataDisponivel(numero, profissional) {
  const data = ISODate("2026-09-01T13:00:00Z");
  data.setUTCDate(data.getUTCDate() + numero * 3);
  for (let tentativa = 0; tentativa < 7; tentativa++) {
    if (profissional.dias_atendimento.includes(diaAtendimento(data))) return data;
    data.setUTCDate(data.getUTCDate() + 1);
  }
  throw new Error("Profissional sem dia de atendimento válido.");
}
// A recepção valida referências, atividade, habilitação e contraindicações antes da escrita.
function inserirAgendamento(numero, clienteNumero, profissionalNumero, servicoNumeros, status, pacoteNumero, opcoes = {}) {
  const pessoa = db.clientes.findOne({ _id: id("cli", clienteNumero), ativo: true });
  const profissional = db.profissionais.findOne({ _id: id("pro", profissionalNumero), ativo: true });
  exigir(pessoa && profissional, "Cliente/profissional inexistente ou inativo.");
  exigir(["agendado", "confirmado", "concluido", "cancelado", "faltou"].includes(status), "Status de agendamento inválido.");
  exigir(servicoNumeros.length >= 1 && servicoNumeros.length <= 5, "Atendimento exige 1 a 5 itens.");
  const servicosComAvaliacao = [];
  const itens = servicoNumeros.map(n => {
    const servico = db.servicos.findOne({ _id: id("srv", n), ativo: true });
    exigir(servico, "Serviço inexistente ou inativo.");
    exigir(db.profissionais.findOne({ _id: profissional._id, especialidades: { $all: servico.especialidades_exigidas } }), "Profissional sem habilitação.");
    exigir(!servico.contraindicacoes.some(a => pessoa.alergias.includes(a)), "Alerta de contraindicação: encaminhar para avaliação antes de agendar.");
    if (servico.requer_avaliacao_previa) servicosComAvaliacao.push(servico._id);
    return { servico_id: servico._id, nome_servico: servico.nome, categoria: servico.categoria, preco_cobrado: servico.preco_base, duracao_min: servico.duracao_min };
  });
  const pacote = pacoteNumero ? db.pacotes.findOne({ _id: id("pac", pacoteNumero), ativo: true }) : null;
  if (pacoteNumero) exigir(pacote && pacote.servicos_ids.length === itens.length && pacote.servicos_ids.every(s => itens.some(item => item.servico_id === s)), "Pacote deve corresponder aos itens.");
  const dataInicio = opcoes.data_hora_inicio || dataDisponivel(numero, profissional);
  exigir(dataInicio instanceof Date && !Number.isNaN(dataInicio.getTime()), "Data de atendimento inválida.");
  exigir(profissional.dias_atendimento.includes(diaAtendimento(dataInicio)), "Data fora dos dias de atendimento do profissional.");
  // Datas separadas por três dias, com avanço até o próximo dia de trabalho, não se sobrepõem nesta carga.
  const dataCriacao = new Date(dataInicio.getTime() - 7 * 86400000);
  const avaliacaoPrevia = opcoes.avaliacao_previa;
  if (servicosComAvaliacao.length) {
    exigir(avaliacaoPrevia && avaliacaoPrevia.aprovado === true, "Avaliação prévia aprovada obrigatória.");
    exigir(avaliacaoPrevia.cliente_id === pessoa._id && avaliacaoPrevia.profissional_id === profissional._id, "Avaliação prévia pertence a outro cliente/profissional.");
    exigir(Array.isArray(avaliacaoPrevia.servicos_ids) && servicosComAvaliacao.every(s => avaliacaoPrevia.servicos_ids.includes(s)), "Avaliação prévia não cobre todos os serviços exigidos.");
    exigir(avaliacaoPrevia.data_avaliacao instanceof Date && avaliacaoPrevia.data_avaliacao <= dataCriacao, "Avaliação prévia deve ocorrer antes da criação do agendamento.");
  }
  const total = dinheiro(itens.reduce((soma, item) => soma + item.preco_cobrado, 0) * (1 - (pacote ? pacote.desconto_percentual : 0) / 100));
  const pago = status === "concluido" && numero !== 13;
  db.agendamentos.insertOne({
    _id: id("agd", numero), cliente_id: pessoa._id, profissional_id: profissional._id,
    ...(pacote ? { pacote_id: pacote._id } : {}), data_hora_inicio: dataInicio, status, itens, valor_total: total,
    pagamento: { forma: numero % 2 ? "pix" : "cartao_credito", status: pago ? "pago" : "pendente", valor_pago: pago ? total : 0,
      ...(pago ? { data_pagamento: new Date(dataInicio.getTime() + 3 * 3600000) } : {}) },
    ...(status === "cancelado" ? { motivo_cancelamento: "Cliente solicitou cancelamento por indisponibilidade." } : {}),
    ...(servicosComAvaliacao.length ? { avaliacao_previa: {
      cliente_id: avaliacaoPrevia.cliente_id, profissional_id: avaliacaoPrevia.profissional_id,
      servicos_ids: [...servicosComAvaliacao], aprovado: true, data_avaliacao: avaliacaoPrevia.data_avaliacao
    } } : {}),
    data_criacao: dataCriacao
  });
}
// [UC03] 22 atendimentos: 13 concluídos, 3 cancelados após UC07, 2 faltas e 4 abertos
// Checklist: INSERTONE
const atendimentos = [
  [1, 1, [3]], [2, 2, [3, 12], 3], [3, 3, [1]], [4, 4, [5, 6, 7], 2],
  [5, 5, [10]], [6, 2, [3, 12], 3], [7, 3, [1, 9]], [8, 4, [5, 6]],
  [2, 1, [4]], [4, 2, [2, 11]], [6, 3, [1, 9]], [8, 5, [10]],
  [2, 4, [8]], [3, 3, [1]], [4, 4, [5]], [5, 5, [10]],
  [6, 2, [11]], [7, 3, [1]], [8, 4, [8]], [1, 1, [3]],
  [2, 2, [4]], [3, 3, [1]]
];
// RN10: registros fictícios explícitos de triagem, separados do feedback pós-atendimento.
// O cadastro não cria nem aprova uma avaliação automaticamente.
const triagens = [
  [1, 1, 1, [3]], [2, 2, 2, [3, 12]], [4, 4, 4, [7]], [6, 6, 2, [3, 12]],
  [9, 2, 1, [4]], [10, 4, 2, [2, 11]], [17, 6, 2, [11]], [20, 1, 1, [3]], [21, 2, 2, [4]]
];
const avaliacoesPrevias = new Map(triagens.map(([n, c, p, servicos]) => [n, {
  cliente_id: id("cli", c), profissional_id: id("pro", p), servicos_ids: servicos.map(s => id("srv", s)),
  aprovado: true, data_avaliacao: ISODate("2026-08-20T13:00:00Z")
}]));
atendimentos.forEach(([c, p, s, pacote], i) => inserirAgendamento(i + 1, c, p, s,
  i < 13 ? "concluido" : i < 15 ? "cancelado" : i < 17 ? "faltou" : i % 2 ? "agendado" : "confirmado", pacote,
  { avaliacao_previa: avaliacoesPrevias.get(i + 1) }));
function inserirAvaliacao(numero, agendamentoNumero, nota, comentario) {
  const atendimento = db.agendamentos.findOne({ _id: id("agd", agendamentoNumero), status: "concluido" });
  exigir(atendimento && Number.isInteger(nota) && nota >= 1 && nota <= 5, "Avaliação exige atendimento concluído e nota entre 1 e 5.");
  db.avaliacoes.insertOne({ _id: id("ava", numero), agendamento_id: atendimento._id,
    cliente_id: atendimento.cliente_id, profissional_id: atendimento.profissional_id, nota, comentario,
    recomendaria: nota >= 4, data_avaliacao: new Date(atendimento.data_hora_inicio.getTime() + 86400000) });
}
for (let n = 1; n <= 12; n++) inserirAvaliacao(n, n, 3 + n % 3, n % 2 ? "Equipe atenciosa e orientações claras." : "Bom atendimento e ambiente organizado.");
inserirAvaliacao(99, 13, 1, "SPAM");

// ====== ESCRITA E PUBLICAÇÃO ======
// [UC04] Reajuste do catálogo sem alterar snapshots de atendimentos anteriores (RN04)
// Checklist: UPDATEONE, SET
exigir(db.servicos.updateOne({ _id: "srv_003", preco_base: 900 }, { $set: { preco_base: 950 } }).modifiedCount === 1, "Reajuste individual não aplicado.");
// [UC05] Campanha de 10% de desconto na categoria corporal, com arredondamento monetário
// Checklist: UPDATEMANY, SET
db.servicos.updateMany({ categoria: "corporal", ativo: true }, [
  { $set: { preco_base: { $round: [{ $multiply: ["$preco_base", 0.9] }, 2] } } }
]);
// [UC06] Adicionar tag sem duplicar, mesmo quando solicitada duas vezes
// Checklist: ADDTOSET, UPDATEONE
for (let tentativa = 0; tentativa < 2; tentativa++) {
  db.servicos.updateOne({ _id: "srv_001" }, { $addToSet: { tags: "pele_saudavel" } });
}
// [UC07] Cancelamento somente a partir de estado permitido e sem pagamento recebido
// Checklist: UPDATEONE, SET
exigir(db.agendamentos.updateOne({ _id: "agd_018", status: { $in: ["agendado", "confirmado"] }, "pagamento.status": "pendente" }, {
  $set: { status: "cancelado", motivo_cancelamento: "Cliente solicitou remarcação por conflito de horário." }
}).modifiedCount === 1, "Cancelamento não aplicado.");

// [UC09] Publicar dois pacotes sazonais sem tocar no catálogo permanente
// Checklist: RENAMECOLLECTION
db.pacotes_rascunho.insertMany([
  { _id: "pac_900", nome: "Pacote Verão", servicos_ids: ["srv_005", "srv_008"], desconto_percentual: 15, validade_dias: 60, ativo: true },
  { _id: "pac_901", nome: "Pacote Renovação", servicos_ids: ["srv_002", "srv_011"], desconto_percentual: 10, validade_dias: 45, ativo: true }
]);
db.pacotes_rascunho.renameCollection("pacotes_sazonais");
// [UC10] Remover apenas descartáveis; a avaliação real de agd_013 permanece ausente
// Checklist: — (operações complementares de remoção)
exigir(db.avaliacoes.deleteOne({ _id: "ava_099", comentario: "SPAM" }).deletedCount === 1, "SPAM não removido.");
exigir(db.agendamentos.countDocuments({ cliente_id: "cli_099" }) === 0, "Cliente de teste possui vínculo.");
db.clientes.deleteMany({ _id: "cli_099", ativo: false });

// [UC08] Recalcular indicadores a partir das avaliações válidas, após moderação (RN09)
// Checklist: UPDATEMANY, UPDATEONE, SET
db.profissionais.updateMany({}, { $set: { nota_media: 0, total_avaliacoes: 0 } });
db.avaliacoes.aggregate([{ $group: { _id: "$profissional_id", media: { $avg: "$nota" }, total: { $sum: 1 } } }]).forEach(resumo => {
  db.profissionais.updateOne({ _id: resumo._id }, { $set: { nota_media: resumo.media, total_avaliacoes: resumo.total } });
});
// RN11: recalcular, em vez de acumular, 1 ponto por R$ 10 em cada atendimento concluído e pago.
db.clientes.find({}).forEach(pessoa => {
  const pontos = db.agendamentos.find({ cliente_id: pessoa._id, status: "concluido", "pagamento.status": "pago" }).toArray()
    .reduce((soma, atendimento) => soma + Math.floor(atendimento.pagamento.valor_pago / 10), 0);
  db.clientes.updateOne({ _id: pessoa._id }, { $set: { pontos_fidelidade: pontos } });
});

// ====== CONFERÊNCIA FINAL ======
const quantidades = { clientes: 8, profissionais: 6, servicos: 12, pacotes: 4, agendamentos: 22, avaliacoes: 12, pacotes_sazonais: 2 };
Object.entries(quantidades).forEach(([nome, esperado]) => {
  exigir(db.getCollection(nome).countDocuments({}) === esperado, "Quantidade inesperada: " + nome);
});
exigir(db.agendamentos.countDocuments({ status: "cancelado", motivo_cancelamento: { $exists: false } }) === 0, "Cancelamento sem motivo.");
exigir(db.agendamentos.findOne({ _id: "agd_001" }).itens[0].preco_cobrado === 900, "Snapshot histórico foi alterado.");
db.agendamentos.find({}).forEach(atendimento => {
  const profissional = db.profissionais.findOne({ _id: atendimento.profissional_id });
  exigir(profissional.dias_atendimento.includes(diaAtendimento(atendimento.data_hora_inicio)), "Atendimento fora da agenda: " + atendimento._id);
  const exigidos = atendimento.itens.filter(item => db.servicos.findOne({ _id: item.servico_id }).requer_avaliacao_previa);
  if (exigidos.length) {
    const previa = atendimento.avaliacao_previa;
    exigir(previa && previa.aprovado && previa.cliente_id === atendimento.cliente_id && previa.profissional_id === atendimento.profissional_id &&
      previa.data_avaliacao <= atendimento.data_criacao && exigidos.every(item => previa.servicos_ids.includes(item.servico_id)), "Avaliação prévia inconsistente: " + atendimento._id);
  }
  const pacote = atendimento.pacote_id ? db.pacotes.findOne({ _id: atendimento.pacote_id }) : null;
  const subtotal = atendimento.itens.reduce((soma, item) => soma + item.preco_cobrado, 0);
  exigir(atendimento.valor_total === dinheiro(subtotal * (1 - (pacote ? pacote.desconto_percentual : 0) / 100)), "Total inconsistente: " + atendimento._id);
  exigir(atendimento.status === "cancelado" || !Object.prototype.hasOwnProperty.call(atendimento, "motivo_cancelamento"), "Motivo fora de cancelamento.");
});
exigir(db.servicos.findOne({ _id: "srv_001" }).tags.filter(tag => tag === "pele_saudavel").length === 1, "Tag duplicada.");
exigir(!db.getCollectionNames().includes("pacotes_rascunho"), "Publicação sazonal incompleta.");
print("Carga e operações de escrita concluídas em " + db.getName() + ".");
printjson(quantidades);
