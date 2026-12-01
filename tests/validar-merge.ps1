param([string]$Mongosh = "mongosh")
$ErrorActionPreference = "Stop"
$projeto = Split-Path $PSScriptRoot -Parent
$temporario = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString() + ".js")
$saidaFinal = [Collections.Generic.List[string]]::new()
$bancoPrincipal = ((Get-Content -Encoding UTF8 (Join-Path $projeto "outputs/01-validacao-escrita.txt") |
  Where-Object { $_ -like 'Banco isolado mantido*' }) -split ': ')[-1]
if ($bancoPrincipal -notmatch '^clinica_estetica_testes_\d+$') { throw "Execute validar-escrita.ps1 antes." }
$bancoDemo = $bancoPrincipal + "_demo"
function Rodar([string]$Codigo, [string]$Banco) {
  [IO.File]::WriteAllText($temporario, $Codigo, [Text.UTF8Encoding]::new($false))
  $saida = & $Mongosh ("mongodb://localhost:27017/" + $Banco) --quiet --file $temporario
  $exitCode = $LASTEXITCODE
  foreach ($linha in $saida) { $saidaFinal.Add([string]$linha); Write-Output $linha }
  if ($exitCode -ne 0) { throw "Falha na integracao: mongosh retornou $exitCode" }
}
function Capturar([string]$Banco) {
  $codigo = 'print("SNAPSHOT:"+JSON.stringify(db.getCollectionNames().sort().map(n=>({nome:n,docs:db.getCollection(n).find().sort({_id:1}).toArray(),indices:db.getCollection(n).getIndexes()}))))'
  [IO.File]::WriteAllText($temporario, $codigo, [Text.UTF8Encoding]::new($false))
  $saida = & $Mongosh ("mongodb://localhost:27017/" + $Banco) --quiet --file $temporario
  if ($LASTEXITCODE -ne 0) { throw "Falha no snapshot." }
  $snapshot = @($saida | Where-Object { $_.StartsWith('SNAPSHOT:') })
  if ($snapshot.Count -ne 1) { throw "Snapshot ausente." }
  return $snapshot[0]
}
try {
  $saidaFinal.Add("Execucao UTC: " + [DateTime]::UtcNow.ToString("o"))
  $saidaFinal.Add("Banco principal isolado: " + $bancoPrincipal)
  $saidaFinal.Add("Banco demo isolado: " + $bancoDemo)
  $antesPrincipal = Capturar "clinica_estetica"
  $antesDemo = Capturar "clinica_estetica_g4_demo"
  $antesTeste = Capturar $bancoPrincipal
  $demo = (Get-Content -Raw -Encoding UTF8 (Join-Path $projeto "scripts/01-demo-consultas.js")).Replace('clinica_estetica_g4_demo', $bancoDemo)
  Rodar $demo $bancoDemo
  $demoAntes = Capturar $bancoDemo
  Rodar $demo $bancoDemo
  if ((Capturar $bancoDemo) -ne $demoAntes) { throw "Seed demo nao e repetivel." }
  foreach ($nome in @('02-demo-selecao.js', '02.5-verificar.js')) {
    $codigo = (Get-Content -Raw -Encoding UTF8 (Join-Path $projeto ("scripts/" + $nome))).Replace('clinica_estetica_g4_demo', $bancoDemo)
    Rodar $codigo $bancoDemo
  }
  $selecao = (Get-Content -Raw -Encoding UTF8 (Join-Path $projeto "scripts/02-consultas-selecao.js")).Replace('db.getSiblingDB("clinica_estetica")', ('db.getSiblingDB("' + $bancoPrincipal + '")'))
  $captura = @'
const grupos = [];
function titulo() { grupos.push([]); }
function registrar(valor) { grupos[grupos.length - 1].push(valor); }
'@
  $checagem = @'
if (JSON.stringify(grupos.map(g => g.length)) !== "[1,4,5,1,3,2,2]" ||
    grupos[0][0]._id !== "cli_001" || grupos[3][0] !== 13)
  throw Error("Resultados inesperados em UC11–UC17");
print("UC11–UC17 aprovados");
'@
  Rodar ($captura + "`n" + $selecao.Replace('print(', 'titulo(').Replace('printjson(', 'registrar(') + "`n" + $checagem) $bancoPrincipal
  $codigo03 = (Get-Content -Raw -Encoding UTF8 (Join-Path $projeto "scripts/03-busca-filtros-expressoes.js")).Replace('db.getSiblingDB("clinica_estetica")', ('db.getSiblingDB("' + $bancoPrincipal + '")'))
  $codigo03 = $codigo03.Replace('.forEach(doc => printjson(doc));', ';')
  # Consumir os cursores para executar inclusive as expressoes no servidor.
  $codigo03 = [regex]::Replace($codigo03, '(db\.\w+\.find\([\s\S]*?\.pretty\(\))\s*;', 'integrationResults.push(($1).toArray());')
  $codigo03 = [regex]::Replace($codigo03, '(db\.\w+\.aggregate\(\[[\s\S]*?\]\))\s*;?', 'integrationResults.push(($1).toArray());')
  $verificacao03 = @'
const contagens=integrationResults.map(r=>r.length);
if(JSON.stringify(contagens)!=="[3,10,6,13,8]")throw Error("Resultados inesperados no script 03: "+JSON.stringify(contagens));
printjson({script:"03",consultas:["UC18","UC19","UC20","UC21","UC22"],contagens,resultado:"APROVADO"});
'@
  Rodar ('const integrationResults=[];' + "`n" + $codigo03 + "`n" + $verificacao03) $bancoPrincipal
  $codigo04 = Get-Content -Raw -Encoding UTF8 (Join-Path $projeto "scripts/04-agregacoes-lookup.js")
  $codigo04 = $codigo04.Replace('db.getSiblingDB("clinica_estetica")', ('db.getSiblingDB("' + $bancoPrincipal + '")')).Replace('.forEach(doc => printjson(doc));', ';')
  $codigo04 = [regex]::Replace($codigo04, '(db\.\w+\.aggregate\(\[[\s\S]*?\]\))\s*;?', 'integrationResults.push(($1).toArray());')
  $verificacao04 = @'
const contagens=integrationResults.map(r=>r.length);
if(JSON.stringify(contagens)!=="[5,5,22,3,10]")throw Error("Resultados inesperados no script 04: "+JSON.stringify(contagens));
if(integrationResults[2].some(a=>!a.nome_cliente||!a.nome_profissional))throw Error("Lookup sem vinculo");
printjson({script:"04",contagens,resultado:"APROVADO"});
'@
  Rodar ('const integrationResults=[];' + "`n" + $codigo04 + "`n" + $verificacao04) $bancoPrincipal
  if ((Capturar $bancoPrincipal) -ne $antesTeste) { throw "Consultas alteraram a carga principal de teste." }
  if ((Capturar $bancoDemo) -ne $demoAntes) { throw "Consultas alteraram a demo de teste." }
  if ((Capturar "clinica_estetica") -ne $antesPrincipal -or (Capturar "clinica_estetica_g4_demo") -ne $antesDemo) { throw "Bases existentes alteradas." }
  $saidaFinal.Add("APROVADO: seed demo repetivel; consultas nao alteraram as cargas; ambas as bases existentes preservadas.")
  $saidaFinal.Add("RESULTADO FINAL: APROVADO.")
} catch {
  $saidaFinal.Add("RESULTADO FINAL: FALHOU: " + $_.Exception.Message)
  throw
} finally {
  [IO.File]::WriteAllLines((Join-Path $projeto "outputs/01-validacao-merge.txt"), $saidaFinal, [Text.UTF8Encoding]::new($false))
  if (Test-Path -LiteralPath $temporario) { Remove-Item -LiteralPath $temporario }
}
