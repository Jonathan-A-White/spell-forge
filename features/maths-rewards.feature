Feature: Math earns as Spelling does
  A right Math answer feeds the creature exactly as a right spelling word does, a sitting counts the day, and what is proved pays coins once: a fact
  made fast one coin, a table made solid three. Math says what happened and the rewards decide what it is worth (docs/kestrel-home.md, 'What Math
  earns, beside Spelling'); Math never touches a coin, the streak or the creature.

  Scenario: AC1: A right Math answer feeds the creature
    Given a child on Monster Lab with no progress
    And Math is asking a question
    When he answers it right with no hint
    Then his monster has more energy by what a right answer is worth in his theme

  Scenario: AC1: A wrong answer, and a right one after a hint, add nothing
    Given a child on Monster Lab with no progress
    And Math is asking a question
    When he answers it wrong
    And he goes on and answers the next with a hint, and then right
    Then his monster has no more energy

  Scenario: AC2: A set of 10 ended counts the day
    Given a child on Monster Lab with no progress
    And his Math is focused on the times tables, with x1 solid and x2 open
    When he answers a set of 10 right
    Then his streak counts today
    And a session log with the subject "maths" is kept
    And his monster has more energy by what a sitting is worth in his theme

  Scenario: AC3: A table made solid pays its coins once
    Given a child on Monster Lab with no progress
    And x2 is one right answer from solid
    When he answers the question of the round on x2 right
    Then he has the price of a table made solid in coins, in one transaction from "maths:times:x2:solid"
    When x2 slips and he makes it solid again
    Then he still has the price of a table made solid in coins, in one transaction from "maths:times:x2:solid"

  Scenario: AC4: A fact made fast pays one coin once
    Given a child on Monster Lab with no progress
    And Time me is ready on x2, where 2 × 3 has been answered right in time once
    When he answers a round of Time me right and in time
    Then he has 1 coin, in one transaction from "maths:times:2x3:fast"
    When he misses 2 × 3 in a round, and then answers it right in time in two more rounds
    Then he still has 1 coin, in one transaction from "maths:times:2x3:fast"

  Scenario: AC5: Home shows what Math earned
    Given a child on Monster Lab with no progress
    And x2 is one right answer from solid
    And his Spelling list holds one word, so Home shows his coins
    And Home is open, showing 0 coins
    When he opens Math on x2 and answers the question of the round right
    And he goes back to Home
    Then Home's coin count is the price of a table made solid, with no reload
