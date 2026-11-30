package com.moneytrack;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * MoneyTrack Backend — Entry Point
 *
 * Run with:  mvn spring-boot:run
 *         or java -jar target/moneytrack-backend-1.0.0.jar
 *
 * API available at: http://localhost:8080/api
 * H2 Console:       http://localhost:8080/h2-console
 */
@SpringBootApplication
public class MoneyTrackApplication {

    public static void main(String[] args) {
        SpringApplication.run(MoneyTrackApplication.class, args);
        System.out.println("\n╔══════════════════════════════════════════╗");
        System.out.println("║   MoneyTrack Backend is RUNNING! 🚀      ║");
        System.out.println("║   API  →  http://localhost:8080/api      ║");
        System.out.println("║   DB   →  http://localhost:8080/h2-console║");
        System.out.println("╚══════════════════════════════════════════╝\n");
    }
}
