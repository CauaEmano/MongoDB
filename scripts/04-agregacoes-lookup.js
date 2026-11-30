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

// [UC26] Ranking dos 3 profissionais mais bem avaliados

db.profissionais.aggregate([
  {
    $lookup: {
      from: "avaliacoes",
      localField: "_id",
      foreignField: "profissional_id",
      as: "avaliacoes_profissional"
    }
  },
  {
    $unwind: "$avaliacoes_profissional"
  },
  {
    $group: {
      _id: "$_id",
      nome: { $first: "$nome" },
      media_avaliacoes: {
        $avg: "$avaliacoes_profissional.nota"
      },
      total_avaliacoes: { $sum: 1 }
    }
  },
  {
    $sort: {
      media_avaliacoes: -1,
      total_avaliacoes: -1
    }
  },
  {
    $limit: 3
  }
]);

// [UC27] Serviços de cada pacote com preços e descontos

db.pacotes.aggregate([
  {
    $lookup: {
      from: "servicos",
      localField: "servicos_ids",
      foreignField: "_id",
      as: "dados_servicos"
    }
  },
  {
    $unwind: "$dados_servicos"
  },
  {
    $project: {
      _id: 0,
      pacote: "$nome",
      servico: "$dados_servicos.nome",
      categoria: "$dados_servicos.categoria",
      desconto_percentual: 1,
      preco_original: "$dados_servicos.preco_base",
      preco_com_desconto: {
        $round: [
          {
            $cond: {
              if: { $gt: ["$desconto_percentual", 0] },
              then: {
                $multiply: [
                  "$dados_servicos.preco_base",
                  {
                    $subtract: [
                      1,
                      { $divide: ["$desconto_percentual", 100] }
                    ]
                  }
                ]
              },
              else: "$dados_servicos.preco_base"
            }
          },
          2
        ]
      }
    }
  },
  {
    $sort: {
      pacote: 1,
      servico: 1
    }
  }
]);