# P4.25 zero-touch run: headless orchestrator.
# Run from the repo root:  powershell -ExecutionPolicy Bypass -File .claude/plans/p4.25-run.ps1
$ErrorActionPreference = 'Stop'
$root = 'C:\Users\ajay\OneDrive\Desktop\Happy-Coder\SevaPremi'
$plan = "$root\.claude\plans\p4.25-phone-losses.md"
$log  = "$root\.claude\plans\p4.25-run.log"

# Pull the orchestrator prompt straight out of the plan, so the two can't drift apart.
$text  = Get-Content $plan -Raw -Encoding utf8
$start = $text.IndexOf('> **P4.25 orchestrator (zero-touch).**')
$end   = $text.IndexOf('### Fully headless alternative')
if ($start -lt 0 -or $end -lt 0) { throw 'Orchestrator prompt not found in the plan' }
$prompt = ($text.Substring($start, $end - $start) -split "`n" | ForEach-Object { $_ -replace '^> ?', '' }) -join "`n"
$prompt += "`n`nHeadless run: nobody is watching. If a tool is refused, don't retry it; note it in the final table and carry on."

$tools = @(
  'Read','Edit','Write','Glob','Grep','WebSearch','WebFetch','Agent','Skill',
  'Bash(pnpm:*)','Bash(git:*)','Bash(gh:*)','Bash(curl:*)','Bash(grep:*)','Bash(sleep:*)','Bash(cat:*)','Bash(ls:*)'
) -join ','

Set-Location $root
claude -p $prompt --model claude-sonnet-5 --permission-mode acceptEdits --allowedTools $tools |
  Tee-Object -FilePath $log
if ($LASTEXITCODE -ne 0) { Write-Error "Orchestrator exited $LASTEXITCODE; see $log" }
