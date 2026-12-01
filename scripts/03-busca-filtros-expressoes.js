/**
 * Arquivo : 03-busca-filtros-expressoes.js
 * Projeto : Clínica Estética — IF685 (2026.2)
 * Objetivo: Executar consultas de busca textual, filtros em arrays e expressões condicionais/customizadas.
 * Autor   : Felipe Melo
 * Pré-req.: scripts anteriores executados (ordem em docs/02-modelagem-colecoes.md §8)
 */

// Equivalente ao comando interativo: use clinica_estetica
db = db.getSiblingDB("clinica_estetica");

// ====== BUSCA TEXTUAL ======

// [UC18] Buscar serviços ativos por termo livre ("acne" ou "colágeno") ordenados por relevância
// Nota: Utiliza $text com $search para compatibilidade com MongoDB Community local (o estágio $search isolado é exclusivo do Atlas Search).
// Checklist: TEXT, SEARCH, PROJECT, SORT, PRETTY
print("UC18");
db.servicos.find(
  {
    $text: { $search: "acne colágeno" },
    ativo: true
  },
  {
    nome: 1,
    categoria: 1,
    preco_base: 1,
    tags: 1,
    relevancia: { $meta: "textScore" },
    _id: 0
  }
).sort({ relevancia: { $meta: "textScore" } }).pretty().forEach(doc => printjson(doc));

// ====== EXPRESSÕES E FILTROS EM ARRAYS ======

// [UC19] Listar agendamentos em que o valor pago difere do valor total cobrado
// Checklist: EXPR, PROJECT, PRETTY
print("UC19");
db.agendamentos.find(
  {
    $expr: {
      $ne: ["$pagamento.valor_pago", "$valor_total"]
    }
  },
  {
    cliente_id: 1,
    status: 1,
    valor_total: 1,
    "pagamento.valor_pago": 1,
    "pagamento.status": 1
  }
).pretty().forEach(doc => printjson(doc));

// [UC20] Em agendamentos que contenham procedimentos injetáveis, projetar apenas os itens dessa categoria
// Checklist: FILTER, PROJECT, PRETTY
print("UC20");
db.agendamentos.find(
  { "itens.categoria": "injetaveis" },
  {
    cliente_id: 1,
    profissional_id: 1,
    data_hora_inicio: 1,
    itens_injetaveis: {
      $filter: {
        input: "$itens",
        as: "item",
        cond: { $eq: ["$$item.categoria", "injetaveis"] }
      }
    }
  }
).pretty().forEach(doc => printjson(doc));

// ====== LÓGICA CONDICIONAL E FUNÇÕES CUSTOMIZADAS ======

// [UC21] Classificar o ticket dos atendimentos concluídos em baixo (< 300), médio (300 a 899) ou alto (>= 900)
// Checklist: AGGREGATE, MATCH, PROJECT, COND, SORT
print("UC21");
db.agendamentos.aggregate([
  { $match: { status: "concluido" } },
  {
    $project: {
      cliente_id: 1,
      data_hora_inicio: 1,
      valor_total: 1,
      faixa_ticket: {
        $cond: {
          if: { $lt: ["$valor_total", 300] },
          then: "baixo",
          else: {
            $cond: {
              if: { $lt: ["$valor_total", 900] },
              then: "medio",
              else: "alto"
            }
          }
        }
      }
    }
  },
  { $sort: { valor_total: -1 } }
]).forEach(doc => printjson(doc));

// [UC22] Mascarar CPF (LGPD) e gerar rótulo de perfil de fidelidade do cliente com função customizada no servidor
// Nota de depreciação: O operador $function foi depreciado a partir do MongoDB 8.0 (e gera aviso de depreciação no mongosh/logs) por motivos de segurança e performance na execução de JavaScript server-side. Em produção, recomenda-se substituí-lo por operadores nativos do Aggregation Framework (como $concat e $substrCP).
// Checklist: AGGREGATE, PROJECT, FUNCTION
print("UC22");
db.clientes.aggregate([
  {
    $project: {
      nome: 1,
      cpf_mascarado: {
        $function: {
          body: function(cpf) {
            if (!cpf || cpf.length < 14) return "***.***.***-**";
            return cpf.substring(0, 4) + "***.***-" + cpf.substring(12, 14);
          },
          args: ["$cpf"],
          lang: "js"
        }
      },
      rotulo_fidelidade: {
        $function: {
          body: function(nome, pontos, alergias) {
            const primeiroNome = nome.split(" ")[0];
            const nivel = pontos >= 100 ? "VIP" : "Padrão";
            const alerta = (alergias && alergias.length > 0) ? " [Atenção: Alergias]" : "";
            return primeiroNome + " (" + nivel + " - " + pontos + " pts)" + alerta;
          },
          args: ["$nome", "$pontos_fidelidade", "$alergias"],
          lang: "js"
        }
      }
    }
  }
]).forEach(doc => printjson(doc));
