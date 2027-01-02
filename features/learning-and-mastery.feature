Feature: Adaptive Curriculum, Mastery Quizzes, and Mandatory Remediation Loop
  As a learner progressing through LearnAboutAI
  I want adaptive reading depth and mastery quizzes that require reviewing missed sections before retrying
  So that I truly understand every concept before earning a badge

  Scenario: Switching reading depth updates walkthrough content live
    Given I am viewing Module 1 at "explorer" depth
    When I switch the reading depth to "pro"
    Then the section prose and Key Takeaway update to the "pro" explanation
    And my profile reading depth preference is persisted on the server

  Scenario: Failing a quiz triggers the mandatory remediation lock (HTTP 409)
    Given I open the Mastery Quiz for Module 1
    When I submit answers with at least one incorrect response
    Then the quiz grades my submission and highlights the missed section(s)
    And retrying the quiz via the API before reviewing returns HTTP 409 Conflict
    And the UI locks the quiz with direct links to review each flagged section

  Scenario: Confirming flagged section reviews unlocks fresh retry variants and mastery badge
    Given my Module 1 quiz is locked pending review of section "m1-s1"
    When I revisit section "m1-s1" and click "Confirm Section Reviewed & Continue"
    Then the remediation lock clears and the quiz opens with fresh retry variant questions
    When I answer all questions correctly
    Then I earn the "Pattern Seeker" Mastery Badge and Module 1 is marked Mastered
