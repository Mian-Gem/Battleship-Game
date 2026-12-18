
package com.Battleship.Battleship;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/history")
public class MoveHistoryController {

    private final MoveHistoryService moveHistoryService;

    public MoveHistoryController(MoveHistoryService moveHistoryService) {
        this.moveHistoryService = moveHistoryService;
    }

    // Add move
    @PostMapping("/add")
    public String addMove(@RequestParam String move) {
        moveHistoryService.addMove(move);
        return "Move added: " + move;
    }

    // Undo latest move
    @PostMapping("/undo")
    public String undoMove() {
        String move = moveHistoryService.undoMove();

        return move == null
                ? "No moves available to undo."
                : "Undone move: " + move;
    }

    // Get latest move
    @GetMapping("/latest")
    public String getLatestMove() {
        String move = moveHistoryService.getLatestMove();

        return move == null
                ? "No moves available."
                : move;
    }

    // Get complete history
    @GetMapping("/all")
    public List<String> getHistory() {
        return moveHistoryService.getHistory();
    }

    // Get history size
    @GetMapping("/size")
    public int getHistorySize() {
        return moveHistoryService.getHistorySize();
    }

    // Check if history is empty
    @GetMapping("/empty")
    public boolean isHistoryEmpty() {
        return moveHistoryService.isHistoryEmpty();
    }

    // Clear history
    @PostMapping("/clear")
    public String clearHistory() {
        moveHistoryService.clearHistory();
        return "Move history cleared.";
    }
}
