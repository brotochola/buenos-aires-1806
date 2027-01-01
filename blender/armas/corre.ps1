# Corre un script en Blender sin ventana y con prioridad baja, para no molestar a quien usa la computadora.
#   powershell -File blender/armas/corre.ps1 chuza.py            (lo que siga pasa al script)
$b = (Get-ChildItem 'C:\Program Files\Blender Foundation\*\blender.exe' | Sort-Object FullName | Select-Object -Last 1).FullName
$a = @('--background', '--factory-startup', '--threads', '4', '--python-exit-code', '1', '--python', ('"' + (Join-Path $PSScriptRoot $args[0]) + '"'), '--') + @($args | Select-Object -Skip 1 | ForEach-Object { '"' + $_ + '"' })
$i = New-Object System.Diagnostics.ProcessStartInfo $b, ($a -join ' '); $i.UseShellExecute = $false; $i.CreateNoWindow = $true; $i.RedirectStandardOutput = $true
$p = [System.Diagnostics.Process]::Start($i); $p.PriorityClass = 'BelowNormal'; while ($null -ne ($l = $p.StandardOutput.ReadLine())) { $l }; $p.WaitForExit(); exit $p.ExitCode
