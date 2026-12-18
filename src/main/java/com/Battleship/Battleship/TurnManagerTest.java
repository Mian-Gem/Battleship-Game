
package com.Battleship.Battleship;

import com.Battleship.TurnManager;

public class TurnManagerTest {

    public static void main(String[] args) {

        TurnManager manager = new TurnManager();

        System.out.println("Initial Turn: " + manager.getCurrentTurn());

        System.out.println("Next Turn: " + manager.nextTurn());

        System.out.println("Next Turn: " + manager.nextTurn());

        System.out.println("Next Turn: " + manager.nextTurn());
    }
}
