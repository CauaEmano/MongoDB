/** Executado pelo validar-escrita.ps1 após o setup, na mesma sessão isolada. */
const resultados = [];
function testar(nome, acao) {
  acao();
  resultados.push({ teste: nome, resultado: "APROVADO" });
}
function rejeitar(nome, acao, mensagem) {
  testar(nome, () => {
    let erro;
    try { acao(); } catch (falha) { erro = falha; }
    exigir(erro && erro.message.includes(mensagem), "Rejeição inesperada em " + nome + ": " + erro);
  });
}
const documentosAntes = db.agendamentos.countDocuments({});
testar("Agenda: todos os atendimentos em dias de trabalho", () => {
  db.agendamentos.find({}).forEach(a => {
    const p = db.profissionais.findOne({ _id: a.profissional_id });
    exigir(p.dias_atendimento.includes(diaAtendimento(a.data_hora_inicio)), a._id);
  });
});
testar("RN10: nove triagens aprovadas, vinculadas e anteriores ao cadastro", () => {
  let total = 0;
  db.agendamentos.find({}).forEach(a => {
    const requeridos = a.itens.filter(i => db.servicos.findOne({ _id: i.servico_id }).requer_avaliacao_previa);
    if (!requeridos.length) return;
    const previa = a.avaliacao_previa;
    exigir(previa && previa.aprovado === true && previa.data_avaliacao instanceof Date &&
      previa.data_avaliacao <= a.data_criacao && previa.cliente_id === a.cliente_id &&
      previa.profissional_id === a.profissional_id && requeridos.every(i => previa.servicos_ids.includes(i.servico_id)), a._id);
    total++;
  });
  exigir(total === 9, "Quantidade de triagens inesperada.");
});
const previaValida = {
  cliente_id: "cli_002", profissional_id: "pro_001", servicos_ids: ["srv_003"],
  aprovado: true, data_avaliacao: ISODate("2026-08-20T13:00:00Z")
};
rejeitar("RN10: sem triagem", () => inserirAgendamento(30, 2, 1, [3], "agendado"), "aprovada obrigatória");
rejeitar("RN10: triagem reprovada", () => inserirAgendamento(30, 2, 1, [3], "agendado", null,
  { avaliacao_previa: { ...previaValida, aprovado: false } }), "aprovada obrigatória");
rejeitar("RN10: outro cliente", () => inserirAgendamento(30, 2, 1, [3], "agendado", null,
  { avaliacao_previa: { ...previaValida, cliente_id: "cli_001" } }), "outro cliente/profissional");
rejeitar("RN10: outro profissional", () => inserirAgendamento(30, 2, 1, [3], "agendado", null,
  { avaliacao_previa: { ...previaValida, profissional_id: "pro_002" } }), "outro cliente/profissional");
rejeitar("RN10: serviço não coberto", () => inserirAgendamento(30, 2, 1, [3], "agendado", null,
  { avaliacao_previa: { ...previaValida, servicos_ids: ["srv_004"] } }), "não cobre");
rejeitar("RN10: triagem posterior", () => inserirAgendamento(30, 2, 1, [3], "agendado", null,
  { avaliacao_previa: { ...previaValida, data_avaliacao: ISODate("2027-01-01T13:00:00Z") } }), "antes da criação");
rejeitar("RN10: data sem tipo Date", () => inserirAgendamento(30, 2, 1, [3], "agendado", null,
  { avaliacao_previa: { ...previaValida, data_avaliacao: "2026-08-20" } }), "antes da criação");
rejeitar("Agenda: domingo explicitamente solicitado", () => inserirAgendamento(30, 2, 5, [10], "agendado", null,
  { data_hora_inicio: ISODate("2026-09-13T13:00:00Z") }), "fora dos dias");
rejeitar("Cliente inexistente", () => inserirAgendamento(30, 999, 1, [3], "agendado"), "inexistente ou inativo");
rejeitar("Profissional inativo", () => inserirAgendamento(30, 2, 6, [11], "agendado"), "inexistente ou inativo");
rejeitar("Serviço inexistente", () => inserirAgendamento(30, 2, 1, [999], "agendado"), "Serviço inexistente");
rejeitar("Profissional sem habilitação", () => inserirAgendamento(30, 2, 5, [3], "agendado"), "sem habilitação");
rejeitar("Contraindicação", () => inserirAgendamento(30, 1, 1, [4], "agendado"), "contraindicação");
rejeitar("Pacote incompatível", () => inserirAgendamento(30, 2, 4, [5], "agendado", 2), "corresponder aos itens");
rejeitar("Sem itens", () => inserirAgendamento(30, 2, 1, [], "agendado"), "1 a 5 itens");
rejeitar("Status inválido", () => inserirAgendamento(30, 2, 1, [3], "outro"), "Status de agendamento");
rejeitar("Avaliação de atendimento aberto", () => inserirAvaliacao(30, 19, 5, "Teste"), "atendimento concluído");
rejeitar("Nota fora da faixa", () => inserirAvaliacao(30, 13, 6, "Teste"), "nota entre 1 e 5");
const clienteTeste = db.clientes.findOne({ _id: "cli_001" });
rejeitar("CPF duplicado", () => db.clientes.insertOne({ ...clienteTeste, _id: "cli_030", email: "novo@example.com" }), "E11000");
rejeitar("E-mail duplicado", () => db.clientes.insertOne({ ...clienteTeste, _id: "cli_031", cpf: "000.000.000-31" }), "E11000");
rejeitar("Avaliação duplicada", () => db.avaliacoes.insertOne({ ...db.avaliacoes.findOne({ _id: "ava_001" }), _id: "ava_030" }), "E11000");
testar("ADDTOSET: repetição não altera documento", () => {
  const resultado = db.servicos.updateOne({ _id: "srv_001" }, { $addToSet: { tags: "pele_saudavel" } });
  exigir(resultado.matchedCount === 1 && resultado.modifiedCount === 0, "Tag repetida alterou o documento.");
  printjson({ operacao: "ADDTOSET repetido", matchedCount: resultado.matchedCount, modifiedCount: resultado.modifiedCount });
});
testar("Cancelamento não pode ser repetido", () => {
  const resultado = db.agendamentos.updateOne({ _id: "agd_018", status: { $in: ["agendado", "confirmado"] } },
    { $set: { status: "cancelado", motivo_cancelamento: "Outro motivo" } });
  exigir(resultado.matchedCount === 0, "Cancelamento repetido aceito.");
});
testar("Reajustes, snapshots e remoção exclusiva dos descartáveis", () => {
  exigir(db.servicos.findOne({ _id: "srv_003" }).preco_base === 950, "Reajuste individual.");
  exigir(JSON.stringify(db.servicos.find({ categoria: "corporal" }).sort({ _id: 1 }).toArray().map(s => s.preco_base)) === "[135,153,675]", "Reajuste coletivo.");
  exigir(db.agendamentos.findOne({ _id: "agd_001" }).itens[0].preco_cobrado === 900, "Snapshot.");
  exigir(!db.clientes.findOne({ _id: "cli_099" }) && !db.avaliacoes.findOne({ _id: "ava_099" }), "Descartáveis.");
});
testar("Referências, habilitações, notas e fidelidade", () => {
  const avaliacoes = db.avaliacoes.find().toArray();
  db.agendamentos.find().forEach(a => {
    exigir(db.clientes.findOne({ _id: a.cliente_id, ativo: true }), a._id);
    const profissional = db.profissionais.findOne({ _id: a.profissional_id, ativo: true });
    exigir(profissional, a._id);
    a.itens.forEach(i => {
      const servico = db.servicos.findOne({ _id: i.servico_id, ativo: true });
      exigir(servico && servico.especialidades_exigidas.every(e => profissional.especialidades.includes(e)), a._id);
    });
  });
  avaliacoes.forEach(a => exigir(db.agendamentos.findOne({ _id: a.agendamento_id, status: "concluido", cliente_id: a.cliente_id, profissional_id: a.profissional_id }) && a.nota >= 1 && a.nota <= 5, a._id));
  db.profissionais.find().forEach(p => {
    const notas = avaliacoes.filter(a => a.profissional_id === p._id);
    const media = notas.length ? notas.reduce((s, a) => s + a.nota, 0) / notas.length : 0;
    exigir(p.total_avaliacoes === notas.length && Math.abs(p.nota_media - media) < 1e-9, p._id);
  });
  db.clientes.find().forEach(c => {
    const pontos = db.agendamentos.find({ cliente_id: c._id, status: "concluido", "pagamento.status": "pago" }).toArray()
      .reduce((s, a) => s + Math.floor(a.pagamento.valor_pago / 10), 0);
    exigir(c.pontos_fidelidade === pontos, c._id);
  });
});
exigir(db.agendamentos.countDocuments({}) === documentosAntes, "Teste negativo gravou atendimento.");
print("DEPOIS DAS ATUALIZAÇÕES");
printjson({ preco: db.servicos.findOne({ _id: "srv_003" }).preco_base,
  corporal: db.servicos.find({ categoria: "corporal" }, { preco_base: 1 }).sort({ _id: 1 }).toArray(),
  cancelamento: db.agendamentos.findOne({ _id: "agd_018" }),
  tags: db.servicos.findOne({ _id: "srv_001" }).tags,
  datas_corrigidas: db.agendamentos.find({ _id: { $in: ["agd_004", "agd_011", "agd_018"] } }, { data_hora_inicio: 1 }).sort({ _id: 1 }).toArray(),
  exemplo_triagem: db.agendamentos.findOne({ _id: "agd_001" }).avaliacao_previa });
printjson({ testes: resultados, total: resultados.length, falhas: 0 });
