
package com.Battleship.Battleship;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/turn")
public class TurnController {

    private final TurnManagerService turnManagerService;

    public TurnController(TurnManagerService turnManagerService) {
        this.turnManagerService = turnManagerService;
    }

    @GetMapping("/current")
    public String getCurrentTurn() {
        return turnManagerService.getCurrentTurn();
    }

    @PostMapping("/next")
    public String nextTurn() {
        return turnManagerService.nextTurn();
    }

    @PostMapping("/reset")
    public String resetTurns() {
        turnManagerService.resetTurns();
        return turnManagerService.getCurrentTurn();
    }
}
