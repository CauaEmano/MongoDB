// Verificação de leitura para executar NO MONGOSH depois de carregar a base.
(() => {
  const b = db.getSiblingDB('clinica_estetica_g4_demo');
  const s = b.servicos, p = b.profissionais;
  let total = 0;
  function igual(nome, real, esperado) {
    if (JSON.stringify(real) !== JSON.stringify(esperado)) {
      throw new Error(nome + ': esperado ' + JSON.stringify(esperado) + '; recebido ' + JSON.stringify(real));
    }
    total++; print('OK - ' + nome);
  }
  const ids = cursor => cursor.toArray().map(d => d._id);
  igual('FIND', ids(s.find({categoria:'facial',ativo:true}).sort({_id:1})), ['S01','S02','S07']);
  igual('FINDONE', p.findOne({_id:'P01'}).nome, 'Ana Lima');
  igual('FINDONE inexistente', p.findOne({_id:'NAO_EXISTE'}), null);
  const proj = s.findOne({_id:'S01'}, {_id:0,nome:1,preco:1});
  igual('Campos da projecao', Object.keys(proj).sort(), ['nome','preco']);
  const agg = s.aggregate([{$match:{_id:'S01'}},{$project:{_id:0,servico:'$nome',valorReais:'$preco'}}]).toArray()[0];
  igual('PROJECT nome', agg.servico, 'Limpeza de pele');
  igual('PROJECT valor', agg.valorReais, 120);
  igual('GTE inclui limite', ids(s.find({ativo:true,preco:{$gte:200}}).sort({preco:1,_id:1})), ['S04','S05','S07']);
  igual('SIZE exato', ids(p.find({especialidades:{$size:2}}).sort({_id:1})), ['P01','P04','P06']);
  igual('ALL permite extras', ids(p.find({especialidades:{$all:['facial','corporal']}}).sort({_id:1})), ['P01','P03','P06']);
  igual('EXISTS inclui null', ids(p.find({email:{$exists:true}}).sort({_id:1})), ['P01','P03','P04','P06']);
  igual('EXISTS false', ids(p.find({email:{$exists:false}}).sort({_id:1})), ['P02','P05']);
  igual('SORT LIMIT', ids(s.find({ativo:true}).sort({preco:-1,_id:1}).limit(3)), ['S07','S05','S04']);
  igual('Paginacao', ids(s.find({ativo:true}).sort({preco:1,_id:1}).skip(3).limit(3)), ['S03','S04','S05']);
  igual('Filtro combinado', ids(p.find({ativo:true,experienciaAnos:{$gte:5},especialidades:{$all:['facial','corporal']},email:{$exists:true,$nin:[null,'']}}).sort({experienciaAnos:-1,_id:1}).limit(5)), ['P03','P01','P06']);
  igual('PRETTY preserva resultado', ids(s.find({_id:'S01'}).pretty()), ['S01']);
  print(total + ' verificacoes passaram.');
})();
