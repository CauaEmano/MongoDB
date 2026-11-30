// consultas :)
(() => {
  const banco = db.getSiblingDB('clinica_estetica_g4_demo');
  const s = banco.servicos;
  const p = banco.profissionais;
  function mostrar(titulo, cursor) {
    print('\n' + titulo);

    
    cursor.forEach(doc => printjson(doc)); // forEach(printjson) exibe todos os documentos desta consulta no script.
  }

  // Q01 - FIND: serviços faciais ativos
  mostrar('Q01 - Servicos faciais ativos', s.find({categoria:'facial', ativo:true}).sort({_id:1}));

  // Q02 - FINDONE: busca pontual por identificador único --> retorna objeto ou null.
  print('\nQ02 - Profissional P01');
  printjson(p.findOne({_id:'P01'}, {_id:1, nome:1, especialidades:1}));

  // Q03 - Projeção no FIND: somente nome e preço, ocultando _id.
  mostrar('Q03 - Catalogo resumido', s.find({ativo:true}, {_id:0, nome:1, preco:1}).sort({preco:1, _id:1}));

  // Q04 - PROJECT explícito: seleção e renomeação de campos na saída.
  mostrar('Q04 - Projecao com $project', s.aggregate([
    {$match:{ativo:true, categoria:'facial'}},
    {$sort:{_id:1}},
    {$project:{_id:0, servico:'$nome', valorReais:'$preco', duracaoMinutos:1}}
  ]));

  // Q05 - GTE: inclui o limite 200. 
  mostrar('Q05 - Ativos com preco >= 200', s.find({ativo:true, preco:{$gte:200}}).sort({preco:1, _id:1}));

  // Q06 - SIZE: exatamente duas especialidades, sem filtrar ativo.
  // SIZE mede o array, não o número de resultados.
  mostrar('Q06 - Exatamente duas especialidades', p.find({especialidades:{$size:2}}).sort({_id:1}));

  // Q07 - ALL: exige ambas, permite especialidades adicionais. Não depende da ordem dos elementos no array.
  mostrar('Q07 - Especialidades facial E corporal', p.find({especialidades:{$all:['facial','corporal']}}).sort({_id:1}));

  // Q08 - EXISTS: campo presente, inclusive quando seu valor é null.
  mostrar('Q08 - Campo email presente', p.find({email:{$exists:true}}, {_id:1, nome:1, email:1}).sort({_id:1}));

  // Q09 - EXISTS false: campo ausente. 
  mostrar('Q09 - Campo email ausente', p.find({email:{$exists:false}}).sort({_id:1}));

  // Q10 - SORT + LIMIT: três ativos mais caros.
  mostrar('Q10 - Tres ativos mais caros', s.find({ativo:true}, {_id:1, nome:1, preco:1}).sort({preco:-1, _id:1}).limit(3));

  // Q11 - Paginação: página 2, três resultados por página, preço crescente.
  const pagina = 2;
  const tamanhoPagina = 3;
  mostrar('Q11 - Pagina 2', s.find({ativo:true}, {_id:1, nome:1, preco:1})
    .sort({preco:1, _id:1}).skip((pagina-1)*tamanhoPagina).limit(tamanhoPagina));

  // Q12 - Filtro combinado com projeção, ordenação e limite. 
  mostrar('Q12 - Profissionais especializados ativos', p.find({
    ativo:true, experienciaAnos:{$gte:5},
    especialidades:{$all:['facial','corporal']},
    email:{$exists:true, $nin:[null,'']}
  }, {_id:1, nome:1, experienciaAnos:1, especialidades:1})
    .sort({experienciaAnos:-1, _id:1}).limit(5));

  // Q13 - PRETTY literal, além do comentário equivalente acima.
  mostrar('Q13 - Exibicao legivel', s.find({_id:'S01'}).pretty());
})();
