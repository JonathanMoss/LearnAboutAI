Feature: Family Profiles and Lightweight PIN Protection
  As a household member using LearnAboutAI
  I want to manage individual learning profiles with custom depth, optional tracks, and optional 4-digit PINs
  So that everyone tracks their own progress privately on our home lab

  Scenario: Creating a new family profile with custom reading depth
    Given no family profiles exist yet
    When I create a profile named "Alex" with "explorer" reading depth and an optional PIN "1234"
    Then the profile "Alex" appears in the profile picker with a PIN lock icon
    And the server never returns "pin_hash" in API responses

  Scenario: Unlocking a PIN-protected profile and throttling brute-force attempts
    Given a profile named "Alex" protected by PIN "1234"
    When I submit an incorrect PIN "0000"
    Then access is denied with an incorrect PIN error
    When I submit 5 consecutive incorrect PINs within 60 seconds
    Then further attempts are rejected with HTTP 429 Too Many Requests
    When I submit the correct PIN "1234" after the cooldown resets
    Then "Alex"'s skill tree opens

  Scenario: Editing and confirming deletion of a profile
    Given an existing profile named "Sam"
    When I edit "Sam" to enable the Corporate and Antigravity tracks
    Then the updated track badges are persisted
    When I click "Delete" in the edit dialog
    Then the UI asks for explicit confirmation before removing the profile and its progress
    When I click "Confirm Delete"
    Then the profile and all associated SQLite progress records are permanently removed
