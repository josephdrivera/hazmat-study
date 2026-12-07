/**
 * Release notes shown on the home screen and in the "What's new" splash.
 *
 * HOW TO SHIP AN UPDATE
 *   1. Add a new entry to the TOP of `versions` below.
 *   2. Bump the version number (MAJOR.MINOR.PATCH):
 *        - PATCH  typo fixes, small corrections to question text or keys
 *        - MINOR  new questions, new features, new illustrations
 *        - MAJOR  a change that resets or breaks saved progress
 *   3. Use today's date (YYYY-MM-DD) and write the items for students,
 *      not developers — say what changed for them.
 *   4. Run `node --test test/practice.test.js`; the changelog test checks
 *      the ordering, date format, and version format.
 *
 * The splash appears once per version. It is keyed on `current`, so a
 * visitor sees the newest entry the first time they load the site after
 * a release, then not again until the version changes.
 */
(function () {
  "use strict";

  var versions = [
    {
      version: "2.7.1",
      date: "2026-12-06",
      title: "Fire Fighter I Final Exam answers rechecked",
      items: [
        "All 120 Final Exam answers were checked again against the graded copy: a highlighted letter is the answer, and when nothing is highlighted, the circled letter is. Every answer already matched, so none changed.",
        "Question 34 stays C (flat bar). The Jones and Bartlett glossary defines a flat bar in almost the same words as the question."
      ]
    },
    {
      version: "2.7.0",
      date: "2026-12-04",
      title: "Instructor Handouts for Fire Fighter I",
      items: [
        "Fire Fighter I now has its own Instructor Handouts card on the home screen, like HazMat. The class Final Exam moved there from the exam-prep book card.",
        "In Build a practice test, Fire Fighter I lists Instructor Handouts, Fire Fighter I Exam Prep, and All sources. The book-exam checkboxes only narrow the book, so the handouts stay whole when you mix them.",
        "Saved tests that included Final Exam questions still open and grade as before."
      ]
    },
    {
      version: "2.6.0",
      date: "2026-12-04",
      title: "The Fire Fighter I Final Exam class handout",
      items: [
        "Fire Fighter I now includes the Final Exam handed out in the Hartford County Regional Fire School class: all 120 questions, transcribed from scans of a graded copy of the handout.",
        "It sits next to Examinations I-1, I-2, and I-3. Study it on its own from the Fire Fighter I home, or check it in Build a practice test to mix it with the book exams, in Practice or Exam mode.",
        "Answer letters come from the grader's blue marks: a highlighted letter is the answer, and a check mark beside a question means the circled letter is the answer. Each question's review note says which mark was used."
      ]
    },
    {
      version: "2.5.0",
      date: "2026-12-04",
      title: "120-question practice tests",
      items: [
        "Build a practice test has a 120 button between 100 and 150. It works in Practice and Exam mode, for HazMat and Fire Fighter I, from any mix of sources, book exams, and levels that has at least 120 questions."
      ]
    },
    {
      version: "2.4.1",
      date: "2026-12-03",
      title: "Shuffle questions, not answers",
      items: [
        "Build a practice test has a Shuffle the questions option, on by default. Turn it off to take the questions in source order, by exam and then question number. Which questions you get is a random draw either way.",
        "Answer choices are back in the book's A, B, C, D order. Version 2.4.0 shuffled them by mistake. If you started a test under 2.4.0, the answers you gave in it were cleared, since their letters no longer match."
      ]
    },
    {
      version: "2.3.0",
      date: "2026-11-17",
      title: "Read aloud and A, B, C, D keys",
      items: [
        "Every question screen has a Read aloud button. It reads the question, each choice, and, once the answer is showing, whether you were right and what the source answer is. Press R to start or stop it.",
        "Turn on Auto-read and each new question is read as it appears, followed by the result when you answer. The setting is remembered on this device.",
        "Pick the reading voice and speed next to the button. The site starts with the most natural voice your device has. For a much better one, download a free Premium or Enhanced voice in your device's Spoken Content settings and it shows up in the list.",
        "Press A, B, C, or D to pick an answer from anywhere on a study or test question. You no longer have to click a choice first. The left and right arrow keys still move between questions.",
        "In study mode a choice you have tabbed to can be picked with Enter or Space, and screen readers now announce the result."
      ]
    },
    {
      version: "2.2.0",
      date: "2026-11-16",
      title: "Start over from inside a study set or test",
      items: [
        "Study mode has a Start over button under the question. It clears your answers for the quiz or exam on screen and returns to the first question. Your other study sets keep their answers.",
        "Practice tests have a Start over button under Submit. It gives you the same questions with a blank answer sheet."
      ]
    },
    {
      version: "2.1.1",
      date: "2026-11-04",
      title: "Fire Fighter II tucked away for now",
      items: [
        "The header switch shows HazMat and Fire Fighter I only. Fire Fighter II's chapter stays in the site and comes back when that course starts."
      ]
    },
    {
      version: "2.1.0",
      date: "2026-11-04",
      title: "Fire Fighter I practice tests from the exam-prep book",
      items: [
        "Fire Fighter I now has practice tests. All three examinations from the PTS Exam Prep: Fire Fighter I book (Seventh Edition, 2025) are loaded: 450 questions with the book's own Appendix A answer letters and its NFPA 1010, IFSTA, and Jones and Bartlett citations.",
        "Every question and key entry was transcribed from scans of the book and checked page by page. Each one shows its printed question number, the book page it came from, and the key page it was matched to.",
        "The test builder lists only the sources for the program you are in. HazMat tests still draw from the instructor handouts and the HazMat book; Fire Fighter I tests draw from the Fire Fighter I book, one exam or any mix of the three.",
        "Study the book one exam at a time from the Fire Fighter I home, with the same instant feedback, Full Review, and content review as HazMat.",
        "A new Fire Fighter I resource page explains the book's study method (take each exam cold, mark guesses, research every missed item in the cited pages).",
        "A test in progress now remembers which program it belongs to, and the dashboard counts Fire Fighter I tests separately from HazMat.",
        "48 key entries where the book prints one NFPA section number in the heading and another in the Reference line are flagged in content review. They stay in tests; nothing was corrected.",
        "The HazMat banks, your saved answers, and any in-progress test are unchanged."
      ]
    },
    {
      version: "2.0.0",
      date: "2026-11-03",
      title: "New look, three programs, chapter notes, and dark mode",
      items: [
        "Switch between HazMat, Fire Fighter I, and Fire Fighter II at the top of every screen. Each program keeps its own home, chapter library, glossary, and resources.",
        "The home screen is now a dashboard: your last score, average, questions studied, chapters read, a resume banner for an unfinished test, and your two most recent tests.",
        "Chapter notes: key takeaways from the collected textbook chapters, with a status on each (study notes, starter notes, or needs materials), midterm question ranges for Fire Fighter I, and mark-as-read, mark-as-reviewed, and save-for-review buttons.",
        "A searchable glossary with letter navigation and category filters, plus a search box that covers chapters, terms, and reference pages.",
        "Resources: free official downloads (the 2024 ERG, the NIOSH Pocket Guide, CAMEO Chemicals, OSHA 1910.120, NFPA free access) and HazMat reference pages.",
        "Dark mode. It follows your device setting and can be switched from the header.",
        "The practice-test builder is its own screen with the same options as before. Study mode, exam mode, results, the Full Review report, and content review all carry over with a cleaner look.",
        "Your saved HazMat study answers and any in-progress test carry over unchanged."
      ]
    },
    {
      version: "1.9.0",
      date: "2026-10-20",
      title: "25-question practice tests",
      items: [
        "Added a Generate 25 Questions button between the 10 and 50 options, for a quick test that is longer than 10 questions but shorter than 50."
      ]
    },
    {
      version: "1.8.0",
      date: "2026-10-19",
      title: "Instant answers in practice mode",
      items: [
        "In Practice mode, the answer is shown the moment you pick a choice: right or wrong, the source answer, and where to find it. There is no Check answer button to press. Your first pick is the one that counts.",
        "Exam mode is unchanged. Answers stay hidden until you submit."
      ]
    },
    {
      version: "1.7.0",
      date: "2026-10-17",
      title: "Check more than one book exam",
      items: [
        "Book exams to draw from is now a checklist. Check Awareness and Operations together, or any mix of Examinations I-1 through II-3. A test draws from every exam you leave checked.",
        "Both Sources lists the instructor handouts and the exam-prep book on separate lines, and that choice is remembered the next time you open the page."
      ]
    },
    {
      version: "1.6.1",
      date: "2026-10-16",
      title: "Missing statements restored on two exam-prep questions",
      items: [
        "Examination I-3 #67 (vapor dispersion) and Examination II-2 #20 (excessive heat disorders) said \"Read the following statements\" but showed no statements. All three statements now appear above the choices in practice tests, exam mode, missed-question review, and the Full Review report.",
        "Every exam-prep question that directs you to read statements was checked; all six carry their statements. I-1 #40 is still held for review because statement 2 is missing from the source scan."
      ]
    },
    {
      version: "1.6.0",
      date: "2026-10-16",
      title: "Awareness-only and Operations-only practice tests",
      items: [
        "Practice Tests has a new Level choice: Awareness and Operations, Awareness only, or Operations only. It works with every source, including Both Sources.",
        "Awareness only pulls handout questions tagged Awareness plus book exams I-1, I-2, and I-3. Operations only pulls handout questions tagged Operations plus book exams II-1, II-2, and II-3. Handout questions tagged both levels appear in either.",
        "The eligible-question count and the completion report show which level you chose, and Generate Another Test keeps it."
      ]
    },
    {
      version: "1.5.0",
      date: "2026-10-12",
      title: "Full review when you finish a test or study set",
      items: [
        "Finishing a practice test now gives you a completion note and a Full Review page: every question in order, marked right, wrong, or unanswered, with your pick and the correct answer highlighted.",
        "Each card tells you where to find the material: the NFPA 1072 section plus IFSTA and Jones & Bartlett page references for exam-prep questions, or the NFPA 472 objective and quiz for handout questions.",
        "A section-by-section breakdown shows which quizzes or exams you missed the most on.",
        "Answering the last question in a study set pops up a completion summary with a link to the same Full Review. A Full Review button is also in the study screen at any time.",
        "Filter the review to just the ones you got wrong, and print it or save it as a PDF to study from."
      ]
    },
    {
      version: "1.4.0",
      date: "2026-10-12",
      title: "Update notes and a what's-new message",
      items: [
        "Added this Updates section to the home screen so you can see what changed in each release.",
        "A short what's-new message now appears the first time you open the site after an update.",
        "The current version number is shown at the bottom of the home screen."
      ]
    },
    {
      version: "1.3.0",
      date: "2026-10-12",
      title: "Placards, labels, and cargo tank drawings",
      items: [
        "Added standardized drawings for the DOT placards, the Radioactive Yellow-III label, the NFPA 704 diamond, and the MC 306/307/312/331 cargo tanks that the exam-prep questions refer to.",
        "13 exam-prep questions that depend on a picture are now scorable in practice tests (I-1 #7, 26, 27, 28, 45, 54, 56, 57, 68; I-2 #3, 20; I-3 #32, 33).",
        "Hazardous Materials Exam Prep now has 412 scorable records, 319 distinct questions."
      ]
    },
    {
      version: "1.2.0",
      date: "2026-10-10",
      title: "100-question practice tests",
      items: [
        "Added a Generate 100 Questions button alongside the 10, 50, and 150 options.",
        "When a source has fewer questions than requested, the generator shows the available count and offers to generate all of them."
      ]
    },
    {
      version: "1.1.0",
      date: "2026-10-09",
      title: "All six exam-prep examinations and every handout quiz",
      items: [
        "Imported Hazardous Materials Exam Prep Examinations I-1, I-2, I-3, II-1, II-2, and II-3 with their answer keys.",
        "Added the remaining Instructor Handout quizzes (Quiz #3 through #14) for a total of 642 handout questions.",
        "Practice tests can draw from the handouts, the exam-prep book, or both, with a filter for individual book exams.",
        "Questions that repeat across exams are grouped so they never appear twice in one test.",
        "Added a Content review page that lists every held or flagged question and why."
      ]
    },
    {
      version: "1.0.0",
      date: "2026-10-04",
      title: "First release",
      items: [
        "Study mode for Instructor Handout Quiz #1 and Quiz #2.",
        "Practice and exam modes with scoring, missed-question review, and saved progress."
      ]
    }
  ];

  var changelog = {
    versions: versions,
    current: versions[0].version,
    latest: versions[0]
  };

  if (typeof globalThis !== "undefined") globalThis.HazmatChangelog = changelog;
  if (typeof window !== "undefined") window.HazmatChangelog = changelog;
})();
