
package com.Battleship.Battleship.service;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.Battleship.Battleship.repository.GameHistoryRepository;
import com.Battleship.Battleship.repository.PlayerRepository;

@Service
public class GameService {

    private final PlayerRepository playerRepository;
    private final GameHistoryRepository historyRepository;

    public GameService(
            PlayerRepository playerRepository,
            GameHistoryRepository historyRepository) {

        this.playerRepository = playerRepository;
        this.historyRepository = historyRepository;
    }

    // Create new player
    public Long createPlayer(String playerName) {

        if (playerName == null || playerName.isBlank()) {
            throw new IllegalArgumentException("Player name is required");
        }

        return playerRepository.createPlayer(playerName.trim());
    }

    // Save game result and update player statistics
    @Transactional
    public void recordGame(Long playerId, String result) {

        if (!"WIN".equalsIgnoreCase(result)
                && !"LOSS".equalsIgnoreCase(result)) {
            throw new IllegalArgumentException("Invalid game result");
        }

        playerRepository.updateStats(playerId, result);
        historyRepository.saveGame(playerId, result);
    }

    // Get leaderboard
    public List<Map<String, Object>> getLeaderboard() {
        return playerRepository.getLeaderboard();
    }

    // Get specific player history
    public List<Map<String, Object>> getPlayerHistory(Long playerId) {
        return historyRepository.getPlayerHistory(playerId);
    }

    // Get all game history
    public List<Map<String, Object>> getAllHistory() {
        return historyRepository.getAllHistory();
    }
}
