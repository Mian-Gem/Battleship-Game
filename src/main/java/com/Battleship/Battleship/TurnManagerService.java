
package com.Battleship.Battleship;

import org.springframework.stereotype.Service;

import com.Battleship.TurnManager;

@Service
public class TurnManagerService {

    private final TurnManager turnManager = new TurnManager();

    public String getCurrentTurn() {
        return turnManager.getCurrentTurn();
    }

    public String nextTurn() {
        return turnManager.nextTurn();
    }

    public boolean isPlayerTurn() {
        return turnManager.isPlayerTurn();
    }

    public void resetTurns() {
        turnManager.resetTurns();
    }
}
