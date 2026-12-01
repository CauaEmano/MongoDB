/**
 * Demonstração de consultas preservada da origin/main durante o merge.
 * Executar antes de 02-consultas-selecao.js e 02.5-verificar.js.
 * Usa clinica_estetica_g4_demo e seu esquema original; não altera clinica_estetica.
 */
(() => {
  const demo = db.getSiblingDB('clinica_estetica_g4_demo');
  const profissionais = [
    {_id:'P01', nome:'Ana Lima', ativo:true, especialidades:['facial','corporal'], experienciaAnos:8, email:'ana@example.com'},
    {_id:'P02', nome:'Bruno Costa', ativo:true, especialidades:['corporal'], experienciaAnos:5},
    {_id:'P03', nome:'Carla Souza', ativo:true, especialidades:['facial','corporal','depilacao'], experienciaAnos:10, email:'carla@example.com'},
    {_id:'P04', nome:'Diego Alves', ativo:false, especialidades:['facial','depilacao'], experienciaAnos:3, email:null},
    {_id:'P05', nome:'Elisa Rocha', ativo:true, especialidades:[], experienciaAnos:1},
    {_id:'P06', nome:'Fabio Melo', ativo:true, especialidades:['facial','corporal'], experienciaAnos:6, email:'fabio@example.com'}
  ];
  const servicos = [
    {_id:'S01', nome:'Limpeza de pele', categoria:'facial', preco:120, duracaoMinutos:60, ativo:true, profissionaisIds:['P01','P03']},
    {_id:'S02', nome:'Hidratacao facial', categoria:'facial', preco:150, duracaoMinutos:45, ativo:true, profissionaisIds:['P01','P06']},
    {_id:'S03', nome:'Massagem relaxante', categoria:'corporal', preco:180, duracaoMinutos:60, ativo:true, profissionaisIds:['P02','P03']},
    {_id:'S04', nome:'Drenagem linfatica', categoria:'corporal', preco:200, duracaoMinutos:60, ativo:true, profissionaisIds:['P01','P02','P06']},
    {_id:'S05', nome:'Depilacao', categoria:'depilacao', preco:250, duracaoMinutos:40, ativo:true, profissionaisIds:['P03']},
    {_id:'S06', nome:'Peeling cosmetico', categoria:'facial', preco:200, duracaoMinutos:30, ativo:false, profissionaisIds:['P01']},
    {_id:'S07', nome:'Revitalizacao facial', categoria:'facial', preco:300, duracaoMinutos:60, ativo:true, profissionaisIds:['P03','P06']},
    {_id:'S08', nome:'Massagem localizada', categoria:'corporal', preco:150, duracaoMinutos:30, ativo:true, profissionaisIds:['P02']}
  ];
  for (const [nome, docs] of [['profissionais', profissionais], ['servicos', servicos]]) {
    for (const doc of docs) demo.getCollection(nome).updateOne({_id:doc._id}, {$setOnInsert:doc}, {upsert:true});
  }
  print('Base ficticia preparada em clinica_estetica_g4_demo. Documentos existentes preservados.');
})();
