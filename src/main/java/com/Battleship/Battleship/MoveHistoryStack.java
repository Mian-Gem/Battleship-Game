
package com.Battleship.Battleship;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

public class MoveHistoryStack {

    private final Deque<String> moveStack = new ArrayDeque<>();

    // Push: Save new move
    public void pushMove(String move) {
        moveStack.push(move);
    }

    // Pop: Remove latest move
    public String popMove() {
        return moveStack.isEmpty() ? null : moveStack.pop();
    }

    // Peek: View latest move
    public String peekMove() {
        return moveStack.isEmpty() ? null : moveStack.peek();
    }

    // Get all moves (latest first)
    public List<String> getHistory() {
        return new ArrayList<>(moveStack);
    }

    // Check whether stack is empty
    public boolean isEmpty() {
        return moveStack.isEmpty();
    }

    // Stack size
    public int size() {
        return moveStack.size();
    }

    // Clear all moves
    public void clearHistory() {
        moveStack.clear();
    }
}
