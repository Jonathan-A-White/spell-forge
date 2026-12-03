Feature: The Times tables screen
  Math has a Times tables screen: the tables from x0 to x12 in a list, each one solid, learning or locked. A grown-up's tick in Grown-ups
  opens a table; a table that is not open says what it waits for. Three chips (Any, Solid and frontier, Solid only) change the list.
  Learn on an open table shows its 13 rows with their products, and a tap on a row says it out loud. Tries are kept for a table, not a
  fact, so the filter works on the list of tables.

  Scenario: AC1: The list shows 13 tables, x0 to x12
    Given a child whose grown-up has opened no table
    When the Times tables screen opens
    Then the list shows 13 tables, from x0 to x12

  Scenario: AC2: A table that is not open shows locked, with its reason
    Given a child whose grown-up has opened the tables "1, 2 and 3"
    When the Times tables screen opens
    Then x4 shows locked and says "Opens when x3 is solid"
    And x4 has no Learn button

  Scenario: AC2: A table the grown-up ticked is open
    Given a child whose grown-up has opened the tables "1, 2 and 3"
    When the Times tables screen opens
    Then x3 is open and says "Learning"
    And x3 has a Learn button

  Scenario: AC2: A table the child has made solid says so
    Given a child whose grown-up has opened the tables "1 and 2", with x1 solid
    When the Times tables screen opens
    Then x1 is open and says "Solid"
    And x2 is open and says "Learning"

  Scenario: AC3: The filter has three chips, and Solid and frontier is chosen first
    Given a child whose grown-up has opened the tables "1 and 2", with x1 solid
    When the Times tables screen opens
    Then the chips are "Any", "Solid and frontier" and "Solid only", with "Solid and frontier" chosen
    And the list shows 13 tables, from x0 to x12
    And x5 shows locked and says "Opens when x2 is solid"

  Scenario: AC3: The chip Any shows every table, the ones not open as not yet
    Given a child whose grown-up has opened the tables "1 and 2", with x1 solid
    When the Times tables screen opens
    And the chip "Any" is tapped
    Then the list shows 13 tables, from x0 to x12
    And x5 says "Not yet"

  Scenario: AC3: The chip Solid only shows only the tables that are solid
    Given a child whose grown-up has opened the tables "1 and 2", with x1 solid
    When the Times tables screen opens
    And the chip "Solid only" is tapped
    Then the list shows only x1

  Scenario: AC3: The chip Solid and frontier brings the list back
    Given a child whose grown-up has opened the tables "1 and 2", with x1 solid
    When the Times tables screen opens
    And the chip "Solid only" is tapped
    And the chip "Solid and frontier" is chosen again
    Then the list shows 13 tables, from x0 to x12
    And x2 is open and says "Learning"

  Scenario: AC3: Learn on a table shows 13 rows with their products
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Learn is tapped on x4
    Then Learn shows 13 rows, from "4 × 0" to "4 × 12"
    And the row "4 × 7" shows the product 28

  Scenario: AC3: A tap on a row of Learn says the row out loud
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Learn is tapped on x4
    And the row "4 × 7" is tapped
    Then "4 times 7 is 28" is said out loud

  Scenario: AC3: Back from Learn is the list again
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Learn is tapped on x4
    And the back arrow is tapped
    Then the list shows 13 tables, from x0 to x12

  Scenario: AC3: Learn tells the tutor where the child is, and never the products
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Learn is tapped on x4
    Then the tutor is told the child is on "Times tables" studying the 4 times table
    And the tutor is not told a product

  Scenario: AC2: The way in from Math is a Times tables button
    Given a phone that holds the profile "Rowan"
    When SpellForge opens
    And the tutor says go to "maths-home"
    And "Times tables" is tapped
    Then the screen "Times tables" is shown
    And the list shows 13 tables, from x0 to x12

  # Drill and Fill (mw-g2cslw4.5): practice on an open table. Drill blanks the products and the child answers each row by number tiles (or by
  # voice), checked by the phone and never self-graded; Fill lays the products as shuffled tiles to place in their rows. Neither makes a table solid.

  Scenario: AC1: Drill blanks the products and a right answer by number tiles marks the row
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Drill is tapped on x4
    And the row "4 × 7" is tapped
    And the answer "28" is built from the tiles
    And Check is tapped
    Then the row "4 × 7" is marked right and shows the product 28
    And Drill shows 13 rows, from "4 × 0" to "4 × 12", and the other 12 show no product

  Scenario: AC2: A wrong answer in Drill shows the hint and does not mark the row
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Drill is tapped on x4
    And the row "4 × 7" is tapped
    And the answer "30" is built from the tiles
    And Check is tapped
    Then the hint "Skip count by either number" is shown
    And the row "4 × 7" is not marked right and shows no product

  Scenario: AC2: Drill scores N of M, and Drill the missed again asks only the missed rows
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Drill is tapped on x4
    And every row is answered, getting "4 × 3" and "4 × 5" wrong
    Then the score reads "11 of 13"
    When Drill the missed again is tapped
    Then only the rows "4 × 3" and "4 × 5" are asked
    And every other row shows its product

  Scenario: AC3: A Drill run that is all right is scored and leaves the table as it was
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Drill is tapped on x4
    And every row is answered, getting no row wrong
    Then the score reads "13 of 13"
    And Drill the missed again is not offered

  Scenario: AC3: Drill tells the tutor where the child is, and never the products
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Drill is tapped on x4
    Then the tutor is told the child is on "Times tables" drilling the 4 times table
    And the tutor is not told a product

  Scenario: AC3: Fill lays the products as tiles, and a wrong tile goes back while a right one stays in its row
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Fill is tapped on x4
    And the tile "28" is tapped
    And the row "4 × 6" is tapped
    Then the row "4 × 6" is still empty and the tile "28" is still on the tray
    When the tile "24" is tapped instead
    And the row "4 × 6" is tapped with it
    Then the row "4 × 6" shows 24 and stays filled
    And the tray has 12 tiles
