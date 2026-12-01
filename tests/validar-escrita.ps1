param(
  [string]$Mongosh = "mongosh",
  [string]$Servidor = "mongodb://localhost:27017"
)
$ErrorActionPreference = "Stop"
$projeto = Split-Path $PSScriptRoot -Parent
$bancoTeste = "clinica_estetica_testes_" + [DateTime]::UtcNow.ToString("yyyyMMddHHmmssfff")
$arquivoTemporario = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString() + ".js")
$evidencia = Join-Path $projeto "outputs/01-validacao-escrita.txt"
$linhas = [Collections.Generic.List[string]]::new()
function Registrar([string]$Texto) {
  $linhas.Add($Texto)
  Write-Output $Texto
}
function Executar([string]$Codigo, [string]$Banco) {
  [IO.File]::WriteAllText($arquivoTemporario, $Codigo, [Text.UTF8Encoding]::new($false))
  $saida = & $Mongosh ($Servidor.TrimEnd('/') + "/" + $Banco) --quiet --file $arquivoTemporario
  $codigoSaida = $LASTEXITCODE
  foreach ($linha in $saida) { Registrar ([string]$linha) }
  if ($codigoSaida -ne 0) { throw "mongosh falhou: $codigoSaida" }
}
function Snapshot([string]$Banco) {
  $codigo = 'print("AUDIT_SNAPSHOT:"+JSON.stringify(db.getCollectionNames().sort().map(n=>({nome:n,docs:db.getCollection(n).find().sort({_id:1}).toArray(),indices:db.getCollection(n).getIndexes()}))))'
  [IO.File]::WriteAllText($arquivoTemporario, $codigo, [Text.UTF8Encoding]::new($false))
  $saida = & $Mongosh ($Servidor.TrimEnd('/') + "/" + $Banco) --quiet --file $arquivoTemporario
  if ($LASTEXITCODE -ne 0) { throw "Falha no snapshot." }
  $json = @($saida | Where-Object { $_.StartsWith("AUDIT_SNAPSHOT:") })
  if ($json.Count -ne 1) { throw "Snapshot ausente ou ambíguo." }
  return $json[0]
}
try {
  Registrar ("Execucao UTC: " + [DateTime]::UtcNow.ToString("o"))
  Registrar ("Banco isolado mantido para inspecao: " + $bancoTeste)
  Registrar ("SHA256 do setup: " + (Get-FileHash (Join-Path $projeto "scripts/01-setup-e-escrita.js") -Algorithm SHA256).Hash)
  $originalAntes = Snapshot "clinica_estetica"
  Executar 'printjson({ping:db.runCommand({ping:1}).ok,versao:db.version()})' "admin"
  $fonte = Get-Content -Raw -Encoding UTF8 (Join-Path $projeto "scripts/01-setup-e-escrita.js")
  $cargaTeste = $fonte.Replace('db.getSiblingDB("clinica_estetica")', ('db.getSiblingDB("' + $bancoTeste + '")'))
  if ($cargaTeste -eq $fonte) { throw "Nao foi possivel isolar a carga." }
  $instrumentado = [regex]::Replace($cargaTeste, '(?m)^// ====== ESCRITA[^\r\n]*', [System.Text.RegularExpressions.MatchEvaluator]{ param($m) @'
print("ANTES DAS ATUALIZACOES");
printjson({preco:db.servicos.findOne({_id:"srv_003"}).preco_base,corporal:db.servicos.find({categoria:"corporal"},{preco_base:1}).sort({_id:1}).toArray(),cancelamento:db.agendamentos.findOne({_id:"agd_018"}),tags:db.servicos.findOne({_id:"srv_001"}).tags});
// ====== ESCRITA ======
'@ })
  $instrumentado = $instrumentado.Replace('db.pacotes_rascunho.renameCollection("pacotes_sazonais");', @'
const antesRename=db.pacotes_rascunho.find().sort({_id:1}).toArray();
db.pacotes_rascunho.renameCollection("pacotes_sazonais");
exigir(JSON.stringify(antesRename)===JSON.stringify(db.pacotes_sazonais.find().sort({_id:1}).toArray()),"Rename alterou documentos.");
printjson({operacao:"RENAMECOLLECTION",antes:antesRename,depois:db.pacotes_sazonais.find().sort({_id:1}).toArray(),origem_ausente:!db.getCollectionNames().includes("pacotes_rascunho"),pacotes_permanentes:db.pacotes.countDocuments({})});
'@)
  $testes = Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot "validar-escrita.js")
  Executar ($instrumentado + "`n" + $testes) $bancoTeste
  $testeAntes = Snapshot $bancoTeste
  $reexecucao = 'try {' + "`n" + $cargaTeste + "`n" + 'throw new Error("Reexecucao indevidamente aceita"); } catch (erro) { if (!erro.message.includes("Carga interrompida")) throw erro; print("REEXECUCAO RECUSADA: " + erro.message); }'
  Executar $reexecucao $bancoTeste
  if ((Snapshot $bancoTeste) -ne $testeAntes) { throw "Reexecucao alterou dados." }
  Registrar "APROVADO: reexecucao recusada sem alterar documentos ou indices."
  if ((Snapshot "clinica_estetica") -ne $originalAntes) { throw "Base original alterada." }
  Registrar "APROVADO: base original preservada, incluindo documentos e indices."
  Registrar "RESULTADO FINAL: APROVADO."
} catch {
  Registrar ("RESULTADO FINAL: FALHOU: " + $_.Exception.Message)
  throw
} finally {
  [IO.File]::WriteAllLines($evidencia, $linhas, [Text.UTF8Encoding]::new($false))
  if (Test-Path -LiteralPath $arquivoTemporario) { Remove-Item -LiteralPath $arquivoTemporario }
}
