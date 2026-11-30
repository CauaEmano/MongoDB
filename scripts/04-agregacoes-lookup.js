/**
 * Arquivo: 04-agregacoes-lookup.js
 * Projeto: Clínica Estética — IF685
 * Objetivo: Consultas analíticas e relacionamentos
 * Autor: Integrante 5
 */

db.agendamentos.aggregate([
  {
    $match: {
      status: "concluido",
      "pagamento.status": "pago"
    }
  },
  {
    $group: {
      _id: "$profissional_id",
      quantidade: { $sum: 1 },
      receita_total: { $sum: "$pagamento.valor_pago" },
      ticket_medio: { $avg: "$pagamento.valor_pago" }
    }
  },
  {
    $sort: { receita_total: -1 }
  }
]);

// ===== UC24: Maior atendimento por categoria =====
// Código da UC24 aqui

db.agendamentos.aggregate([
  {
    $match: { status: "concluido" }
  },
  {
    $unwind: "$itens"
  },
  {
    $group: {
      _id: "$itens.categoria",
      maior_valor: { $max: "$itens.preco_cobrado" }
    }
  }
])

// ===== UC25: Agenda detalhada =====
// Código da UC25 aqui

db.agendamentos.aggregate([
  {
    $lookup: {
      from: "clientes",
      localField: "cliente_id",
      foreignField: "_id",
      as: "dados_cliente"
    }
  },
  {
    $lookup: {
      from: "profissionais",
      localField: "profissional_id",
      foreignField: "_id",
      as: "dados_funcionario"
    }
  },
  {
    $project: {
        _id: 1,
        status: 1,
        data_hora_inicio: 1,
        nome_cliente: {
        $arrayElemAt: ["$dados_cliente.nome", 0]
        },
        nome_profissional: {
        $arrayElemAt: ["$dados_funcionario.nome", 0]
        }
    }
  }
]);