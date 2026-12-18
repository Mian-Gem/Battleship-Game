
package com.Battleship.Battleship.controller;

import com.Battleship.Battleship.service.GameService;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/database")
@CrossOrigin
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @PostMapping("/player")
    public Map<String, Object> createPlayer(
            @RequestParam String name) {

        Long playerId = gameService.createPlayer(name);

        return Map.of(
            "message", "Player created successfully",
            "playerId", playerId
        );
    }

    @PostMapping("/result")
    public Map<String, String> saveResult(
            @RequestParam Long playerId,
            @RequestParam String result) {

        gameService.recordGame(playerId, result);

        return Map.of("message", "Game result saved successfully");
    }

    @GetMapping("/leaderboard")
    public List<Map<String, Object>> leaderboard() {
        return gameService.getLeaderboard();
    }

    @GetMapping("/history/{playerId}")
    public List<Map<String, Object>> playerHistory(
            @PathVariable Long playerId) {

        return gameService.getPlayerHistory(playerId);
    }

    @GetMapping("/history")
    public List<Map<String, Object>> allHistory() {
        return gameService.getAllHistory();
    }
}
