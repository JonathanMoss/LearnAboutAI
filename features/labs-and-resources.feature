Feature: Interactive Browser Labs and Downloadable Family Toolkit
  As a learner exploring AI hands-on
  I want interactive simulations and printable/downloadable reference materials
  So that I can experiment locally and share guides with my family

  Scenario: Running neural network training without StrictMode state corruption
    Given I open the Module 2 Neural Network Playground
    When I click "+20 Epochs" once
    Then the epoch counter increases by exactly 20 and the loss history appends one sample

  Scenario: Downloading a personalized Mastery Certificate and Study Guides
    Given I am signed into a profile named "A & B's Family"
    When I open the Resources Hub and download the Mastery Certificate SVG
    Then the generated SVG properly XML-escapes special characters in the learner name
    And all downloadable guides render valid HTML without raw Markdown leaks
