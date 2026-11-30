# MoneyTrack Backend — Java Spring Boot

A REST API backend for the MoneyTrack personal finance app.  
Built with **Spring Boot 3** + **H2 database** (file-based, no installation needed).

---

## 📁 Project Structure

```
backend/
├── pom.xml                              ← Maven config (dependencies)
├── src/main/
│   ├── java/com/moneytrack/
│   │   ├── MoneyTrackApplication.java   ← Entry point (main)
│   │   ├── config/
│   │   │   └── CorsConfig.java          ← CORS (allows frontend to call API)
│   │   ├── model/
│   │   │   ├── Transaction.java         ← Database entity
│   │   │   ├── Budget.java              ← Database entity
│   │   │   └── AppSettings.java         ← Database entity
│   │   ├── repository/
│   │   │   ├── TransactionRepository.java
│   │   │   ├── BudgetRepository.java
│   │   │   └── SettingsRepository.java
│   │   ├── service/
│   │   │   └── MoneyTrackService.java   ← Business logic
│   │   └── controller/
│   │       ├── TransactionController.java
│   │       ├── BudgetController.java
│   │       └── SettingsController.java  ← also has /health and /stats
│   └── resources/
│       └── application.properties       ← Server config
└── data/
    └── moneytrack.mv.db                 ← Auto-created H2 database file
```

---

## 🚀 How to Run

### Requirements
- **Java 17+** — Download from https://adoptium.net
- **Maven 3.6+** — Download from https://maven.apache.org/download.cgi

### Security (important for public/demo use)
- Default demo account: `admin / admin123` (seeded on first run). **Change the password immediately** after first login.
- H2 console is enabled for local debugging, but `web-allow-others` is set to `false` by default for safety. Only enable it on a trusted local network.
- Do **not** commit `backend/data/*.mv.db`, `*.trace.db`, or `target/`. A `.gitignore` is included.

### Check you have them:
```bash
java -version
mvn -version
```

### Start the backend:
```bash
# Navigate to backend folder
cd "c:\Users\User\APPSHAH\MY APP MONEY TRACKER\MONEY TRACKING\backend"

# Download dependencies and start server
mvn spring-boot:run
```

You should see:
```
╔══════════════════════════════════════════╗
║   MoneyTrack Backend is RUNNING! 🚀      ║
║   API  →  http://localhost:8080/api      ║
║   DB   →  http://localhost:8080/h2-console║
╚══════════════════════════════════════════╝
```

### Then open the frontend:
Open `APPSHAH\MY APP MONEY TRACKER\MONEY TRACKING\index.html` in your browser — it will automatically connect.

---

## 📡 REST API Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/health` | Check if backend is running |
| GET | `/api/transactions` | Get all transactions |
| GET | `/api/transactions?month=2026-11` | Get by month |
| POST | `/api/transactions` | Add transaction |
| DELETE | `/api/transactions/{id}` | Delete one |
| DELETE | `/api/transactions/all` | Delete all |
| GET | `/api/budgets` | Get all budgets |
| GET | `/api/budgets?month=2026-11` | Get by month |
| POST | `/api/budgets` | Set/update budget |
| DELETE | `/api/budgets/{id}` | Delete one |
| DELETE | `/api/budgets/all` | Delete all |
| GET | `/api/settings` | Get settings |
| PUT | `/api/settings` | Update settings |
| GET | `/api/stats?month=2026-11` | Monthly summary stats |

---

## 🗄️ Database (H2 Console)

View your data in browser at: http://localhost:8080/h2-console

```
JDBC URL:  jdbc:h2:file:./data/moneytrack
Username:  moneytrack
Password:  (leave empty)
```

---

## 📦 Build Executable JAR

```bash
mvn package
# Creates: target/moneytrack-backend-1.0.0.jar

# Run anywhere with:
java -jar target/moneytrack-backend-1.0.0.jar
```

---

## 🔧 Offline Mode

The frontend **works without the backend** — data is saved to localStorage.  
When backend starts, it automatically syncs. No data is lost.
