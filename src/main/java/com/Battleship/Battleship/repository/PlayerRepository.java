
package com.Battleship.Battleship.repository;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository 
public class PlayerRepository {

    private final JdbcTemplate jdbcTemplate;

    public PlayerRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Long createPlayer(String playerName) {
        jdbcTemplate.update(
            "INSERT INTO PLAYERS (PLAYER_NAME) VALUES (?)",
            playerName
        );

        return jdbcTemplate.queryForObject(
            "SELECT MAX(ID) FROM PLAYERS WHERE PLAYER_NAME = ?",
            Long.class,
            playerName
        );
    }

    public void updateStats(Long playerId, String result) {
        if ("WIN".equalsIgnoreCase(result)) {
            jdbcTemplate.update(
                "UPDATE PLAYERS SET TOTAL_GAMES = TOTAL_GAMES + 1, WINS = WINS + 1 WHERE ID = ?",
                playerId
            );
        } else {
            jdbcTemplate.update(
                "UPDATE PLAYERS SET TOTAL_GAMES = TOTAL_GAMES + 1, LOSSES = LOSSES + 1 WHERE ID = ?",
                playerId
            );
        }
    }

    public List<Map<String, Object>> getLeaderboard() {
        return jdbcTemplate.queryForList(
            "SELECT * FROM PLAYERS ORDER BY WINS DESC, TOTAL_GAMES ASC"
        );
    }
}
