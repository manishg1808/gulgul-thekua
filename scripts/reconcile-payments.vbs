Option Explicit
Dim shell, files, scriptDir, phpExe, worker
Set shell = CreateObject("WScript.Shell")
Set files = CreateObject("Scripting.FileSystemObject")
scriptDir = files.GetParentFolderName(WScript.ScriptFullName)
phpExe = "C:\xampp\php\php.exe"
worker = files.BuildPath(scriptDir, "reconcile-payments.php")
shell.Run """" & phpExe & """ """ & worker & """", 0, True
