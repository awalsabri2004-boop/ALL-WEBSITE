' MoneyTrack — one-click app launcher
' Starts the backend if needed, then opens the login page.
' Runs quietly so no black launcher window appears.

Option Explicit

Dim ws, cmd
Set ws = CreateObject("WScript.Shell")

cmd = "cmd /c ""C:\Users\User\APPSHAH\MY APP MONEY TRACKER\GO.bat"" < nul"
ws.Run cmd, 0, False
