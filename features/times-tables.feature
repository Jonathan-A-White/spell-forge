Feature: The Times tables screen
  Math has a Times tables screen: the tables from x0 to x12 in a list, each one solid, learning or locked. A grown-up's tick in Grown-ups
  opens a table; a table that is not open says what it waits for. Three chips (Any, Solid and frontier, Solid only) change the list.
  Learn on an open table opens on cards, a sitting of two new facts and one card at a time, and the whole table, its 13 rows with their products, is one
  tap away; a tap on a row says it out loud. Tries are kept for a table, not a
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

  # Learn's cards (mw-r3lxnc9.15; docs/make-it-stick.md): a new fact shown and said, asked with its answer hidden, flipped, and marked by himself; then the
  # phone asks it on the number pad after one, two and three other cards, among facts he knows.

  Scenario: AC1: Learn on a table opens on one card, shown and said
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Learn is tapped on x4
    Then one card shows "4 × 1 = 4" and no rows are listed
    And "4 times 1 is 4" and "Now you say it." are said out loud, with no tap

  Scenario: AC3: My turn hides the answer, and the flip brings it back
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4", and who knows 4 × 0 to 4 × 6
    When the Times tables screen opens
    And Learn is tapped on x4
    And "My turn" is tapped on the card
    Then the card shows "4 × 7 = ?" and 28 is nowhere on the screen
    When "Flip" is tapped on the card
    Then the card shows "4 × 7 = 28"

  Scenario: AC1 (mw-r3lxnc9.11): After the flip the phone asks on the number pad, and a miss is tapped in
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4", and who knows 4 × 0 to 4 × 6
    When the Times tables screen opens
    And Learn is tapped on x4
    And he flips the card and says he got it
    And he answers the pad right
    Then the pad asks "4 × 7 = ?" and 28 is nowhere but on the digit tiles
    When he asks to be shown
    Then the card says "Tap it in." under "4 × 7 = 28"
    When he taps in "28"
    Then one card shows "4 × 9 = 36" and no rows are listed
    When he flips that card and says he got it
    Then the pad asks "4 × 7 = ?" again, after that one card

  Scenario: AC5 (mw-r3lxnc9.15): Learn runs a sitting of two new facts among facts he knows, and ends on one he got
    Given a child whose grown-up has opened the tables "1, 2, 3, 5 and 10", all solid but x3
    When the Times tables screen opens
    And Learn is tapped on x3
    Then one card shows "3 × 3 = 9" and no rows are listed
    When he answers every card right to the end
    Then the pad asked "3 × 0, 3 × 3, 3 × 1, 3 × 4, 3 × 3, 3 × 2, 3 × 4, 3 × 5, 3 × 3, 3 × 10, 3 × 4", in that order
    And the cards end with "You worked on 2 facts." and "See if they are still there tomorrow."
    And "3 × 3" and "3 × 4" are ticked as in for today
    When "Done" is tapped on the card
    Then the list shows 13 tables, from x0 to x12

  Scenario: AC3: The whole table of Learn shows 13 rows with their products
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Learn is tapped on x4
    And the whole table is opened
    Then Learn shows 13 rows, from "4 × 0" to "4 × 12"
    And the row "4 × 7" shows the product 28

  Scenario: AC3: A tap on a row of Learn says the row out loud
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Learn is tapped on x4
    And the whole table is opened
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

  # "Visualize it" in Drill (mw-g2cslw4.56): a missed row's banner has the button; the picture opens on the row's fact and closing it leaves the round as it was.

  Scenario: AC2 (mw-g2cslw4.56): A missed row in Drill, Visualize it, Done, and the round goes on
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Drill is tapped on x4
    And the row "4 × 7" is tapped
    And the answer "30" is built from the tiles
    And Check is tapped
    Then the button "Visualize it" is shown
    When the button "Visualize it" is tapped
    Then the playground shows "4 × 7 = 28"
    When Done is tapped in the playground
    Then the playground is gone and the row "4 × 7" is still missed and shows no product
    When the row "4 × 8" is answered with "32"
    Then the row "4 × 8" is marked right and shows the product 32

  Scenario: AC2: Drill counts the right and the missed, and Drill the ones I missed asks only the missed rows
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Drill is tapped on x4
    And every row is answered, getting "4 × 3" and "4 × 5" wrong
    Then the score reads "11 right, 2 missed"
    When Drill the ones I missed is tapped with 2 missed
    Then only the rows "4 × 3" and "4 × 5" are asked
    And every other row shows its product

  Scenario: AC3: A Drill run that is all right is scored and leaves the table as it was
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Drill is tapped on x4
    And every row is answered, getting no row wrong
    Then the score reads "13 right, 0 missed"
    And Drill the ones I missed is not offered

  Scenario: AC3: Drill tells the tutor where the child is, and never the products
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Drill is tapped on x4
    Then the tutor is told the child is on "Times tables" drilling the 4 times table
    And the tutor is not told a product

  Scenario: AC3: Fill lays the products as tiles, and a wrong tile goes back and marks its row missed while a right one stays in its row
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Fill is tapped on x4
    And the tile "28" is tapped
    And the row "4 × 6" is tapped
    Then the row "4 × 6" is missed and shows 24 and the tile "28" is still on the tray
    When the tile "20" is tapped instead
    And the row "4 × 5" is tapped with it
    Then the row "4 × 5" shows 20 and stays filled
    And the tray has 11 tiles

  # Ways in (mw-g2cslw4.6): a Times tables tile on Home, and, after a wrong times fact in Math or in a homework probe, a button that opens that table in
  # Drill with the row of the fact ringed. Drill, never Learn: it shows no product. A fact is a row of its table, either way round: the fact
  # 2 × 4 is the row "4 × 2" of the 4 times table.

  Scenario: AC3: Home has a Times tables tile that opens the list
    Given a phone that holds the profile "Rowan"
    When SpellForge opens
    And the Home tile "Times tables" is tapped
    Then the screen "Times tables" is shown
    And the list shows 13 tables, from x0 to x12

  Scenario: AC1: A wrong 2 × 4 in Math shows the button Practice the x4 table
    Given a phone that holds the profile "Rowan"
    And Math is asking "2 × 4 = ?" of the 4 times table
    When "2 × 4 = ?" is answered in Math with "9"
    Then the button "Practice the x4 table" is shown

  Scenario: AC1: A right 2 × 4 in Math shows no such button
    Given a phone that holds the profile "Rowan"
    And Math is asking "2 × 4 = ?" of the 4 times table
    When "2 × 4 = ?" is answered in Math with "8"
    Then no button "Practice the x4 table" is shown

  Scenario: AC1: A wrong answer to a problem that is not a times fact shows no such button
    Given a phone that holds the profile "Rowan"
    And Math is asking "What is 5 + 3?"
    When "What is 5 + 3?" is answered in Math with "9"
    Then no button "Practice the x4 table" is shown

  Scenario: AC1: The button opens x4 in Drill with the row of 2 × 4 ringed and no product shown
    Given a phone that holds the profile "Rowan"
    And Math is asking "2 × 4 = ?" of the 4 times table
    When "2 × 4 = ?" is answered in Math with "9"
    And the button "Practice the x4 table" is tapped
    Then Drill is shown on the 4 times table
    And the row "4 × 2" is ringed
    And the row "4 × 2" shows no product
    And Drill shows 13 rows, none of them showing a product

  Scenario: AC1: A table's Drill opened by hand rings no row
    Given a child whose grown-up has opened the tables "1, 2, 3 and 4"
    When the Times tables screen opens
    And Drill is tapped on x4
    Then no row is ringed

  Scenario: AC2: A wrong times fact in a homework probe shows the button Practice the x4 table
    Given a homework problem "2 × 4 = ?" that the tutor has probed
    Then the button "Practice the x4 table" is shown
    When the button "Practice the x4 table" is tapped
    Then the table to practise is 4, with the row "4 × 2" ringed

  Scenario: AC2: A homework problem that is not a times fact shows no such button
    Given a homework problem "A shop sells 24 apples in 3 bags. How many in each bag?" that the tutor has probed
    Then no button is offered to practise a table

  Scenario: AC2: A homework problem that is not yet probed shows no such button
    Given a homework problem "2 × 4 = ?" that the tutor has not yet answered
    Then no button is offered to practise a table

  # "Make x4 solid" (mw-g2cslw4.43): the Times tables list has a quiet button on every open table that is not solid. It opens Math, aimed at that table: the heading
  # names it and every question is a fact of it.

  Scenario: AC2: A tap on Make x4 solid on the list lands on Math, and the first problem is a fact of x4
    Given a phone that holds the profile "Rowan"
    And Math's keep has the tables "1, 2, 3 and 4" open, with x1, x2 and x3 solid
    When SpellForge opens and the tutor says go to "times-tables"
    And "Make ×4 solid" is tapped
    Then the screen "Make ×4 solid" is shown
    And the first problem is a fact of x4
    And the promise "5 questions. 4 right makes ×4 solid." is shown

  # "Math on my red rows" (mw-g2cslw4.106): a button on every open table with a row marked look again or nearly, N the facts it asks. It opens Math on a round of only those facts, each
  # asked twice. Both askings right with no hint turn a row green; Time me comes back on a solid table with no red row left.

  Scenario: AC2 (mw-g2cslw4.106): Math on my red rows asks each red row twice, and the table has Time me again after
    Given a phone that holds the profile "Rowan"
    And Math's keep has x1 open and solid, with one row marked nearly and one marked look again
    When SpellForge opens and the tutor says go to "times-tables"
    Then x1 offers "Math on my red rows (2)" and no "Time me on the ×1 table"
    When "Math on my red rows (2)" is tapped
    And the 4 questions are answered right
    Then the round ends with "All green. Nothing left to look at."
    When the child goes back to the Times tables
    Then back on the list x1 offers "Time me on the ×1 table" and no "Math on my red rows (2)"

  # The second door (docs/times-tables-playground.md, Story 6, mw-g2cslw4.58): the playground is there with no miss and no question first.

  Scenario: AC2 (mw-g2cslw4.58): The child opens the playground from the list with no question asked
    Given a child whose grown-up has opened the tables "1, 2 and 5"
    When the Times tables screen opens
    And the button "Playground" is tapped
    Then the playground shows "2 × 5 = 10"
    And no question is asked
    When Done is tapped in the playground
    Then the Times tables list is shown again

  # Time me (mw-g2cslw4.72): a quiet button on a solid table, and the ready card behind it. Nothing is timed until Go.

  Scenario: AC3 (mw-g2cslw4.72): A tap on Time me on a solid table shows the ready card, and Go shows a fact of that table
    Given a child whose grown-up has opened the tables "1 and 2", with x1 solid
    When the Times tables screen opens
    And the button "Time me on the ×1 table" is tapped
    Then the ready card says "13 questions. Right first, then fast."
    When Go is tapped on the ready card
    Then the question is a fact of x1

  # The next day's check is found (mw-r3lxnc9.18): the top of the list shows "Still there?" for the table whose facts are owed one (mw-r3lxnc9.49), which opens Learn on it.

  Scenario: AC3 (mw-r3lxnc9.18): A table with a check owed shows Still there?, and a tap opens the check
    Given a child whose grown-up has opened the tables "1, 2 and 3"
    And two facts of x3 were in for today yesterday
    When the Times tables screen opens
    Then the top of the list shows the button "Still there?" for x3 and no row does
    When the button "Still there?" is tapped
    Then the check asks him "Yesterday's facts" of x3
