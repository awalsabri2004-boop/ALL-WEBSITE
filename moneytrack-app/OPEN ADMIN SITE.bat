@echo off
title Open MoneyTrack Admin Site
echo Opening the MoneyTrack admin site (H2 Console)...
start "" http://localhost:8080/h2-console
echo.
echo In the page that opens, type:
echo   JDBC URL:  jdbc:h2:file:./data/moneytrack
echo   User Name: moneytrack
echo   Password:  (leave empty)
echo.
echo Then click the green Connect button.
ping -n 7 127.0.0.1 >nul
