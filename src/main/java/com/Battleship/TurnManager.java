
package com.Battleship;

import java.util.LinkedList;
import java.util.Queue;

public class TurnManager {

    private final Queue<String> turnQueue;

    public TurnManager() {
        turnQueue = new LinkedList<>();
        resetTurns();
    }

    public String getCurrentTurn() {
        return turnQueue.peek();
    }

    public String nextTurn() {
        String currentPlayer = turnQueue.poll();

        if (currentPlayer != null) {
            turnQueue.offer(currentPlayer);
        }

        return turnQueue.peek();
    }

    public boolean isPlayerTurn() {
        return "PLAYER".equals(turnQueue.peek());
    }

    public void resetTurns() {
        turnQueue.clear();
        turnQueue.offer("PLAYER");
        turnQueue.offer("COMPUTER");
    }
}
