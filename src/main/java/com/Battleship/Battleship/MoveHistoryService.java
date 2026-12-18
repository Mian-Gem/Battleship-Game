
package com.Battleship.Battleship;

import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class MoveHistoryService {

    private final MoveHistoryStack moveHistoryStack =
            new MoveHistoryStack();

    // Add move to Stack
    public void addMove(String move) {
        moveHistoryStack.pushMove(move);
    }

    // Undo latest move using POP
    public String undoMove() {
        return moveHistoryStack.popMove();
    }

    // View latest move using PEEK
    public String getLatestMove() {
        return moveHistoryStack.peekMove();
    }

    // Get complete move history
    public List<String> getHistory() {
        return moveHistoryStack.getHistory();
    }

    // Get total moves
    public int getHistorySize() {
        return moveHistoryStack.size();
    }

    // Check if history is empty
    public boolean isHistoryEmpty() {
        return moveHistoryStack.isEmpty();
    }

    // Clear history
    public void clearHistory() {
        moveHistoryStack.clearHistory();
    }
}
