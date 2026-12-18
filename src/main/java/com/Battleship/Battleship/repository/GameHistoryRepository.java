
package com.Battleship.Battleship.repository;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class GameHistoryRepository {

    private final JdbcTemplate jdbcTemplate;

    public GameHistoryRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void saveGame(Long playerId, String result) {
        jdbcTemplate.update(
            "INSERT INTO GAME_HISTORY (PLAYER_ID, RESULT) VALUES (?, ?)",
            playerId,
            result.toUpperCase()
        );
    }

    public List<Map<String, Object>> getPlayerHistory(Long playerId) {
        return jdbcTemplate.queryForList(
            "SELECT * FROM GAME_HISTORY WHERE PLAYER_ID = ? ORDER BY PLAYED_AT DESC",
            playerId
        );
    }

    public List<Map<String, Object>> getAllHistory() {
        return jdbcTemplate.queryForList(
            "SELECT * FROM GAME_HISTORY ORDER BY PLAYED_AT DESC"
        );
    }
}
