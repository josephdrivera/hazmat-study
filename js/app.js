/* ═══════════════════════════════════════════════════════
   app.js — Question study and practice tests (HazMat and Fire Fighter I)
   ═══════════════════════════════════════════════════════
   Sections:
     1. State & Constants
     2. Utility helpers
     3. View management
     4. Study Mode
     5. Practice Exam Mode
     6. Results
     7. Missed-question review
     8. localStorage persistence
     9. Keyboard shortcuts
    10. Modal system
    11. Initialization
   ═══════════════════════════════════════════════════════ */

(function () {
  "use strict";

  /* ─── 1. STATE & CONSTANTS ──────────────────────── */

  var STORAGE_KEY = "hazmat-study-v1";

  var state = {
    activeTab: "handouts",
    studyBank: "handout",

    // Study Mode
    studyFiltered: [],
    studyIndex: 0,
    studyAnswers: {},
    studyFilterLevel: "all",
    studyFilterQuiz: "all",
    studyFilterExam: "all",
    studyShuffled: false,
    studySeed: null,

    // Practice test
    examQuestions: [],
    examAnswers: {},
    examIndex: 0,
    examInProgress: false,
    examSubmitted: false,
    examMode: "exam",
    examMarked: {},
    examGuessed: {},
    examRevealed: {},
    examSourceIds: [],
    examProgram: "hazmat",     // program the running session belongs to
    examBookFilter: "all",     // recorded with the session when a test starts
    examLevelFilter: "both",   // recorded with the session when a test starts
    pickSource: "instructor-handouts", // current source radio in the generator panel
    pickBookFilter: "all",     // current book-exam checks in the generator panel
    pickLevelFilter: "both",   // current selection in the generator panel
    pickShuffleQuestions: true, // random question order in generated tests
    pickByProgram: {},         // saved builder choices for programs not on screen
    studySource: "",           // book source id for an exam-prep study session
    examRequestedCount: 0,
    examSourceCounts: [],
    examCompletedAt: null,

    // Review
    missedQuestions: [],
    missedIndex: 0,
    missedSource: "",
    reviewFilter: "all",

    // Completion report
    reportSource: "",
    reportFilter: "all",
    reportReturnView: "view-home",
    studyCompletedKey: ""
  };

  /* ─── 2. UTILITY HELPERS ────────────────────────── */

  function $(id) { return document.getElementById(id); }

  function choiceEntries(q) {
    if (!q || !q.choices) return [];
    if (Array.isArray(q.choices)) return q.choices;
    return ["A", "B", "C", "D"].map(function (id) {
      return { id: id, text: q.choices[id] || "" };
    });
  }

  function correctChoice(q) {
    if (!q) return null;
    return q.correctChoiceId || q.correctAnswer || null;
  }

  function questionLabel(q) {
    if (q.quiz) return "Quiz #" + q.quiz + " — " + q.quizTitle;
    return q.examLabel || q.sourceLabel || "Question";
  }

  function levelText(q) {
    if (!q) return "";
    if (q.level) return q.level;
    var parts = [];
    if (q.examLevel) parts.push(q.examLevel.charAt(0).toUpperCase() + q.examLevel.slice(1));
    if (q.topic) parts.push(q.topic);
    return parts.join(" · ");
  }

  function pageRefText(q) {
    if (!q || q.sourcePage == null) return "";
    var text = " · book page " + q.sourcePage;
    if (q.keyPage != null) text += ", key page " + q.keyPage;
    return text;
  }

  function examKicker(q) {
    var parts = [q.sourceLabel || ""];
    if (q.examShort) parts.push(q.examShort);
    parts.push("Original #" + q.originalNumber + pageRefText(q));
    return parts.filter(Boolean).join(" · ");
  }

  function renderStatements(el, q) {
    var statements = (q && q.statements) || [];
    var visible = statements.filter(function (statement) {
      return statement && statement.text;
    });
    if (!visible.length) {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }
    el.hidden = false;
    el.innerHTML = visible.map(function (statement) {
      return "<li>" + escapeHtml(statement.text) + "</li>";
    }).join("");
  }

  function illustrationHtml(q, opts) {
    var art = q && q.illustration;
    if (!art || !art.asset) return "";
    var caption = opts && opts.caption;
    var html = "<img src=\"" + escapeHtml(art.asset) + "\" alt=\"" + escapeHtml(art.alt || art.description || "") + "\" loading=\"lazy\">";
    if (caption && art.redrawn) {
      html += "<figcaption>Redrawn standardized graphic.</figcaption>";
    }
    return html;
  }

  function renderIllustration(el, q) {
    if (!el) return;
    var html = illustrationHtml(q, { caption: true });
    if (!html) {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }
    el.hidden = false;
    el.innerHTML = html;
  }

  function referenceHtml(q) {
    var lines = (q.references || []).filter(function (ref) { return ref && ref.text; });
    var html = "<p class=\"answer-note\">Source-provided answer. It has not been independently verified.</p>";
    if (!lines.length) return html;
    html += "<ul>";
    lines.forEach(function (ref) {
      html += "<li>" + escapeHtml(ref.text);
      if (ref.incomplete) html += " <span class=\"ref-flag\">Part of this citation could not be read.</span>";
      html += "</li>";
    });
    html += "</ul>";
    return html;
  }

  function studySourceId() {
    return state.studySource || bookSrcId();
  }

  function filterQuestions() {
    if (state.studyBank === "exam-prep") {
      var scoped = HazmatCatalog.bookQuestionsForFilter(state.studyFilterExam, studySourceId());
      var eligible = TestEngine.uniqueQuestions(TestEngine.eligibleQuestions(scoped));
      if (state.studyShuffled) return shuffleArray(eligible, state.studySeed);
      return eligible;
    }
    var list = QUESTION_BANK.slice();
    if (state.studyFilterQuiz !== "all") {
      var q = parseInt(state.studyFilterQuiz);
      list = list.filter(function (item) { return item.quiz === q; });
    }
    if (state.studyFilterLevel !== "all") {
      var lev = state.studyFilterLevel;
      list = list.filter(function (item) {
        return item.level.indexOf(lev) !== -1;
      });
    }
    if (state.studyShuffled) {
      list = shuffleArray(list, state.studySeed);
    }
    return list;
  }

  function shuffleArray(arr, seed) {
    var a = arr.slice();
    var s = seed || Math.random();
    // Simple seeded shuffle (Fisher-Yates with LCG)
    function rand() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    }
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var temp = a[i];
      a[i] = a[j];
      a[j] = temp;
    }
    return a;
  }

  function getBand(pct) {
    if (pct < 70) return { label: "Below passing range", cls: "below" };
    if (pct < 80) return { label: "Passing range", cls: "passing" };
    if (pct < 90) return { label: "Target range", cls: "target" };
    return { label: "Strong range", cls: "strong" };
  }

  function getResultBand(pct) {
    if (pct < 70) return { label: "NOT PASSING YET", cls: "below" };
    if (pct < 80) return { label: "PASSING RANGE", cls: "passing" };
    if (pct < 90) return { label: "TARGET MET", cls: "target" };
    return { label: "STRONG PERFORMANCE", cls: "strong" };
  }

  /* ─── 2b. PROGRAM CONTEXT ───────────────────────── */

  // The portal (portal.js) owns which program is on screen. Everything here
  // that lists sources, exams, or levels asks for that program's slice of
  // the catalog, so HazMat and Fire Fighter I questions never mix by accident.
  function activeProgramId() {
    return globalThis.AcademyPortal ? AcademyPortal.programId() : "hazmat";
  }

  function programSources(programId) {
    return HazmatCatalog.sourcesForProgram(programId || activeProgramId());
  }

  function bookSrcIdFor(programId) {
    var source = HazmatCatalog.bookSourceForProgram(programId || activeProgramId());
    return source ? source.id : HazmatCatalog.bookSourceId;
  }

  function bookSrcId() {
    return bookSrcIdFor(activeProgramId());
  }

  function programHasLevels() {
    return HazmatCatalog.programHasLevels(activeProgramId());
  }

  function programShortName(programId) {
    var program = globalThis.StudyPrograms ? StudyPrograms.get(programId) : null;
    return program ? program.short : programId;
  }

  function questionProgram(id) {
    var q = HazmatCatalog.byId[id];
    return q && q.programId ? q.programId : "hazmat";
  }

  /* ─── 3. VIEW MANAGEMENT ────────────────────────── */

  // The practice-test builder is its own screen. Code that used to pick
  // the "tests" tab and go home now lands on the builder instead.
  function showView(id) {
    stopSpeaking();
    if (id === "view-home" && state.activeTab === "tests") {
      state.activeTab = "";
      id = "view-builder";
    }
    if (id === "view-home" && globalThis.AcademyPortal) AcademyPortal.refreshHome();
    if (globalThis.AcademyPortal) {
      AcademyPortal.showView(id);
      return;
    }
    document.querySelectorAll(".view").forEach(function (el) {
      el.classList.toggle("active", el.id === id);
    });
    window.scrollTo(0, 0);
  }

  /* ─── 4. STUDY MODE ─────────────────────────────── */

  function enterStudy(quizFilter) {
    state.studyBank = "handout";
    state.activeTab = "handouts";
    state.studyFilterQuiz = quizFilter || state.studyFilterQuiz || "all";
    $("filter-quiz").hidden = false;
    $("filter-level").hidden = false;
    $("filter-exam").hidden = true;
    $("filter-quiz").value = state.studyFilterQuiz;
    $("filter-level").value = state.studyFilterLevel;
    $("filter-shuffle").checked = state.studyShuffled;
    rebuildStudyList();
    showView("view-study");
  }

  // Studies an exam-prep-style source: the program's book by default, or the
  // Fire Fighter I class handouts when their source id is passed.
  function enterExamPrepStudy(examFilter, sourceIdOverride) {
    var filter = typeof examFilter === "string" ? examFilter : (state.studyFilterExam || "all");
    var sourceId = sourceIdOverride || bookSrcId();
    var source = HazmatCatalog.sourceById(sourceId);
    if (state.studyBank !== "exam-prep" || filter !== state.studyFilterExam || sourceId !== state.studySource) state.studyIndex = 0;
    state.studyBank = "exam-prep";
    state.studySource = sourceId;
    state.studyFilterExam = filter;
    state.activeTab = source && source.kind === "handouts" ? "handouts" : "exam-prep";
    $("filter-quiz").hidden = true;
    $("filter-level").hidden = true;
    $("filter-exam").hidden = false;
    fillBookFilterSelect($("filter-exam"), sourceId);
    $("filter-exam").value = filter;
    if ($("filter-exam").value !== filter) {
      $("filter-exam").value = "all";
      state.studyFilterExam = "all";
    }
    $("filter-shuffle").checked = state.studyShuffled;
    rebuildStudyList();
    saveState();
    showView("view-study");
  }

  function rebuildStudyList() {
    state.studyFiltered = filterQuestions();
    if (state.studyFiltered.length === 0) {
      state.studyIndex = 0;
    } else if (state.studyIndex >= state.studyFiltered.length) {
      state.studyIndex = 0;
    }
    renderStudyQuestion();
    renderStudyProgress();
  }

  function renderStudyQuestion() {
    var list = state.studyFiltered;
    if (list.length === 0) {
      $("study-header").textContent = "";
      $("study-question").textContent = "No questions match the current filters.";
      $("study-choices").innerHTML = "";
      $("study-feedback").innerHTML = "";
      $("study-meta").innerHTML = "";
      $("study-statements").hidden = true;
      $("study-statements").innerHTML = "";
      renderIllustration($("study-illustration"), null);
      $("study-level-tag").textContent = "";
      $("study-level-tag").className = "question-level-tag";
      return;
    }

    var q = list[state.studyIndex];
    var correct = correctChoice(q);
    $("study-header").textContent = questionLabel(q) + "\u2003\u2003Question " + (state.studyIndex + 1) + " of " + list.length;
    $("study-question").textContent = q.question;
    renderIllustration($("study-illustration"), q);
    renderStatements($("study-statements"), q);
    renderLevelTag($("study-level-tag"), levelText(q));

    var answered = state.studyAnswers[q.id];
    var isAnswered = answered !== undefined;

    var html = "";
    choiceEntries(q).forEach(function (choice) {
      var cls = "choice";
      if (isAnswered) {
        cls += " choice--locked";
        if (choice.id === correct) cls += " choice--correct";
        else if (choice.id === answered && answered !== correct) cls += " choice--incorrect";
      }
      html += '<div class="' + cls + '" data-letter="' + choice.id + '" role="button" tabindex="0">';
      html += '<span class="choice-letter">' + choice.id + '.</span>';
      html += '<span class="choice-text">' + escapeHtml(choice.text) + '</span>';
      html += '</div>';
    });
    $("study-choices").innerHTML = html;

    var fb = $("study-feedback");
    if (isAnswered) {
      if (answered === correct) {
        fb.textContent = "Correct";
        fb.className = "feedback feedback--correct";
      } else {
        fb.textContent = "Incorrect \u2014 Source answer: " + correct;
        fb.className = "feedback feedback--incorrect";
      }
    } else {
      fb.textContent = "";
      fb.className = "feedback";
    }

    if (q.level) {
      $("study-meta").innerHTML =
        '<span>Level: ' + escapeHtml(q.level) + '</span>' +
        '<span>Objective: ' + escapeHtml(q.objective || "") + '</span>';
    } else if (isAnswered) {
      $("study-meta").innerHTML = referenceHtml(q);
    } else {
      $("study-meta").innerHTML = "<span>" + escapeHtml((q.examShort ? q.examShort + " · " : "") +
        "Original question " + q.originalNumber + pageRefText(q)) + "</span>";
    }

    // Nav state
    $("study-prev").disabled = state.studyIndex === 0;
    $("study-next").disabled = state.studyIndex >= list.length - 1;
    speechOnRender("study");
  }

  function renderStudyProgress() {
    var list = state.studyFiltered;
    var answered = 0;
    var correct = 0;
    list.forEach(function (q) {
      if (state.studyAnswers[q.id] !== undefined) {
        answered++;
        if (state.studyAnswers[q.id] === correctChoice(q)) correct++;
      }
    });

    var pct = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    var band = answered > 0 ? getBand(pct) : null;

    var parts = [];
    parts.push(answered + " / " + list.length + " answered");
    if (answered > 0) {
      parts.push(correct + " correct");
      parts.push(pct + "%");
    }

    var html = parts.join('<span style="color:var(--border);">\u2003\u00b7\u2003</span>');
    if (band) {
      html += '<span style="color:var(--border);">\u2003\u00b7\u2003</span>';
      html += '<span class="band band--' + band.cls + '">' + band.label + '</span>';
    }
    $("study-progress").innerHTML = html;
  }

  function studySelectAnswer(letter) {
    var list = state.studyFiltered;
    if (list.length === 0) return;
    var q = list[state.studyIndex];
    if (state.studyAnswers[q.id] !== undefined) return; // already answered
    state.studyAnswers[q.id] = letter;
    renderStudyQuestion();
    renderStudyProgress();
    saveState();
    maybeShowStudyCompletion();
  }

  function studySetLabel() {
    if (state.studyBank === "exam-prep") {
      var studySource = HazmatCatalog.sourceById(studySourceId());
      return (studySource ? studySource.label : "Exam prep") + " · " +
        HazmatCatalog.bookFilterLabel(state.studyFilterExam, studySourceId());
    }
    var label;
    if (state.studyFilterQuiz === "all") {
      label = "Entire handout";
    } else {
      var first = state.studyFiltered[0];
      label = first && first.quiz ? questionLabel(first) : "Quiz #" + state.studyFilterQuiz;
    }
    if (state.studyFilterLevel !== "all") label += " · " + state.studyFilterLevel + " only";
    return label;
  }

  function studySetKey() {
    return [state.studyBank, state.studyFilterQuiz, state.studyFilterLevel, state.studyFilterExam,
      state.studyFiltered.length].join("|");
  }

  function studyAnsweredCount() {
    var n = 0;
    state.studyFiltered.forEach(function (q) {
      if (state.studyAnswers[q.id] !== undefined) n++;
    });
    return n;
  }

  function maybeShowStudyCompletion() {
    var list = state.studyFiltered;
    if (!list.length || studyAnsweredCount() !== list.length) return;
    var key = studySetKey();
    if (state.studyCompletedKey === key) return; // already shown for this set
    state.studyCompletedKey = key;
    var grade = gradeList(list, state.studyAnswers);
    var band = getResultBand(grade.percentage);
    showModal(
      "Study set complete. You answered all " + grade.total + " questions in " + studySetLabel() +
      ". You got " + grade.correct + " right and " + grade.incorrect + " wrong (" + grade.percentage + "%, " +
      band.label.toLowerCase() + "). The full review lists every question with the correct answer and where to find it in the source.",
      [
        { label: "Keep studying", cls: "btn--nav", action: hideModal },
        { label: "See full review", cls: "btn--primary", action: function () {
          hideModal();
          enterReport("study");
        }}
      ]
    );
  }

  function studyNextUnanswered() {
    var list = state.studyFiltered;
    for (var i = 0; i < list.length; i++) {
      var idx = (state.studyIndex + 1 + i) % list.length;
      if (state.studyAnswers[list[idx].id] === undefined) {
        state.studyIndex = idx;
        renderStudyQuestion();
        return;
      }
    }
  }

  // Clears the answers for the set on screen only; other quizzes and exams keep theirs.
  function restartStudy() {
    var list = state.studyFiltered;
    var answered = studyAnsweredCount();
    if (!list.length || !answered) {
      state.studyIndex = 0;
      renderStudyQuestion();
      return;
    }
    showModal(
      "Start over? This clears your " + answered + " answer" + (answered === 1 ? "" : "s") + " in " +
      studySetLabel() + " and goes back to the first question. Other study sets keep their answers.",
      [
        { label: "Cancel", cls: "btn--nav", action: hideModal },
        { label: "Start over", cls: "btn--primary btn--danger", action: function () {
          hideModal();
          list.forEach(function (q) { delete state.studyAnswers[q.id]; });
          state.studyIndex = 0;
          state.studyCompletedKey = "";
          if (state.studyShuffled) state.studySeed = Math.random();
          rebuildStudyList();
          saveState();
        }}
      ]
    );
  }

  function studyGetMissed() {
    return state.studyFiltered.filter(function (q) {
      var a = state.studyAnswers[q.id];
      return a !== undefined && a !== correctChoice(q);
    });
  }

  /* ─── 5. PRACTICE TESTS ─────────────────────────── */

  function defaultSourceValue() {
    var sources = programSources();
    return sources.length ? sources[0].id : "instructor-handouts";
  }

  function currentSourceValue() {
    var selected = document.querySelector('input[name="test-source"]:checked');
    return selected ? selected.value : (state.pickSource || defaultSourceValue());
  }

  function selectedSourceIds() {
    var value = currentSourceValue();
    if (value === "both") {
      return programSources().map(function (source) { return source.id; });
    }
    return [value];
  }

  function setSourceValue(value) {
    var choice = value || defaultSourceValue();
    var radio = document.querySelector('input[name="test-source"][value="' + choice + '"]');
    if (radio && !radio.disabled) radio.checked = true;
    var selected = document.querySelector('input[name="test-source"]:checked');
    state.pickSource = selected ? selected.value : choice;
  }

  // One radio per source the program has, plus "All sources" when there are
  // several. Rendered again whenever the program changes.
  function renderSourceOptions() {
    var root = $("test-source-options");
    if (!root) return;
    root.replaceChildren();
    var sources = programSources();
    sources.forEach(function (source) {
      root.appendChild(sourceOption(source.id, source.label));
    });
    if (sources.length > 1) root.appendChild(sourceOption("both", "All sources"));
    var first = root.querySelector('input[name="test-source"]');
    if (first) first.checked = true;
  }

  function sourceOption(value, text) {
    var label = document.createElement("label");
    label.className = "option";
    var input = document.createElement("input");
    input.type = "radio";
    input.name = "test-source";
    input.value = value;
    label.appendChild(input);
    label.appendChild(document.createTextNode(" " + text));
    return label;
  }

  function sourceChoiceFromIds(ids) {
    if (!ids || !ids.length) return "";
    if (ids.length > 1) return "both";
    return ids[0];
  }

  function selectedTestMode() {
    var selected = document.querySelector('input[name="test-mode"]:checked');
    return selected ? selected.value : "practice";
  }

  function bookSelected(ids) {
    return (ids || selectedSourceIds()).indexOf(bookSrcId()) !== -1;
  }

  function bookFilterRoot() {
    return $("test-book-filter");
  }

  function bookExamChecks() {
    var root = bookFilterRoot();
    if (!root) return [];
    return Array.prototype.slice.call(root.querySelectorAll("input[data-exam-id]"));
  }

  function checkedExamIds() {
    return bookExamChecks().filter(function (input) { return input.checked; })
      .map(function (input) { return input.dataset.examId; });
  }

  function syncBookGroupChecks() {
    var root = bookFilterRoot();
    if (!root) return;
    var ids = {};
    bookExamChecks().forEach(function (input) {
      if (input.checked) ids[input.dataset.examId] = true;
    });
    root.querySelectorAll("input[data-group]").forEach(function (input) {
      var members = HazmatCatalog.examIdsForBookFilter(input.dataset.group, bookSrcId());
      var on = members.filter(function (id) { return ids[id]; }).length;
      input.checked = members.length > 0 && on === members.length;
      input.indeterminate = on > 0 && on < members.length;
    });
  }

  function applyBookFilterChecks(filter) {
    var ids = {};
    HazmatCatalog.examIdsForBookFilter(filter, bookSrcId()).forEach(function (id) { ids[id] = true; });
    bookExamChecks().forEach(function (input) {
      input.checked = !!ids[input.dataset.examId];
    });
    syncBookGroupChecks();
  }

  function selectedBookFilter() {
    if (!bookExamChecks().length) return state.pickBookFilter || "all";
    var value = HazmatCatalog.normalizeBookFilter(checkedExamIds(), bookSrcId());
    state.pickBookFilter = value;
    return value;
  }

  function selectedLevelFilter() {
    if (!programHasLevels()) return "both";
    var selected = document.querySelector('input[name="test-level"]:checked');
    var value = HazmatCatalog.normalizeLevelFilter(selected ? selected.value : "both");
    state.pickLevelFilter = value;
    return value;
  }

  function setLevelFilterValue(value) {
    var level = HazmatCatalog.normalizeLevelFilter(value);
    var radio = document.querySelector('input[name="test-level"][value="' + level + '"]');
    if (radio) radio.checked = true;
    state.pickLevelFilter = level;
  }

  function poolOptions() {
    return { bookFilter: selectedBookFilter(), levelFilter: selectedLevelFilter() };
  }

  function currentPools() {
    return HazmatCatalog.poolsForSources(selectedSourceIds(), poolOptions());
  }

  function setBookFilterValue(value) {
    var normalized = HazmatCatalog.normalizeBookFilter(value == null || value === "" ? "all" : value, bookSrcId());
    state.pickBookFilter = normalized;
    if (bookExamChecks().length) applyBookFilterChecks(normalized);
  }

  function fillBookFilterSelect(select, sourceId) {
    if (!select || select.tagName !== "SELECT") return;
    select.replaceChildren();
    HazmatCatalog.bookFilterOptions(sourceId || bookSrcId()).forEach(function (entry) {
      var option = document.createElement("option");
      option.value = entry.value;
      option.textContent = entry.label;
      select.appendChild(option);
    });
  }

  function practiceBookLabel(entry) {
    if (entry.value === "awareness") return "Awareness (I-1, I-2, I-3)";
    if (entry.value === "operations") return "Operations (II-1, II-2, II-3)";
    return entry.label;
  }

  function fillBookFilterChecks() {
    var root = bookFilterRoot();
    if (!root) return;
    root.replaceChildren();
    HazmatCatalog.bookFilterOptions(bookSrcId()).forEach(function (entry) {
      var label = document.createElement("label");
      var group = entry.kind === "group";
      label.className = "option book-exam-option" + (group ? " book-exam-option--group" : "");
      var input = document.createElement("input");
      input.type = "checkbox";
      if (group) input.dataset.group = entry.value;
      else input.dataset.examId = entry.value;
      label.appendChild(input);
      label.appendChild(document.createTextNode(" " + practiceBookLabel(entry)));
      root.appendChild(label);
    });
  }

  function onBookFilterChange(event) {
    var input = event.target;
    if (!input || !input.dataset) return;
    if (input.dataset.group) {
      var members = HazmatCatalog.examIdsForBookFilter(input.dataset.group, bookSrcId());
      var turnOn = input.checked;
      bookExamChecks().forEach(function (box) {
        if (members.indexOf(box.dataset.examId) !== -1) box.checked = turnOn;
      });
    }
    syncBookGroupChecks();
    refreshEligibility();
    saveState();
  }

  function examAnsweredCount() {
    var n = 0;
    state.examQuestions.forEach(function (q) {
      if (state.examAnswers[q.id] !== undefined && state.examAnswers[q.id] !== "") n++;
    });
    return n;
  }

  function sourceCountText(counts) {
    return (counts || []).map(function (entry) {
      return entry.label + " " + entry.count;
    }).join(" · ");
  }

  function updateResumeButton() {
    var btn = $("btn-resume");
    if (!btn) return;
    var mine = (state.examProgram || "hazmat") === activeProgramId();
    if (mine && state.examQuestions.length > 0 && (state.examInProgress || state.examSubmitted)) {
      btn.hidden = false;
      $("resume-title").textContent = state.examInProgress
        ? "Resume test · " + examAnsweredCount() + " of " + state.examQuestions.length + " answered"
        : "Review your last test";
      $("resume-detail").textContent = examSessionLabel();
    } else {
      btn.hidden = true;
    }
  }

  function refreshEligibility() {
    var ids = selectedSourceIds();
    $("book-filter-row").hidden = !bookSelected(ids);
    var options = poolOptions();
    var pools = HazmatCatalog.poolsForSources(ids, options);
    var available = TestEngine.countEligible(pools);
    var parts = pools.map(function (pool) {
      var eligible = TestEngine.eligibleQuestions(pool.questions);
      var distinct = TestEngine.uniqueQuestions(eligible).length;
      var label = pool.label;
      if (pool.sourceId === bookSrcId() && pool.bookFilter && pool.bookFilter !== "all") {
        label += " — " + HazmatCatalog.bookFilterLabel(pool.bookFilter, bookSrcId());
      }
      var count = String(distinct);
      if (distinct !== eligible.length) count += " distinct of " + eligible.length + " eligible records";
      return label + ": " + count;
    });
    var text = "Eligible: " + available + " unique question" + (available === 1 ? "" : "s");
    if (options.levelFilter !== "both") text += ", " + HazmatCatalog.levelFilterLabel(options.levelFilter).toLowerCase();
    var countEl = $("eligible-count");
    countEl.replaceChildren();
    var summary = document.createElement("span");
    summary.textContent = text;
    countEl.appendChild(summary);
    parts.forEach(function (part) {
      var line = document.createElement("span");
      line.className = "eligible-source";
      line.textContent = part;
      countEl.appendChild(line);
    });
    renderLevelNote(ids, options);
    $("test-limit-message").hidden = true;
    $("btn-generate-all").hidden = true;
  }

  function bookExamsMissLevel(filter, level) {
    if (!level || level === "both") return false;
    var ids = HazmatCatalog.examIdsForBookFilter(filter, bookSrcId());
    if (!ids.length) return true;
    return ids.every(function (id) {
      var exam = HazmatCatalog.bookExamById(id);
      return !exam || exam.level !== level;
    });
  }

  function renderLevelNote(ids, options) {
    var note = $("level-note");
    if (!note) return;
    var level = options.levelFilter;
    var bookFilter = options.bookFilter == null || options.bookFilter === "" ? "all" : options.bookFilter;
    if (bookSelected(ids) && Array.isArray(bookFilter) && bookFilter.length === 0) {
      note.hidden = false;
      note.textContent = ids.some(function (id) {
        var source = HazmatCatalog.sourceById(id);
        return source && source.kind === "handouts";
      })
        ? "Check at least one book exam. Until you do, a test uses only the instructor handouts."
        : "Check at least one book exam.";
      return;
    }
    if (bookSelected(ids) && bookExamsMissLevel(bookFilter, level)) {
      note.hidden = false;
      note.textContent = "The book exams you checked (" + HazmatCatalog.bookFilterLabel(bookFilter, bookSrcId()) +
        ") have no " + level + " questions. Check a " + level + " exam, or change the level.";
      return;
    }
    if (level === "both") {
      note.hidden = true;
      note.textContent = "";
      return;
    }
    note.hidden = false;
    var handout = level === "awareness"
      ? "Handout questions tagged Awareness (including ones tagged Awareness and Operations)"
      : "Handout questions tagged Operations (including ones tagged Awareness and Operations)";
    if (!bookSelected(ids)) {
      note.textContent = handout + ".";
      return;
    }
    if (bookFilter === "all" || bookFilter === level) {
      note.textContent = handout + (level === "awareness"
        ? " and the book\u2019s Awareness exams I-1, I-2, and I-3."
        : " and the book\u2019s Operations exams II-1, II-2, and II-3.");
      return;
    }
    note.textContent = handout + ", from " + HazmatCatalog.bookFilterLabel(bookFilter, bookSrcId()) + ".";
  }

  function showLimit(available) {
    $("test-limit-message").hidden = false;
    $("test-limit-message").textContent = "Only " + available + " unique questions are available from these sources";
    var allBtn = $("btn-generate-all");
    if (available > 0) {
      allBtn.hidden = false;
      allBtn.textContent = "Generate all " + available + " available questions";
    } else {
      allBtn.hidden = true;
    }
  }

  function requestExam(count) {
    var pools = currentPools();
    var available = TestEngine.countEligible(pools);
    if (count > available) {
      showLimit(available);
      return;
    }
    $("test-limit-message").hidden = true;
    $("btn-generate-all").hidden = true;
    if (state.examInProgress) {
      var running = (state.examProgram || "hazmat") === activeProgramId()
        ? "The test in progress will be replaced."
        : "Your " + programShortName(state.examProgram || "hazmat") + " test in progress will be replaced.";
      showModal(
        "Start a new " + count + "-question test? " + running,
        [
          { label: "Keep current test", cls: "btn--nav", action: hideModal },
          { label: "Start new test", cls: "btn--primary", action: function () {
            hideModal();
            startGeneratedTest(count);
          }}
        ]
      );
      return;
    }
    startGeneratedTest(count);
  }

  function startGeneratedTest(count) {
    var ids = selectedSourceIds();
    var options = poolOptions();
    var pools = HazmatCatalog.poolsForSources(ids, options);
    var result = TestEngine.generateTest(pools, count);
    if (!result.ok) {
      showLimit(result.available);
      return;
    }
    var questions = state.pickShuffleQuestions ? result.questions : TestEngine.inSourceOrder(result.questions, pools);
    beginTest(questions, {
      mode: selectedTestMode(),
      sourceIds: ids,
      bookFilter: options.bookFilter,
      levelFilter: options.levelFilter,
      requestedCount: count,
      sourceCounts: result.sourceCounts
    });
  }

  function beginTest(questions, options) {
    state.examQuestions = questions.slice();
    state.examAnswers = {};
    state.examMarked = {};
    state.examGuessed = {};
    state.examRevealed = {};
    state.examIndex = 0;
    state.examInProgress = true;
    state.examSubmitted = false;
    state.examCompletedAt = null;
    state.examMode = options.mode || "exam";
    state.examSourceIds = options.sourceIds || [];
    state.examProgram = options.programId || activeProgramId();
    state.examBookFilter = options.bookFilter || "all";
    state.examLevelFilter = HazmatCatalog.normalizeLevelFilter(options.levelFilter);
    state.examRequestedCount = options.requestedCount || questions.length;
    state.examSourceCounts = options.sourceCounts || TestEngine.sourceCounts(questions);
    saveState();
    updateResumeButton();
    showView("view-exam");
    renderExamQuestion();
    renderExamNavigator();
  }

  function resumeExam() {
    if (state.examQuestions.length === 0) return;
    if (state.examSubmitted) {
      showResults();
      return;
    }
    if (!state.examInProgress) return;
    showView("view-exam");
    renderExamQuestion();
    renderExamNavigator();
  }

  var renderingChoices = false;
  var choiceFromKeyboard = false;
  var choicePointer = { down: false, moved: false, x: 0, y: 0 };
  var lastTypingAt = 0;

  function renderExamChoices(q) {
    var selected = state.examAnswers[q.id];
    var revealed = state.examMode === "practice" && !!state.examRevealed[q.id];
    var correct = correctChoice(q);
    var html = '<fieldset class="choices" autocomplete="off"><legend class="sr-only">Answer choices</legend>';
    choiceEntries(q).forEach(function (choice) {
      var cls = "choice";
      if (revealed) {
        cls += " choice--locked";
        if (choice.id === correct) cls += " choice--correct";
        else if (choice.id === selected && selected !== correct) cls += " choice--incorrect";
      } else if (choice.id === selected) {
        cls += " choice--selected";
      }
      html += '<label class="' + cls + '">';
      html += '<input type="radio" name="exam-choice-' + q.id + '" data-qid="' + q.id + '" value="' + choice.id + '"' +
        (choice.id === selected ? " checked" : "") +
        (revealed ? " disabled" : "") + ">";
      html += '<span class="choice-letter">' + choice.id + ".</span>";
      html += '<span class="choice-text">' + escapeHtml(choice.text) + "</span>";
      html += "</label>";
    });
    html += "</fieldset>";
    renderingChoices = true;
    choicePointer.down = false;
    choicePointer.moved = false;
    choiceFromKeyboard = false;
    $("exam-choices").innerHTML = html;
    setTimeout(function () {
      syncExamRadios();
      renderingChoices = false;
    }, 0);
  }

  function syncExamRadios() {
    var q = state.examQuestions[state.examIndex];
    if (!q) return;
    var selected = state.examAnswers[q.id];
    $("exam-choices").querySelectorAll("input[type='radio']").forEach(function (input) {
      var on = input.value === selected;
      input.checked = !!on;
      var label = input.closest(".choice");
      if (label && !label.classList.contains("choice--correct") && !label.classList.contains("choice--incorrect")) {
        label.classList.toggle("choice--selected", on);
      }
    });
  }

  function blurExamChoices() {
    var active = document.activeElement;
    if (active && active.closest && active.closest("#exam-choices")) active.blur();
  }

  function renderExamQuestion() {
    var list = state.examQuestions;
    if (list.length === 0) return;
    var q = list[state.examIndex];
    // A practice answer saved before answers were shown instantly is revealed now.
    if (state.examMode === "practice" && state.examAnswers[q.id] != null && !state.examRevealed[q.id]) {
      state.examRevealed[q.id] = true;
    }
    var modeLabel = state.examMode === "practice" ? "Practice" : "Exam";
    var counts = sourceCountText(state.examSourceCounts);
    $("exam-header").textContent = list.length + " questions · " + modeLabel + (counts ? " · " + counts : "");
    $("exam-kicker").textContent = examKicker(q);
    $("exam-question").textContent = q.question;
    renderIllustration($("exam-illustration"), q);
    renderStatements($("exam-statements"), q);
    renderLevelTag($("exam-level-tag"), levelText(q));
    renderExamChoices(q);

    var answeredCount = examAnsweredCount();
    $("exam-progress-text").textContent = "Question " + (state.examIndex + 1) + " of " + list.length +
      " · " + answeredCount + " of " + list.length + " answered";
    $("exam-progress-fill").style.width = (answeredCount / list.length * 100) + "%";

    $("exam-mark").checked = !!state.examMarked[q.id];
    $("exam-guess").checked = !!state.examGuessed[q.id];

    var revealed = state.examMode === "practice" && !!state.examRevealed[q.id];
    var checkBtn = $("exam-check");
    checkBtn.hidden = true;
    checkBtn.disabled = true;

    var fb = $("exam-feedback");
    var refs = $("exam-references");
    if (revealed) {
      var grade = TestEngine.gradeQuestion(q, state.examAnswers[q.id]);
      if (grade.correct) {
        fb.textContent = "Correct";
        fb.className = "feedback feedback--correct";
      } else {
        fb.textContent = "Incorrect — Source answer: " + correctChoice(q);
        fb.className = "feedback feedback--incorrect";
      }
      refs.innerHTML = referenceHtml(q);
    } else {
      fb.textContent = "";
      fb.className = "feedback";
      refs.innerHTML = "";
    }

    $("exam-prev").disabled = state.examIndex === 0;
    $("exam-next").disabled = state.examIndex >= list.length - 1;
    speechOnRender("exam");
  }

  function renderExamNavigator() {
    var html = "";
    for (var i = 0; i < state.examQuestions.length; i++) {
      var q = state.examQuestions[i];
      var cls = "nav-dot";
      if (i === state.examIndex) cls += " nav-dot--current";
      else if (state.examAnswers[q.id] !== undefined) cls += " nav-dot--answered";
      if (state.examMarked[q.id]) cls += " nav-dot--marked";
      if (state.examGuessed[q.id]) cls += " nav-dot--guessed";
      html += '<button type="button" class="' + cls + '" data-idx="' + i + '">' + (i + 1) + "</button>";
    }
    $("exam-navigator").innerHTML = html;
  }

  function examSelectAnswer(letter) {
    var q = state.examQuestions[state.examIndex];
    if (!q || state.examRevealed[q.id]) return;
    state.examAnswers[q.id] = letter;
    if (state.examMode === "practice") {
      // Practice mode shows the source answer as soon as a choice is picked.
      state.examRevealed[q.id] = true;
      renderExamQuestion();
      renderExamNavigator();
      saveState();
      return;
    }
    renderingChoices = true;
    $("exam-choices").querySelectorAll("input[type='radio']").forEach(function (input) {
      input.checked = input.value === letter;
      var label = input.closest(".choice");
      if (label) label.classList.toggle("choice--selected", input.value === letter);
    });
    renderingChoices = false;
    $("exam-check").disabled = false;
    var answeredCount = examAnsweredCount();
    $("exam-progress-text").textContent = "Question " + (state.examIndex + 1) + " of " + state.examQuestions.length +
      " · " + answeredCount + " of " + state.examQuestions.length + " answered";
    $("exam-progress-fill").style.width = (answeredCount / state.examQuestions.length * 100) + "%";
    renderExamNavigator();
    saveState();
  }

  function checkPracticeAnswer() {
    var q = state.examQuestions[state.examIndex];
    if (!q || state.examMode !== "practice") return;
    if (state.examAnswers[q.id] == null) return;
    state.examRevealed[q.id] = true;
    renderExamQuestion();
    saveState();
  }

  function submitExam() {
    var total = state.examQuestions.length;
    var unanswered = total - examAnsweredCount();
    if (unanswered > 0) {
      showModal(
        "You still have " + unanswered + " unanswered question" + (unanswered > 1 ? "s" : "") + ". Unanswered questions are counted as incorrect.",
        [
          { label: "Return to test", cls: "btn--nav", action: hideModal },
          { label: "Submit anyway", cls: "btn--primary", action: finalizeExam }
        ]
      );
    } else {
      finalizeExam();
    }
  }

  function finalizeExam() {
    hideModal();
    state.examInProgress = false;
    state.examSubmitted = true;
    state.examCompletedAt = new Date().toISOString();
    updateResumeButton();
    saveState();
    if (globalThis.AcademyPortal) {
      var finished = currentGrade();
      AcademyPortal.recordTest({
        at: state.examCompletedAt,
        program: state.examProgram || "hazmat",
        percentage: finished.percentage,
        correct: finished.correct,
        total: finished.total,
        label: examSessionLabel(),
        mode: state.examMode
      });
    }
    showResults();
  }

  function examSessionLabel() {
    var parts = [];
    var labels = (state.examSourceCounts || []).map(function (entry) { return entry.label; });
    if (labels.length) parts.push(labels.join(" + "));
    var sessionBook = bookSrcIdFor(state.examProgram || "hazmat");
    if (state.examSourceIds.indexOf(sessionBook) !== -1 && state.examBookFilter && state.examBookFilter !== "all") {
      parts.push(HazmatCatalog.bookFilterLabel(state.examBookFilter, sessionBook));
    }
    if (state.examLevelFilter && state.examLevelFilter !== "both") {
      parts.push(HazmatCatalog.levelFilterLabel(state.examLevelFilter));
    }
    parts.push(state.examQuestions.length + " questions");
    parts.push(state.examMode === "practice" ? "Practice mode" : "Exam mode");
    return parts.join(" · ");
  }

  function formatCompletedAt(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) +
      " at " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }

  function currentGrade() {
    return TestEngine.gradeTest(state.examQuestions, state.examAnswers);
  }

  /* ─── 6. RESULTS ────────────────────────────────── */

  function showResults() {
    var grade = currentGrade();
    var band = getResultBand(grade.percentage);
    var when = formatCompletedAt(state.examCompletedAt);
    $("results-note").textContent = "Test complete · " + examSessionLabel() + (when ? " · " + when : "");
    $("results-score").textContent = grade.percentage + "%";
    $("results-counts").innerHTML =
      grade.correct + " correct of " + grade.total + "<br>" +
      grade.incorrect + " incorrect<br>" +
      grade.unanswered + " unanswered, counted as incorrect";
    var bandEl = $("results-band");
    bandEl.textContent = band.label;
    bandEl.className = "results-band results-band--" + band.cls;
    var ring = $("results-ring-fill");
    if (ring) {
      var circumference = 2 * Math.PI * 68;
      ring.setAttribute("class", "ring-fill ring-fill--" + band.cls);
      ring.setAttribute("stroke-dasharray", (circumference * grade.percentage / 100).toFixed(1) + " 1000");
    }
    $("results-retry-missed").hidden = grade.correct === grade.total;
    showView("view-results");
  }

  function retryMissed() {
    var missed = TestEngine.missedQuestions(state.examQuestions, state.examAnswers);
    if (!missed.length) return;
    beginTest(missed, {
      mode: state.examMode,
      sourceIds: state.examSourceIds,
      programId: state.examProgram,
      bookFilter: state.examBookFilter,
      levelFilter: state.examLevelFilter,
      requestedCount: missed.length,
      sourceCounts: TestEngine.sourceCounts(missed)
    });
  }

  function retakeTest() {
    state.examAnswers = {};
    state.examMarked = {};
    state.examGuessed = {};
    state.examRevealed = {};
    state.examIndex = 0;
    state.examInProgress = true;
    state.examSubmitted = false;
    state.examCompletedAt = null;
    saveState();
    updateResumeButton();
    resumeExam();
  }

  // Same questions, blank answer sheet. Asks first when there is something to lose.
  function restartExam() {
    if (!state.examQuestions.length) return;
    var touched = examAnsweredCount() + Object.keys(state.examMarked).length + Object.keys(state.examGuessed).length;
    if (!touched) {
      retakeTest();
      return;
    }
    showModal(
      "Start this test over? Your answers and marks are cleared and you go back to question 1 of the same " +
      state.examQuestions.length + " questions.",
      [
        { label: "Cancel", cls: "btn--nav", action: hideModal },
        { label: "Start over", cls: "btn--primary btn--danger", action: function () {
          hideModal();
          retakeTest();
        }}
      ]
    );
  }

  function generateAnother() {
    var count = state.examRequestedCount || state.examQuestions.length;
    state.activeTab = "tests";
    selectTab("tests");
    showView("view-home");
    if (state.examSourceIds.length === 1) {
      var radio = document.querySelector('input[name="test-source"][value="' + state.examSourceIds[0] + '"]');
      if (radio && !radio.disabled) radio.checked = true;
    } else if (state.examSourceIds.length > 1) {
      var both = document.querySelector('input[name="test-source"][value="both"]');
      if (both && !both.disabled) both.checked = true;
    }
    var modeRadio = document.querySelector('input[name="test-mode"][value="' + state.examMode + '"]');
    if (modeRadio) modeRadio.checked = true;
    setBookFilterValue(state.examBookFilter);
    setLevelFilterValue(state.examLevelFilter);
    state.pickSource = currentSourceValue();
    saveState();
    refreshEligibility();
    requestExam(count);
  }

  /* ─── 7. REVIEW ─────────────────────────────────── */

  function practiceFlags() {
    return { markedForReview: state.examMarked, guessed: state.examGuessed };
  }

  function enterMissedReview(source) {
    state.missedSource = source === "study" ? "study" : "practice";
    state.reviewFilter = source === "study" ? "missed" : "all";
    rebuildReviewList();
    if (state.missedQuestions.length === 0 && state.missedSource === "study") return;
    state.missedIndex = 0;
    showView("view-missed");
    renderMissedQuestion();
  }

  function rebuildReviewList() {
    if (state.missedSource === "study") {
      state.missedQuestions = studyGetMissed();
      $("review-filters").hidden = true;
      return;
    }
    $("review-filters").hidden = false;
    state.missedQuestions = TestEngine.filterQuestions(
      state.examQuestions,
      state.examAnswers,
      practiceFlags(),
      state.reviewFilter
    );
    document.querySelectorAll("#review-filters [data-filter]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-filter") === state.reviewFilter);
    });
  }

  function renderMissedQuestion() {
    var list = state.missedQuestions;
    $("missed-statements").hidden = true;
    renderIllustration($("missed-illustration"), null);
    $("missed-references").innerHTML = "";
    if (list.length === 0) {
      $("missed-counter").textContent = "No questions in this filter";
      $("missed-header").textContent = "";
      $("missed-question").textContent = "Nothing matches this filter.";
      $("missed-choices").innerHTML = "";
      $("missed-meta").innerHTML = "";
      $("missed-level-tag").textContent = "";
      $("missed-prev").disabled = true;
      $("missed-next").disabled = true;
      return;
    }
    var q = list[state.missedIndex];
    var correct = correctChoice(q);
    var fromStudy = state.missedSource === "study";
    var userAnswer = fromStudy ? state.studyAnswers[q.id] : state.examAnswers[q.id];

    $("missed-counter").textContent = (fromStudy ? "Missed question " : "Question ") +
      (state.missedIndex + 1) + " of " + list.length;
    $("missed-header").textContent = questionLabel(q) + "\u2003\u2003Original #" + q.originalNumber;
    $("missed-question").textContent = q.question;
    renderIllustration($("missed-illustration"), q);
    renderStatements($("missed-statements"), q);
    renderLevelTag($("missed-level-tag"), levelText(q));

    var html = "";
    choiceEntries(q).forEach(function (choice) {
      var cls = "choice choice--locked";
      if (choice.id === correct) cls += " choice--correct";
      if (choice.id === userAnswer && userAnswer !== correct) cls += " choice--incorrect";
      html += '<div class="' + cls + '">';
      html += '<span class="choice-letter">' + choice.id + ".</span>";
      html += '<span class="choice-text">' + escapeHtml(choice.text) + "</span>";
      html += "</div>";
    });
    html += '<div class="missed-answer-row">';
    html += '<span class="missed-your-answer">Your answer: ' + (userAnswer || "\u2014") + "</span>";
    html += '<span class="missed-correct-answer">Source answer: ' + (correct || "\u2014") + "</span>";
    html += "</div>";
    $("missed-choices").innerHTML = html;

    if (fromStudy) {
      $("missed-meta").innerHTML =
        "<span>Level: " + escapeHtml(q.level || "") + "</span>" +
        "<span>Objective: " + escapeHtml(q.objective || "") + "</span>";
    } else {
      var flags = [];
      if (state.examMarked[q.id]) flags.push("Marked for review");
      if (state.examGuessed[q.id]) flags.push("Marked as guessed");
      $("missed-references").innerHTML = referenceHtml(q);
      $("missed-meta").innerHTML = flags.length ? "<span>" + flags.join(" · ") + "</span>" : "";
    }

    $("missed-prev").disabled = state.missedIndex === 0;
    $("missed-next").disabled = state.missedIndex >= list.length - 1;
    speechOnRender("missed");
  }

  /* ─── 7b. COMPLETION REPORT (full right / wrong review) ── */

  function questionStatus(q, answer) {
    if (answer === undefined || answer === null || answer === "") return "unanswered";
    return answer === correctChoice(q) ? "correct" : "incorrect";
  }

  function gradeList(questions, answers) {
    var given = answers || {};
    var statuses = {};
    var correct = 0;
    var wrong = 0;
    var unanswered = 0;
    (questions || []).forEach(function (q) {
      var status = questionStatus(q, given[q.id]);
      statuses[q.id] = status;
      if (status === "correct") correct++;
      else if (status === "incorrect") wrong++;
      else unanswered++;
    });
    var total = (questions || []).length;
    return {
      correct: correct,
      wrong: wrong,
      unanswered: unanswered,
      incorrect: total - correct,
      total: total,
      percentage: total === 0 ? 0 : Math.round((correct / total) * 100),
      statuses: statuses
    };
  }

  function reportData() {
    if (state.reportSource === "study") {
      return {
        source: "study",
        questions: state.studyFiltered,
        answers: state.studyAnswers,
        flags: { markedForReview: {}, guessed: {} }
      };
    }
    return {
      source: "practice",
      questions: state.examQuestions,
      answers: state.examAnswers,
      flags: practiceFlags()
    };
  }

  function enterReport(source) {
    state.reportSource = source === "study" ? "study" : "practice";
    state.reportFilter = "all";
    state.reportReturnView = state.reportSource === "study" ? "view-study" : "view-results";
    var data = reportData();
    if (!data.questions.length) return;
    renderReport(data);
    showView("view-report");
  }

  function statusLabel(status) {
    if (status === "correct") return "Correct";
    if (status === "incorrect") return "Wrong";
    return "Unanswered";
  }

  function isHandout(q) {
    // Raw QUESTION_BANK items carry `quiz`; catalog records carry the standard.
    return !!(q.quiz || q.standard === "NFPA 472" || q.sourceId === "instructor-handouts");
  }

  function lookupHtml(q) {
    var html = '<div class="report-lookup">';
    html += '<p class="report-lookup-title">Where to find it</p>';
    if (isHandout(q)) {
      var bits = [];
      if (q.objective) {
        var objective = String(q.objective);
        bits.push(/^NFPA/i.test(objective) ? "Objective " + escapeHtml(objective) : "NFPA 472 objective " + escapeHtml(objective));
      }
      if (q.level) bits.push(escapeHtml(q.level) + " level");
      bits.push(escapeHtml(questionLabel(q)) + " handout, question " + escapeHtml(String(q.originalNumber)));
      html += "<p>" + bits.join(" · ") + ".</p>";
      html += '<p class="report-lookup-note">Look up the NFPA 472 objective in the instructor handout and the matching chapter of your text to read why this answer is correct.</p>';
    } else {
      var refs = (q.references || []).filter(function (ref) { return ref && ref.text; });
      if (refs.length) {
        html += "<ul>";
        refs.forEach(function (ref) {
          html += "<li>" + escapeHtml(ref.text);
          if (ref.incomplete) html += ' <span class="ref-flag">Part of this citation could not be read.</span>';
          html += "</li>";
        });
        html += "</ul>";
      } else {
        html += "<p>The source key gives no page reference for this question.</p>";
      }
      html += '<p class="report-lookup-note">Answer letter and page references come from the ' + escapeHtml(q.sourceLabel || "exam prep book") + ' answer key and have not been independently verified. Read the cited pages for the reasoning behind the answer.</p>';
    }
    html += "</div>";
    if (q.explanation) {
      html += '<div class="report-why"><p class="report-lookup-title">Why</p><p>' + escapeHtml(q.explanation) + "</p></div>";
    }
    return html;
  }

  function reportKicker(q) {
    var parts = [];
    if (isHandout(q)) {
      parts.push(questionLabel(q));
    } else {
      if (q.sourceLabel) parts.push(q.sourceLabel);
      if (q.examShort) parts.push(q.examShort);
    }
    parts.push("Original #" + q.originalNumber + pageRefText(q));
    var level = levelText(q);
    if (level) parts.push(level);
    return parts.join(" · ");
  }

  function reportCardHtml(q, index, status, userAnswer, flags) {
    var correct = correctChoice(q);
    var html = '<article class="report-card report-card--' + status + '" id="report-q-' + (index + 1) + '">';
    html += '<header class="report-card-head">';
    html += '<span class="report-card-num">Question ' + (index + 1) + "</span>";
    html += '<span class="report-status report-status--' + status + '">' + statusLabel(status) + "</span>";
    html += "</header>";
    html += '<p class="question-kicker">' + escapeHtml(reportKicker(q)) + "</p>";
    html += '<p class="report-question">' + escapeHtml(q.question) + "</p>";
    if (q.illustration && q.illustration.asset) {
      html += '<figure class="question-illustration question-illustration--report">' +
        illustrationHtml(q, { caption: true }) + "</figure>";
    }
    var statements = (q.statements || []).filter(function (s) { return s && s.text; });
    if (statements.length) {
      html += '<ol class="statements">' + statements.map(function (s) {
        return "<li>" + escapeHtml(s.text) + "</li>";
      }).join("") + "</ol>";
    }
    html += '<div class="choices">';
    choiceEntries(q).forEach(function (choice) {
      var cls = "choice choice--locked";
      if (choice.id === correct) cls += " choice--correct";
      if (choice.id === userAnswer && userAnswer !== correct) cls += " choice--incorrect";
      html += '<div class="' + cls + '">';
      html += '<span class="choice-letter">' + choice.id + ".</span>";
      html += '<span class="choice-text">' + escapeHtml(choice.text) + "</span>";
      if (choice.id === correct) html += '<span class="choice-tag choice-tag--correct">Correct</span>';
      else if (choice.id === userAnswer) html += '<span class="choice-tag choice-tag--yours">Your pick</span>';
      html += "</div>";
    });
    html += "</div>";
    html += '<div class="report-answers">';
    if (status === "unanswered") {
      html += '<span class="report-your report-your--none">Not answered</span>';
    } else {
      html += '<span class="report-your' + (status === "correct" ? " report-your--right" : "") + '">Your answer: ' +
        escapeHtml(userAnswer) + "</span>";
    }
    html += '<span class="report-correct">Correct answer: ' + escapeHtml(correct || "\u2014") + "</span>";
    html += "</div>";
    html += lookupHtml(q);
    var marks = [];
    if (flags.markedForReview && flags.markedForReview[q.id]) marks.push("You marked this for review");
    if (flags.guessed && flags.guessed[q.id]) marks.push("You marked this as a guess");
    if (marks.length) html += '<p class="report-flags">' + marks.join(" · ") + "</p>";
    html += "</article>";
    return html;
  }

  function reportBreakdownHtml(questions, grade) {
    var groups = [];
    var index = {};
    questions.forEach(function (q) {
      var label = questionLabel(q);
      if (index[label] == null) {
        index[label] = groups.length;
        groups.push({ label: label, total: 0, correct: 0 });
      }
      var group = groups[index[label]];
      group.total++;
      if (grade.statuses[q.id] === "correct") group.correct++;
    });
    if (groups.length < 2) return "";
    groups.sort(function (a, b) {
      var pa = a.correct / a.total;
      var pb = b.correct / b.total;
      return pa - pb || a.label.localeCompare(b.label);
    });
    return groups.map(function (group) {
      var pct = Math.round((group.correct / group.total) * 100);
      var band = getBand(pct);
      return '<div class="breakdown-row">' +
        '<span class="breakdown-label">' + escapeHtml(group.label) + "</span>" +
        '<span class="breakdown-bar"><span class="breakdown-fill breakdown-fill--' + band.cls + '" style="width:' + pct + '%"></span></span>' +
        '<span class="breakdown-count">' + group.correct + " / " + group.total + " · " + pct + "%</span>" +
        "</div>";
    }).join("");
  }

  function renderReportActions(data, grade) {
    var el = $("report-actions");
    el.innerHTML = "";
    function add(label, cls, action) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn " + cls;
      btn.textContent = label;
      btn.addEventListener("click", action);
      el.appendChild(btn);
    }
    if (data.source === "practice") {
      if (grade.correct < grade.total) add("Retry the questions you missed", "btn--primary", retryMissed);
      add("Retake this test", "btn--nav", retakeTest);
      add("Generate another test", "btn--nav", generateAnother);
      add("Back to score", "btn--nav", function () { showView("view-results"); });
    } else {
      add("Keep studying", "btn--primary", function () { showView("view-study"); });
      if (grade.wrong > 0) add("Step through missed questions", "btn--nav", function () { enterMissedReview("study"); });
    }
    add("Return home", "btn--text", function () {
      selectTab(data.source === "practice" ? "tests" : state.activeTab);
      showView("view-home");
    });
  }

  function renderReport(data) {
    var grade = gradeList(data.questions, data.answers);
    var band = getResultBand(grade.percentage);
    var complete = grade.unanswered === 0;

    if (data.source === "practice") {
      var when = formatCompletedAt(state.examCompletedAt);
      $("report-kicker").textContent = "Practice test · " + examSessionLabel() + (when ? " · " + when : "");
      $("report-title").textContent = "Test complete";
    } else {
      $("report-kicker").textContent = "Study session · " + studySetLabel();
      $("report-title").textContent = complete ? "Study set complete" : "Study review so far";
    }
    $("report-score").textContent = grade.percentage + "%";
    var bandEl = $("report-band");
    bandEl.textContent = band.label;
    bandEl.className = "results-band results-band--" + band.cls;

    $("report-stats").innerHTML =
      '<span class="report-stat report-stat--correct"><strong>' + grade.correct + "</strong> right</span>" +
      '<span class="report-stat report-stat--wrong"><strong>' + grade.wrong + "</strong> wrong</span>" +
      '<span class="report-stat report-stat--unanswered"><strong>' + grade.unanswered + "</strong> unanswered</span>" +
      '<span class="report-stat"><strong>' + grade.total + "</strong> total</span>";

    var note;
    if (grade.correct === grade.total) {
      note = "You answered every question correctly. Read back through the review below so the reasoning sticks, not just the letters.";
    } else if (data.source === "practice") {
      note = "You missed " + grade.incorrect + " of " + grade.total + ". Every question is listed below with the correct answer and where to find the material in the source text. Unanswered questions count as wrong, the same as on the real exam.";
    } else {
      note = "You missed " + grade.wrong + " of " + grade.total + (complete ? "" : " answered so far") +
        ". Every question is listed below with the correct answer and where to find the material in the source text.";
    }
    $("report-note").textContent = note;

    var breakdown = reportBreakdownHtml(data.questions, grade);
    $("report-breakdown-section").hidden = !breakdown;
    $("report-breakdown").innerHTML = breakdown;

    renderReportActions(data, grade);
    renderReportList(data, grade);
  }

  function renderReportList(data, grade) {
    data = data || reportData();
    grade = grade || gradeList(data.questions, data.answers);
    var filter = state.reportFilter;
    document.querySelectorAll("#report-filters [data-filter]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-filter") === filter);
    });
    var html = "";
    var shown = 0;
    data.questions.forEach(function (q, index) {
      var status = grade.statuses[q.id];
      if (filter === "correct" && status !== "correct") return;
      if (filter === "missed" && status !== "incorrect") return;
      if (filter === "unanswered" && status !== "unanswered") return;
      shown++;
      html += reportCardHtml(q, index, status, data.answers[q.id], data.flags);
    });
    if (!shown) {
      html = '<p class="report-empty">No questions match this filter.</p>';
    }
    $("report-list").innerHTML = html;
  }

  function reviewCardHtml(q) {
    var excluded = q.reviewStatus === "unresolved" || !q.eligibleForScoredTest;
    var html = '<article class="review-card">';
    html += "<h3>Question " + q.originalNumber;
    html += excluded
      ? ' <span class="status-pill">Excluded from scored tests</span>'
      : ' <span class="status-pill status-pill--flag">Flagged, still in tests</span>';
    html += "</h3>";
    html += '<p class="source-note">Key: ' + escapeHtml(q.keyHeader || "") + "</p>";
    if (q.sourceAnswerLetter) {
      html += "<p>Source answer letter: " + escapeHtml(q.sourceAnswerLetter) + ".</p>";
    }
    if (q.illustration && q.illustration.asset) {
      html += "<figure class=\"question-illustration question-illustration--review\">" +
        illustrationHtml(q, { caption: true }) + "</figure>";
    } else if (q.illustration && q.illustration.required) {
      html += "<p><strong>Needs an illustration that is not in the import.</strong> " +
        escapeHtml(q.illustration.description || "") + "</p>";
    }
    (q.issues || []).forEach(function (issue) {
      html += "<p><strong>" + escapeHtml(issue.summary) + "</strong></p>";
      if (issue.excerpt) html += '<p class="review-excerpt">' + escapeHtml(issue.excerpt) + "</p>";
      if (issue.correction) html += "<p>" + escapeHtml(issue.correction) + "</p>";
    });
    (q.reviewNotes || []).forEach(function (note) {
      html += '<p class="source-note">' + escapeHtml(note) + "</p>";
    });
    if (q.duplicateIds && q.duplicateIds.length) {
      html += '<p class="source-note">Same question as: ' + escapeHtml(q.duplicateIds.join(", ")) + ".</p>";
    }
    if (q.originalSourceText) {
      html += "<details><summary>Source excerpt</summary><p class=\"review-excerpt\">" +
        escapeHtml(q.originalSourceText) + "</p></details>";
    }
    html += "</article>";
    return html;
  }

  function renderContentReview() {
    var sourceId = bookSrcId();
    var report = HazmatCatalog.bookReport(sourceId);
    $("review-summary").textContent = report.label + ": " + report.imported + " imported records across " + report.exams.length +
      " exams. " + report.eligible + " can be used in a scored test (" + report.distinctEligible +
      " distinct questions after duplicates across exams are grouped). " + report.held +
      " are held for review and excluded; " + report.needsReview +
      " are flagged but still in tests. Source answers are not independently verified.";
    var html = "";
    HazmatCatalog.examsForSource(sourceId).forEach(function (exam) {
      var examReport = HazmatCatalog.examReport(exam);
      var flagged = exam.questions.filter(function (q) {
        return q.reviewStatus !== "source_imported" || (q.issues && q.issues.length);
      });
      html += '<h3 class="review-exam-heading">' + escapeHtml(exam.label) + "</h3>";
      html += '<p class="source-note">' + examReport.imported + " imported · " + examReport.eligible +
        " eligible · " + examReport.held + " held for review · " + examReport.needsReview +
        " flagged but in tests · " + examReport.missingIllustrations + " need illustrations · " +
        examReport.citationIssues + " with citation issues · in " + examReport.duplicateGroups +
        " duplicate groups.</p>";
      flagged.forEach(function (q) { html += reviewCardHtml(q); });
    });
    $("review-list").innerHTML = html;
    showView("view-review");
  }

  function renderExamPrepIntro() {
    var source = HazmatCatalog.bookSourceForProgram(activeProgramId());
    var cardTitle = $("exam-prep-card-title");
    if (cardTitle) cardTitle.textContent = source ? source.label : "Exam Prep Book";
    if (!source || !source.exams.length) {
      $("exam-prep-title").textContent = "No book exams loaded";
      $("exam-prep-summary").textContent = "";
      $("exam-prep-exams").replaceChildren();
      $("exam-prep-intro").innerHTML = "";
      return;
    }
    var report = HazmatCatalog.bookReport(source.id);
    var exams = source.exams;
    $("exam-prep-title").textContent = exams.length === 1
      ? exams[0].label
      : exams.length + " book examinations: " + exams.map(function (exam) {
        return exam.shortLabel.replace(/^Examination\s+/, "");
      }).join(", ");
    var summaryText = report.imported + " imported records. " + report.eligible +
      " have a complete question, four choices, and a source answer; " + report.distinctEligible +
      " of those are distinct once duplicate questions across exams are grouped. " + report.held +
      " records are held for review. Source answers are not independently verified.";
    $("exam-prep-summary").textContent = report.eligible + " scorable · " + exams.length + " exams";

    var list = $("exam-prep-exams");
    list.replaceChildren();
    exams.forEach(function (exam) {
      var r = HazmatCatalog.examReport(exam);
      var button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn--secondary";
      var title = document.createElement("strong");
      var subtitle = exam.level ? (exam.level === "operations" ? "Operations" : "Awareness")
        : (exam.meta && exam.meta.subtitle ? exam.meta.subtitle : "");
      title.textContent = exam.shortLabel + (subtitle ? " — " + subtitle : "");
      var detail = document.createElement("span");
      detail.textContent = r.imported + " imported · " + r.eligible + " eligible · " + r.held + " held for review";
      button.appendChild(title);
      button.appendChild(detail);
      button.addEventListener("click", function () { enterExamPrepStudy(exam.id); });
      list.appendChild(button);
    });

    var html = "<p>" + escapeHtml(summaryText) + "</p>";
    html += '<table class="exam-report"><thead><tr><th>Exam</th><th>Imported</th><th>Eligible</th>' +
      "<th>Held</th><th>Flagged</th></tr></thead><tbody>";
    report.exams.forEach(function (r) {
      html += "<tr><td>" + escapeHtml(r.shortLabel) + "</td><td>" + r.imported + "</td><td>" + r.eligible +
        "</td><td>" + r.held + "</td><td>" + r.needsReview + "</td></tr>";
    });
    html += "<tr><th>All exams</th><th>" + report.imported + "</th><th>" + report.eligible + " (" +
      report.distinctEligible + " distinct)</th><th>" + report.held + "</th><th>" + report.needsReview +
      "</th></tr></tbody></table>";
    exams.forEach(function (exam) {
      var meta = exam.meta;
      if (!meta) return;
      html += "<h4>" + escapeHtml(exam.label) + "</h4>";
      if (meta.subtitle) html += '<p class="source-note">' + escapeHtml(meta.subtitle) + "</p>";
      if (meta.questionPages && meta.keyPages) {
        html += '<p class="source-note">Questions on printed pages ' + escapeHtml(meta.questionPages.join("-")) +
          "; " + escapeHtml(meta.keyAppendix || "answer key") + " entries on printed pages " + escapeHtml(meta.keyPages.join("-")) + ".</p>";
      }
      if (meta.directions) html += "<p>" + escapeHtml(meta.directions) + "</p>";
      if (meta.answerNote) html += '<p class="source-note">' + escapeHtml(meta.answerNote) + "</p>";
      if (meta.readingList && meta.readingList.length) {
        html += "<ol>";
        meta.readingList.forEach(function (line) { html += "<li>" + escapeHtml(line) + "</li>"; });
        html += "</ol>";
      }
      if (meta.excludedNote) html += "<p>" + escapeHtml(meta.excludedNote) + "</p>";
      (meta.sourceNotes || []).forEach(function (note) {
        html += '<p class="source-note">' + escapeHtml(note) + "</p>";
      });
    });
    $("exam-prep-intro").innerHTML = html;
  }

  /* ─── 8. LOCALSTORAGE PERSISTENCE ───────────────── */

  function applySession(session) {
    state.examQuestions = session.questions || [];
    state.examAnswers = session.answers || {};
    state.examMarked = session.markedForReview || {};
    state.examGuessed = session.guessed || {};
    state.examRevealed = session.revealed || {};
    state.examIndex = session.index || 0;
    state.examMode = session.mode || "exam";
    state.examSourceIds = session.sourceIds || [];
    state.examProgram = session.programId ||
      HazmatCatalog.programForSource(state.examSourceIds[0]) || "hazmat";
    state.examBookFilter = session.bookFilter || "all";
    state.examLevelFilter = HazmatCatalog.normalizeLevelFilter(session.levelFilter);
    state.examRequestedCount = session.requestedCount || state.examQuestions.length;
    state.examInProgress = !!session.inProgress;
    state.examSubmitted = !!session.submitted;
    state.examSourceCounts = TestEngine.sourceCounts(state.examQuestions);
    if (state.examIndex >= state.examQuestions.length) state.examIndex = 0;
  }

  function saveState() {
    state.pickByProgram = pickSnapshot();
    try {
      var data = {
        studyBank: state.studyBank,
        studyAnswers: state.studyAnswers,
        studyIndex: state.studyIndex,
        studyFilterLevel: state.studyFilterLevel,
        studyFilterQuiz: state.studyFilterQuiz,
        studyFilterExam: state.studyFilterExam,
        studyShuffled: state.studyShuffled,
        studySeed: state.studySeed,
        studySource: state.studySource,
        pickSource: state.pickSource,
        examBookFilter: state.pickBookFilter,
        examLevelFilter: state.pickLevelFilter,
        pickShuffleQuestions: state.pickShuffleQuestions,
        pickByProgram: pickSnapshot(),
        examCompletedAt: state.examCompletedAt,
        practiceSession: TestEngine.serializeSession({
          questions: state.examQuestions,
          answers: state.examAnswers,
          markedForReview: state.examMarked,
          guessed: state.examGuessed,
          revealed: state.examRevealed,
          index: state.examIndex,
          mode: state.examMode,
          programId: state.examProgram,
          sourceIds: state.examSourceIds,
          bookFilter: state.examBookFilter,
          levelFilter: state.examLevelFilter,
          requestedCount: state.examRequestedCount,
          inProgress: state.examInProgress,
          submitted: state.examSubmitted
        })
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // localStorage unavailable
    }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      state.studyBank = data.studyBank || "handout";
      state.studyAnswers = data.studyAnswers || {};
      state.studyIndex = data.studyIndex || 0;
      state.studyFilterLevel = data.studyFilterLevel || "all";
      state.studyFilterQuiz = data.studyFilterQuiz || "all";
      state.studyFilterExam = data.studyFilterExam || "all";
      state.studyShuffled = data.studyShuffled || false;
      state.studySeed = data.studySeed || null;
      state.studySource = data.studySource || "";
      // Older saves kept one set of builder choices (always HazMat). Newer saves keep one per program.
      state.pickByProgram = data.pickByProgram && typeof data.pickByProgram === "object" ? data.pickByProgram : {};
      if (!data.pickByProgram && (data.pickSource || data.examBookFilter)) {
        state.pickByProgram.hazmat = {
          source: data.pickSource || sourceChoiceFromIds(data.practiceSession && data.practiceSession.sourceIds) || "instructor-handouts",
          bookFilter: data.examBookFilter || "all"
        };
      }
      var saved = state.pickByProgram[activeProgramId()] || {};
      state.pickBookFilter = savedBookFilter(saved.bookFilter);
      state.pickLevelFilter = HazmatCatalog.normalizeLevelFilter(data.examLevelFilter);
      state.pickShuffleQuestions = data.pickShuffleQuestions !== false;
      state.pickSource = saved.source || defaultSourceValue();
      state.examCompletedAt = data.examCompletedAt || null;

      if (data.practiceSession && data.practiceSession.questionIds) {
        var session = TestEngine.restoreSession(data.practiceSession, HazmatCatalog.byId);
        if (session && session.questions.length === data.practiceSession.questionIds.length) {
          applySession(session);
        }
        return;
      }

      if (data.examQuestionIds && data.examQuestionIds.length) {
        var ids = data.examQuestionIds.map(function (id) {
          var text = String(id);
          if (text.indexOf("handout-") === 0 || text.indexOf("exam-") === 0) return text;
          return "handout-" + text;
        });
        var answers = {};
        Object.keys(data.examAnswers || {}).forEach(function (key) {
          var mapped = key.indexOf("handout-") === 0 || key.indexOf("exam-") === 0 ? key : "handout-" + key;
          answers[mapped] = data.examAnswers[key];
        });
        var legacy = TestEngine.restoreSession({
          questionIds: ids,
          answers: answers,
          index: data.examIndex || 0,
          mode: "exam",
          sourceIds: ["instructor-handouts"],
          requestedCount: ids.length,
          inProgress: !!data.examInProgress,
          submitted: false
        }, HazmatCatalog.byId);
        if (legacy && legacy.questions.length === ids.length) applySession(legacy);
      }
    } catch (e) {
      // corrupted or unavailable
    }
  }

  // A saved book filter that names exams the program on screen does not have
  // (for example after a program switch) falls back to every exam.
  function savedBookFilter(value) {
    var normalized = HazmatCatalog.normalizeBookFilter(value || "all", bookSrcId());
    if (Array.isArray(normalized) && !normalized.length) return "all";
    return normalized;
  }

  // Builder choices for every program, with the on-screen program's current values folded in.
  function pickSnapshot() {
    var snapshot = {};
    Object.keys(state.pickByProgram || {}).forEach(function (key) { snapshot[key] = state.pickByProgram[key]; });
    snapshot[activeProgramId()] = { source: state.pickSource, bookFilter: state.pickBookFilter };
    return snapshot;
  }

  // Called by the portal when the program on screen changes. Re-renders every
  // panel that lists this program's sources, exams, and levels.
  function refreshProgram() {
    var program = activeProgramId();
    var saved = state.pickByProgram[program] || {};
    state.pickBookFilter = savedBookFilter(saved.bookFilter);
    state.pickSource = saved.source || defaultSourceValue();
    renderSourceOptions();
    renderHandoutQuizzes();
    renderExamPrepIntro();
    renderBookFilters();
    configureSources();
    setSourceValue(state.pickSource);
    var levelFieldset = $("level-fieldset");
    if (levelFieldset) levelFieldset.hidden = !programHasLevels();
    refreshEligibility();
    updateResumeButton();
  }

  function clearProgress() {
    showModal(
      "This will erase all saved progress, including study answers and any in-progress exam. This cannot be undone.",
      [
        { label: "Cancel", cls: "btn--nav", action: hideModal },
        { label: "Clear Progress", cls: "btn--primary btn--danger", action: function () {
          hideModal();
          try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
          if (globalThis.AcademyPortal) AcademyPortal.clearProgress();
          state.studyAnswers = {};
          state.studyIndex = 0;
          state.studyFilterLevel = "all";
          state.studyFilterQuiz = "all";
          state.studyFilterExam = "all";
          state.studyShuffled = false;
          state.studySeed = null;
          state.studyBank = "handout";
          state.examQuestions = [];
          state.examAnswers = {};
          state.examMarked = {};
          state.examGuessed = {};
          state.examRevealed = {};
          state.examIndex = 0;
          state.examInProgress = false;
          state.examSubmitted = false;
          state.examSourceIds = [];
          state.examProgram = "hazmat";
          state.pickByProgram = {};
          state.studySource = "";
          state.examBookFilter = "all";
          state.examLevelFilter = "both";
          state.pickSource = "instructor-handouts";
          state.pickBookFilter = "all";
          state.pickLevelFilter = "both";
          state.examRequestedCount = 0;
          state.examSourceCounts = [];
          state.examCompletedAt = null;
          state.studyCompletedKey = "";
          setSourceValue("instructor-handouts");
          setBookFilterValue("all");
          setLevelFilterValue("both");
          updateResumeButton();
          refreshEligibility();
        }}
      ]
    );
  }

  /* ─── 9. KEYBOARD SHORTCUTS ─────────────────────── */

  function isWhatsNewOpen() {
    return !$("whats-new-overlay").classList.contains("hidden");
  }

  function isModalOpen() {
    return !$("modal-overlay").classList.contains("hidden") || isWhatsNewOpen();
  }

  function isInputFocused() {
    var el = document.activeElement;
    if (!el) return false;
    var tag = el.tagName;
    if (tag === "TEXTAREA" || tag === "SELECT") return true;
    if (tag === "INPUT") {
      var type = (el.type || "").toLowerCase();
      return type !== "radio" && type !== "checkbox";
    }
    return false;
  }

  function answerLetter(key) {
    if (key === "a" || key === "A") return "A";
    if (key === "b" || key === "B") return "B";
    if (key === "c" || key === "C") return "C";
    if (key === "d" || key === "D") return "D";
    return null;
  }

  function navShortcutAllowed(e) {
    if (!e.isTrusted || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return false;
    if (!document.hasFocus()) return false;
    return !!document.querySelector(".view.active");
  }

  function letterShortcutAllowed(e) {
    if (!navShortcutAllowed(e)) return false;
    if (Date.now() - lastTypingAt < 350) return false;
    return true;
  }

  function moveExamChoice(direction) {
    var q = state.examQuestions[state.examIndex];
    if (!q || state.examRevealed[q.id]) return;
    var ids = ["A", "B", "C", "D"];
    var focused = document.activeElement && document.activeElement.value;
    var start = ids.indexOf(focused);
    if (start === -1) start = ids.indexOf(state.examAnswers[q.id]);
    if (start === -1) start = 0;
    else start = (start + direction + ids.length) % ids.length;
    var letter = ids[start];
    // In practice mode a pick reveals the answer, so arrows only move focus.
    if (state.examMode !== "practice") examSelectAnswer(letter);
    var radio = $("exam-choices").querySelector('input[value="' + letter + '"]');
    if (radio) radio.focus();
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isModalOpen()) {
      e.preventDefault();
      if (isWhatsNewOpen()) hideWhatsNew();
      else hideModal();
      return;
    }

    var isReadKey = e.key === "r" || e.key === "R";
    if (!answerLetter(e.key) && !isReadKey && e.key && e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      lastTypingAt = Date.now();
    }

    if (isModalOpen() || isInputFocused()) return;
    if (!navShortcutAllowed(e)) return;

    var activeView = document.querySelector(".view.active");
    var viewId = activeView.id;
    var inExamChoices = e.target.closest && e.target.closest("#exam-choices");

    if (inExamChoices && (e.key === " " || e.key === "Spacebar")) {
      choiceFromKeyboard = true;
      return;
    }

    if (isReadKey && SPEECH_VIEWS[viewId]) {
      e.preventDefault();
      toggleSpeaking(SPEECH_VIEWS[viewId]);
      return;
    }

    var inStudyChoice = e.target.closest && e.target.closest("#study-choices .choice");

    if (viewId === "view-study") {
      var studyLetter = answerLetter(e.key);
      if (studyLetter && letterShortcutAllowed(e)) { e.preventDefault(); studySelectAnswer(studyLetter); }
      else if (inStudyChoice && (e.key === "Enter" || e.key === " " || e.key === "Spacebar")) {
        e.preventDefault();
        studySelectAnswer(inStudyChoice.dataset.letter);
      }
      else if (e.key === "ArrowLeft") { e.preventDefault(); studyPrev(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); studyNext(); }
    } else if (viewId === "view-exam") {
      var examLetter = answerLetter(e.key);
      if (examLetter && letterShortcutAllowed(e)) { e.preventDefault(); examSelectAnswer(examLetter); }
      else if (inExamChoices && e.key === "ArrowDown") { e.preventDefault(); moveExamChoice(1); }
      else if (inExamChoices && e.key === "ArrowUp") { e.preventDefault(); moveExamChoice(-1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); examPrev(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); examNext(); }
      else if (e.key === "Enter" && inExamChoices) {
        e.preventDefault();
        var focusedChoice = e.target.value;
        if (state.examMode === "practice" && answerLetter(focusedChoice)) examSelectAnswer(focusedChoice);
      }
    } else if (viewId === "view-missed") {
      if (e.key === "ArrowLeft") { e.preventDefault(); missedPrev(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); missedNext(); }
    }
  });

  /* ─── 9b. READ ALOUD ────────────────────────────── */

  var SPEECH_KEY = "hazmat-study-speech";
  var SPEECH_VIEWS = { "view-study": "study", "view-exam": "exam", "view-missed": "missed" };
  var speechSupported = typeof window !== "undefined" && "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance === "function";
  var SPEECH_VOICE_KEY = "hazmat-study-speech-voice";
  var SPEECH_RATE_KEY = "hazmat-study-speech-rate";
  var speech = { run: 0, speaking: false, auto: false, lastKey: {}, marked: null, voiceName: "", rate: 1, voices: [] };

  try {
    speech.auto = localStorage.getItem(SPEECH_KEY) === "auto";
    speech.voiceName = localStorage.getItem(SPEECH_VOICE_KEY) || "";
    speech.rate = parseFloat(localStorage.getItem(SPEECH_RATE_KEY)) || 1;
  } catch (e) {}

  // Joke and old synthesizer voices that ship with macOS; never worth offering.
  var SPEECH_SKIP = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/;

  // Higher is more natural: downloaded Premium / Enhanced voices and the
  // browsers' online neural voices come before the stock system voice.
  function voiceScore(voice) {
    var score = 0;
    if (/premium|natural|neural/i.test(voice.name)) score = 50;
    else if (/enhanced/i.test(voice.name)) score = 40;
    else if (/^Google /.test(voice.name)) score = 30;
    else if (voice.default) score = 20;
    else score = 10;
    if (voice.lang === "en-US" || voice.lang === "en_US") score += 5;
    return score;
  }

  function loadVoices() {
    var all = window.speechSynthesis.getVoices() || [];
    speech.voices = all.filter(function (voice) {
      return /^en([-_]|$)/i.test(voice.lang) && !SPEECH_SKIP.test(voice.name);
    }).sort(function (a, b) {
      return voiceScore(b) - voiceScore(a) || a.name.localeCompare(b.name);
    });
    var html = speech.voices.map(function (voice) {
      var region = voice.lang.replace("_", "-").split("-")[1];
      var label = voice.name.replace(/ \(English \([^)]*\)\)/, "") + (region && region !== "US" ? " (" + region + ")" : "");
      return '<option value="' + escapeHtml(voice.name) + '">' + escapeHtml(label) + "</option>";
    }).join("");
    var current = currentVoice();
    document.querySelectorAll(".speak-voice").forEach(function (select) {
      select.innerHTML = html;
      select.hidden = speech.voices.length < 2;
      if (current) select.value = current.name;
    });
  }

  // The voice the reader picked, or the most natural one this device has.
  function currentVoice() {
    var picked = null;
    speech.voices.forEach(function (voice) { if (voice.name === speech.voiceName) picked = voice; });
    return picked || speech.voices[0] || null;
  }

  // The question on screen for a view, the answer picked, and whether the source answer is showing.
  function speechContext(view) {
    var q, answer, revealed;
    if (view === "study") {
      q = state.studyFiltered[state.studyIndex];
      answer = q && state.studyAnswers[q.id];
      revealed = answer !== undefined;
    } else if (view === "exam") {
      q = state.examQuestions[state.examIndex];
      answer = q && state.examAnswers[q.id];
      revealed = !!q && state.examMode === "practice" && !!state.examRevealed[q.id];
    } else {
      q = state.missedQuestions[state.missedIndex];
      answer = q && (state.missedSource === "study" ? state.studyAnswers[q.id] : state.examAnswers[q.id]);
      revealed = true;
    }
    if (!q) return null;
    return { q: q, answer: answer, revealed: revealed };
  }

  function choiceTextFor(q, letter) {
    var found = "";
    choiceEntries(q).forEach(function (choice) { if (choice.id === letter) found = choice.text; });
    return found;
  }

  function resultSegment(view, ctx) {
    var correct = correctChoice(ctx.q);
    var text;
    if (ctx.answer == null || ctx.answer === "") {
      text = "Not answered. The source answer is " + correct + ". " + choiceTextFor(ctx.q, correct);
    } else if (ctx.answer === correct) {
      text = "Correct. The answer is " + correct + ". " + choiceTextFor(ctx.q, correct);
    } else {
      text = "Incorrect. You chose " + ctx.answer + ". The source answer is " + correct + ". " + choiceTextFor(ctx.q, correct);
    }
    var el = view === "missed" ? document.querySelector("#missed-choices .missed-answer-row") : $(view + "-feedback");
    return { text: text, el: el };
  }

  // One short utterance per part, so the voice pauses between them and the
  // part being read can be marked on screen.
  function speechSegments(view, ctx, resultOnly) {
    if (resultOnly) return [resultSegment(view, ctx)];
    var q = ctx.q;
    var segments = [{ text: q.question, el: $(view + "-question") }];
    if (q.illustration && (q.illustration.alt || q.illustration.description)) {
      segments.push({ text: "Illustration: " + (q.illustration.alt || q.illustration.description), el: $(view + "-illustration") });
    }
    var statementEls = $(view + "-statements").querySelectorAll("li");
    ((q.statements || []).filter(function (s) { return s && s.text; })).forEach(function (statement, i) {
      segments.push({ text: "Statement " + (i + 1) + ". " + statement.text, el: statementEls[i] });
    });
    var choiceEls = $(view + "-choices").querySelectorAll(".choice");
    choiceEntries(q).forEach(function (choice, i) {
      if (choice.text) segments.push({ text: choice.id + ". " + choice.text, el: choiceEls[i] });
    });
    if (ctx.revealed) segments.push(resultSegment(view, ctx));
    return segments.filter(function (segment) { return segment.text; });
  }

  function markSpeaking(el) {
    if (speech.marked) speech.marked.classList.remove("is-speaking");
    speech.marked = el && el.isConnected ? el : null;
    if (speech.marked) speech.marked.classList.add("is-speaking");
  }

  function setSpeaking(on) {
    speech.speaking = on;
    if (!on) markSpeaking(null);
    document.querySelectorAll(".speak-btn").forEach(function (btn) {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      var label = btn.querySelector(".speak-btn-label");
      if (label) label.textContent = on ? "Stop reading" : "Read aloud";
    });
  }

  function stopSpeaking() {
    if (!speechSupported) return;
    speech.run++;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  function speakView(view, resultOnly) {
    if (!speechSupported) return;
    var ctx = speechContext(view);
    if (!ctx) return;
    stopSpeaking();
    var segments = speechSegments(view, ctx, resultOnly);
    if (!segments.length) return;
    var run = speech.run;
    setSpeaking(true);
    segments.forEach(function (segment, i) {
      var utterance = new SpeechSynthesisUtterance(segment.text);
      var voice = currentVoice();
      if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
      else utterance.lang = "en-US";
      utterance.rate = speech.rate;
      utterance.onstart = function () { if (run === speech.run) markSpeaking(segment.el); };
      var finish = function () { if (run === speech.run) setSpeaking(false); };
      if (i === segments.length - 1) utterance.onend = finish;
      utterance.onerror = finish;
      window.speechSynthesis.speak(utterance);
    });
  }

  function toggleSpeaking(view) {
    if (speech.speaking) stopSpeaking();
    else speakView(view, false);
  }

  // Called after a question screen renders. A new question or a newly shown
  // answer stops whatever was being read; with Auto-read on it reads the new part.
  function speechOnRender(view) {
    if (!speechSupported) return;
    var ctx = speechContext(view);
    var questionKey = ctx ? ctx.q.id : "";
    var key = questionKey + "|" + (ctx && ctx.revealed ? "shown" : "");
    var previous = speech.lastKey[view];
    if (previous === key) return;
    speech.lastKey[view] = key;
    stopSpeaking();
    if (!speech.auto || !ctx) return;
    var resultOnly = view !== "missed" && previous === questionKey + "|" && ctx.revealed;
    setTimeout(function () {
      var active = document.querySelector(".view.active");
      if (!active || SPEECH_VIEWS[active.id] !== view || speech.lastKey[view] !== key) return;
      speakView(view, resultOnly);
    }, 0);
  }

  function initSpeech() {
    document.querySelectorAll(".speak-row").forEach(function (row) {
      if (!speechSupported) { row.hidden = true; return; }
      var view = row.getAttribute("data-speak");
      row.querySelector(".speak-btn").addEventListener("click", function () { toggleSpeaking(view); });
      var auto = row.querySelector(".speak-auto-input");
      auto.checked = speech.auto;
      auto.addEventListener("change", function () {
        speech.auto = auto.checked;
        try { localStorage.setItem(SPEECH_KEY, speech.auto ? "auto" : "off"); } catch (e) {}
        document.querySelectorAll(".speak-auto-input").forEach(function (other) { other.checked = speech.auto; });
        if (speech.auto) speakView(view, false);
        else stopSpeaking();
      });
    });
    if (!speechSupported) return;
    window.addEventListener("pagehide", stopSpeaking);
    loadVoices();
    if (window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener("voiceschanged", loadVoices);

    // Changing the voice or speed restarts the reading, or plays a short sample.
    function applySetting(select) {
      select.blur();
      var view = select.closest(".speak-row").getAttribute("data-speak");
      if (speech.speaking) { speakView(view, false); return; }
      stopSpeaking();
      var sample = new SpeechSynthesisUtterance("This is how the questions will sound.");
      var voice = currentVoice();
      if (voice) { sample.voice = voice; sample.lang = voice.lang; }
      sample.rate = speech.rate;
      window.speechSynthesis.speak(sample);
    }
    document.querySelectorAll(".speak-voice").forEach(function (select) {
      select.addEventListener("change", function () {
        speech.voiceName = select.value;
        try { localStorage.setItem(SPEECH_VOICE_KEY, speech.voiceName); } catch (e) {}
        document.querySelectorAll(".speak-voice").forEach(function (other) { other.value = speech.voiceName; });
        applySetting(select);
      });
    });
    document.querySelectorAll(".speak-rate").forEach(function (select) {
      select.value = String(speech.rate);
      if (select.value !== String(speech.rate)) select.value = "1";
      select.addEventListener("change", function () {
        speech.rate = parseFloat(select.value) || 1;
        try { localStorage.setItem(SPEECH_RATE_KEY, String(speech.rate)); } catch (e) {}
        document.querySelectorAll(".speak-rate").forEach(function (other) { other.value = select.value; });
        applySetting(select);
      });
    });
  }

  /* ─── 10. MODAL SYSTEM ──────────────────────────── */

  function showModal(message, buttons) {
    $("modal-message").textContent = message;
    var actionsEl = $("modal-actions");
    actionsEl.innerHTML = "";
    buttons.forEach(function (b) {
      var btn = document.createElement("button");
      btn.className = "btn " + b.cls;
      btn.textContent = b.label;
      btn.addEventListener("click", b.action);
      actionsEl.appendChild(btn);
    });
    $("modal-overlay").classList.remove("hidden");
  }

  function hideModal() {
    $("modal-overlay").classList.add("hidden");
  }

  // Close modal on overlay click
  $("modal-overlay").addEventListener("click", function (e) {
    if (e.target === $("modal-overlay")) hideModal();
  });

  /* ─── 10b. UPDATES / WHAT'S NEW ─────────────────── */

  var SEEN_VERSION_KEY = "hazmat-study-seen-version";
  var changelog = (typeof HazmatChangelog !== "undefined") ? HazmatChangelog : null;

  function formatReleaseDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return iso || "";
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return months[parseInt(m[2], 10) - 1] + " " + parseInt(m[3], 10) + ", " + m[1];
  }

  function releaseHtml(release, opts) {
    var heading = opts && opts.headingTag ? opts.headingTag : "h3";
    var html = "<article class=\"release\">";
    html += "<div class=\"release-head\">";
    html += "<span class=\"version-badge\">v" + escapeHtml(release.version) + "</span>";
    html += "<span class=\"release-date\">" + escapeHtml(formatReleaseDate(release.date)) + "</span>";
    html += "</div>";
    html += "<" + heading + " class=\"release-title\">" + escapeHtml(release.title) + "</" + heading + ">";
    html += "<ul class=\"release-items\">" + (release.items || []).map(function (item) {
      return "<li>" + escapeHtml(item) + "</li>";
    }).join("") + "</ul>";
    html += "</article>";
    return html;
  }

  function renderUpdates() {
    if (!changelog || !changelog.versions.length) {
      $("updates").hidden = true;
      return;
    }
    var latest = changelog.latest;
    var earlier = changelog.versions.slice(1);
    $("footer-version").textContent = latest.version;
    $("updates-latest").innerHTML = releaseHtml(latest);
    if (earlier.length) {
      $("updates-earlier").hidden = false;
      $("updates-earlier-list").innerHTML = earlier.map(function (release) {
        return releaseHtml(release);
      }).join("");
    } else {
      $("updates-earlier").hidden = true;
    }
  }

  function seenVersion() {
    try { return localStorage.getItem(SEEN_VERSION_KEY); } catch (e) { return null; }
  }

  function markVersionSeen() {
    if (!changelog) return;
    try { localStorage.setItem(SEEN_VERSION_KEY, changelog.current); } catch (e) {}
  }

  function showWhatsNew() {
    if (!changelog) return;
    var latest = changelog.latest;
    $("whats-new-title").textContent = latest.title;
    $("whats-new-meta").textContent = "Version " + latest.version + " · " + formatReleaseDate(latest.date);
    $("whats-new-list").innerHTML = (latest.items || []).map(function (item) {
      return "<li>" + escapeHtml(item) + "</li>";
    }).join("");
    $("whats-new-overlay").classList.remove("hidden");
    $("whats-new-dismiss").focus();
  }

  function hideWhatsNew() {
    $("whats-new-overlay").classList.add("hidden");
    markVersionSeen();
  }

  function maybeShowWhatsNew() {
    if (!changelog) return;
    if (seenVersion() === changelog.current) return;
    showWhatsNew();
  }

  $("whats-new-dismiss").addEventListener("click", hideWhatsNew);
  $("whats-new-all").addEventListener("click", function () {
    hideWhatsNew();
    $("updates").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("whats-new-overlay").addEventListener("click", function (e) {
    if (e.target === $("whats-new-overlay")) hideWhatsNew();
  });

  /* ─── HELPER: escape HTML ───────────────────────── */
  function escapeHtml(str) {
    var div = document.createElement("div");
    div.appendChild(document.createTextNode(str == null ? "" : String(str)));
    return div.innerHTML;
  }

  /* ─── HELPER: render level tag ──────────────────── */
  function renderLevelTag(el, level) {
    el.textContent = level || "";
    el.className = "question-level-tag";
    if (!level) return;
    var lev = level.toLowerCase();
    if (lev.indexOf("operations") !== -1 && lev.indexOf("awareness") !== -1) {
      // Both — use operations style as it's the higher level
      el.classList.add("question-level-tag--operations");
    } else if (lev.indexOf("operations") !== -1) {
      el.classList.add("question-level-tag--operations");
    } else if (lev.indexOf("awareness") !== -1) {
      el.classList.add("question-level-tag--awareness");
    }
  }

  /* ─── NAV HELPERS ───────────────────────────────── */

  function studyPrev() {
    if (state.studyIndex > 0) {
      state.studyIndex--;
      renderStudyQuestion();
      saveState();
    }
  }

  function studyNext() {
    if (state.studyIndex < state.studyFiltered.length - 1) {
      state.studyIndex++;
      renderStudyQuestion();
      saveState();
    }
  }

  function examPrev() {
    if (state.examIndex > 0) {
      blurExamChoices();
      state.examIndex--;
      renderExamQuestion();
      renderExamNavigator();
      saveState();
    }
  }

  function examNext() {
    if (state.examIndex < state.examQuestions.length - 1) {
      blurExamChoices();
      state.examIndex++;
      renderExamQuestion();
      renderExamNavigator();
      saveState();
    }
  }

  function missedPrev() {
    if (state.missedIndex > 0) {
      state.missedIndex--;
      renderMissedQuestion();
    }
  }

  function missedNext() {
    if (state.missedIndex < state.missedQuestions.length - 1) {
      state.missedIndex++;
      renderMissedQuestion();
    }
  }

  /* ─── 11. INITIALIZATION ────────────────────────── */

  var SOURCE_TABS = [
    { id: "handouts", tab: "tab-handouts", panel: "panel-handouts" },
    { id: "exam-prep", tab: "tab-exam-prep", panel: "panel-exam-prep" },
    { id: "tests", tab: "tab-tests", panel: "panel-tests" }
  ];

  function selectTab(id) {
    state.activeTab = id;
  }

  function configureSources() {
    var unavailable = [];
    HazmatCatalog.sources.forEach(function (source) {
      var count = TestEngine.eligibleQuestions(source.questions).length;
      var input = document.querySelector('input[name="test-source"][value="' + source.id + '"]');
      if (!input) return;
      input.disabled = count === 0;
      if (count === 0) {
        input.checked = false;
        unavailable.push(source.label + " has no questions that can be scored yet.");
      }
    });
    var both = document.querySelector('input[name="test-source"][value="both"]');
    var ready = HazmatCatalog.sources.filter(function (source) {
      return TestEngine.eligibleQuestions(source.questions).length > 0;
    });
    if (both) both.disabled = ready.length < 2;
    var note = $("source-unavailable");
    note.hidden = unavailable.length === 0;
    note.textContent = unavailable.join(" ");
    if (!document.querySelector('input[name="test-source"]:checked:not(:disabled)')) {
      var first = document.querySelector('input[name="test-source"]:not(:disabled)');
      if (first) first.checked = true;
    }
  }

  var HANDOUT_CARD_TEXT = {
    hazmat: "Academy quiz sheets, each tagged Awareness or Operations with its NFPA 472 objective.",
    "firefighter-1": "Handouts from the Hartford County Regional Fire School Fire Fighter I class. Answers are read from the graded copy."
  };

  // Fire Fighter I handouts are registered through the exam-prep files, so the
  // card lists their exams instead of QUESTION_BANK quizzes.
  function renderProgramHandouts(source) {
    var exams = HazmatCatalog.examsForSource(source.id);
    var total = TestEngine.uniqueQuestions(TestEngine.eligibleQuestions(source.questions)).length;
    var desc = $("source-handout-desc");
    if (desc) desc.textContent = total + " questions · " + exams.length + (exams.length === 1 ? " exam" : " exams");
    var list = $("handout-quizzes");
    if (!list) return;
    list.replaceChildren();
    list.classList.remove("is-collapsed");
    exams.forEach(function (exam) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn--secondary";
      var title = document.createElement("strong");
      title.textContent = exam.shortLabel || exam.label;
      var detail = document.createElement("span");
      detail.textContent = (exam.meta && exam.meta.subtitle) || exam.label;
      button.appendChild(title);
      button.appendChild(detail);
      button.addEventListener("click", function () { enterExamPrepStudy(exam.id, source.id); });
      list.appendChild(button);
    });
  }

  function studyHandouts() {
    var source = HazmatCatalog.handoutSourceForProgram(activeProgramId());
    if (source) enterExamPrepStudy("all", source.id);
    else enterStudy("all");
  }

  function renderHandoutQuizzes() {
    var cardDesc = $("source-handout-text");
    if (cardDesc) cardDesc.textContent = HANDOUT_CARD_TEXT[activeProgramId()] || HANDOUT_CARD_TEXT.hazmat;
    var programHandouts = HazmatCatalog.handoutSourceForProgram(activeProgramId());
    if (programHandouts) {
      renderProgramHandouts(programHandouts);
      return;
    }
    var groups = [];
    var index = {};
    (QUESTION_BANK || []).forEach(function (question) {
      if (index[question.quiz] == null) {
        index[question.quiz] = groups.length;
        groups.push({ quiz: question.quiz, title: question.quizTitle, count: 0 });
      }
      groups[index[question.quiz]].count += 1;
    });

    var desc = $("source-handout-desc");
    if (desc) {
      desc.textContent = QUESTION_BANK.length + " questions · " + groups.length + " quizzes";
    }

    var list = $("handout-quizzes");
    if (list) {
      list.replaceChildren();
      list.classList.remove("is-collapsed");
      groups.forEach(function (group) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn--secondary";
        var title = document.createElement("strong");
        title.textContent = "Quiz #" + group.quiz;
        var detail = document.createElement("span");
        detail.textContent = group.title + " — " + group.count + " Questions";
        button.appendChild(title);
        button.appendChild(detail);
        button.addEventListener("click", function () { enterStudy(String(group.quiz)); });
        list.appendChild(button);
      });
      if (groups.length > 4) {
        list.classList.add("is-collapsed");
        var toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "btn btn--text btn--small card-list-toggle";
        toggle.textContent = "Show all " + groups.length + " quizzes";
        toggle.addEventListener("click", function () {
          var collapsed = list.classList.toggle("is-collapsed");
          toggle.textContent = collapsed ? "Show all " + groups.length + " quizzes" : "Show fewer";
        });
        list.appendChild(toggle);
      }
    }

    var select = $("filter-quiz");
    if (!select) return;
    var current = state.studyFilterQuiz || "all";
    select.replaceChildren();
    var all = document.createElement("option");
    all.value = "all";
    all.textContent = "Entire handout";
    select.appendChild(all);
    groups.forEach(function (group) {
      var option = document.createElement("option");
      option.value = String(group.quiz);
      option.textContent = "Quiz #" + group.quiz + " — " + group.title;
      select.appendChild(option);
    });
    select.value = current;
    if (select.value !== String(current)) {
      select.value = "all";
      state.studyFilterQuiz = "all";
    }
  }

  function renderBookFilters() {
    fillBookFilterChecks();
    setBookFilterValue(state.pickBookFilter);
    setLevelFilterValue(state.pickLevelFilter);

    var studySelect = $("filter-exam");
    fillBookFilterSelect(studySelect);
    if (studySelect) {
      studySelect.value = state.studyFilterExam || "all";
      if (studySelect.value !== (state.studyFilterExam || "all")) {
        studySelect.value = "all";
        state.studyFilterExam = "all";
      }
    }
  }

  function init() {
    loadState();
    renderHandoutQuizzes();
    renderUpdates();
    selectTab("handouts");

    $("btn-study").addEventListener("click", studyHandouts);
    $("btn-resume").addEventListener("click", resumeExam);
    $("btn-study-exam").addEventListener("click", function () { enterExamPrepStudy("all"); });
    $("btn-review-content").addEventListener("click", renderContentReview);
    $("btn-clear-progress").addEventListener("click", clearProgress);

    $("test-generate").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-count]");
      if (!btn) return;
      requestExam(parseInt(btn.getAttribute("data-count"), 10));
    });
    $("btn-generate-all").addEventListener("click", function () {
      var available = TestEngine.countEligible(currentPools());
      if (available > 0) requestExam(available);
    });
    $("test-source-options").addEventListener("change", function (e) {
      var input = e.target;
      if (!input || input.name !== "test-source") return;
      state.pickSource = input.value;
      refreshEligibility();
      saveState();
    });
    $("test-book-filter").addEventListener("change", onBookFilterChange);
    $("test-shuffle-questions").checked = state.pickShuffleQuestions;
    $("test-shuffle-questions").addEventListener("change", function () {
      state.pickShuffleQuestions = this.checked;
      saveState();
    });
    document.querySelectorAll('input[name="test-level"]').forEach(function (input) {
      input.addEventListener("change", function () {
        state.pickLevelFilter = HazmatCatalog.normalizeLevelFilter(this.value);
        refreshEligibility();
        saveState();
      });
    });

    // ── STUDY ──
    $("study-home").addEventListener("click", function () {
      selectTab(state.studyBank === "exam-prep" ? "exam-prep" : "handouts");
      showView("view-home");
    });
    $("study-prev").addEventListener("click", studyPrev);
    $("study-next").addEventListener("click", studyNext);
    $("study-next-unanswered").addEventListener("click", studyNextUnanswered);
    $("study-review-missed").addEventListener("click", function () { enterMissedReview("study"); });
    $("study-full-review").addEventListener("click", function () { enterReport("study"); });
    $("study-restart").addEventListener("click", restartStudy);

    initSpeech();

    $("study-choices").addEventListener("click", function (e) {
      var el = e.target.closest(".choice");
      if (el && el.dataset.letter) studySelectAnswer(el.dataset.letter);
    });

    // Filters
    $("filter-level").addEventListener("change", function () {
      state.studyFilterLevel = this.value;
      state.studyIndex = 0;
      rebuildStudyList();
      saveState();
    });

    $("filter-quiz").addEventListener("change", function () {
      state.studyFilterQuiz = this.value;
      state.studyIndex = 0;
      rebuildStudyList();
      saveState();
    });

    $("filter-exam").addEventListener("change", function () {
      state.studyFilterExam = this.value || "all";
      state.studyIndex = 0;
      rebuildStudyList();
      saveState();
    });

    $("filter-shuffle").addEventListener("change", function () {
      state.studyShuffled = this.checked;
      if (state.studyShuffled && !state.studySeed) {
        state.studySeed = Math.random();
      }
      if (!state.studyShuffled) {
        state.studySeed = null;
      }
      state.studyIndex = 0;
      rebuildStudyList();
      saveState();
    });

    // ── EXAM ──
    $("exam-home").addEventListener("click", function () {
      if (state.examInProgress) {
        showModal("Leave the test? Your answers are saved and you can resume later.", [
          { label: "Stay", cls: "btn--nav", action: hideModal },
          { label: "Leave test", cls: "btn--primary", action: function () {
            hideModal();
            selectTab("tests");
            showView("view-home");
          }}
        ]);
      } else {
        selectTab("tests");
        showView("view-home");
      }
    });
    $("exam-prev").addEventListener("click", examPrev);
    $("exam-next").addEventListener("click", examNext);
    $("exam-submit").addEventListener("click", submitExam);
    $("exam-restart").addEventListener("click", restartExam);
    $("exam-check").addEventListener("click", checkPracticeAnswer);
    $("exam-mark").addEventListener("change", function () {
      var q = state.examQuestions[state.examIndex];
      if (!q) return;
      if (this.checked) state.examMarked[q.id] = true;
      else delete state.examMarked[q.id];
      renderExamNavigator();
      saveState();
    });
    $("exam-guess").addEventListener("change", function () {
      var q = state.examQuestions[state.examIndex];
      if (!q) return;
      if (this.checked) state.examGuessed[q.id] = true;
      else delete state.examGuessed[q.id];
      renderExamNavigator();
      saveState();
    });

    $("exam-choices").addEventListener("pointerdown", function (e) {
      choicePointer.down = true;
      choicePointer.moved = false;
      choicePointer.x = e.clientX;
      choicePointer.y = e.clientY;
    });
    $("exam-choices").addEventListener("pointermove", function (e) {
      if (!choicePointer.down) return;
      var dx = e.clientX - choicePointer.x;
      var dy = e.clientY - choicePointer.y;
      if (dx * dx + dy * dy > 144) choicePointer.moved = true;
    });
    $("exam-choices").addEventListener("click", function (e) {
      if (!choicePointer.moved) return;
      e.preventDefault();
      e.stopPropagation();
      choicePointer.down = false;
      choicePointer.moved = false;
      syncExamRadios();
    });
    $("exam-choices").addEventListener("change", function (e) {
      var input = e.target;
      if (!input || input.type !== "radio") return;
      var q = state.examQuestions[state.examIndex];
      var sameQuestion = q && input.getAttribute("data-qid") === String(q.id);
      var fromPointer = choicePointer.down && !choicePointer.moved;
      var allowed = !renderingChoices && sameQuestion && (fromPointer || choiceFromKeyboard);
      choicePointer.down = false;
      choicePointer.moved = false;
      choiceFromKeyboard = false;
      if (!allowed) {
        syncExamRadios();
        return;
      }
      examSelectAnswer(input.value);
      if (fromPointer) blurExamChoices();
    });

    $("exam-navigator").addEventListener("click", function (e) {
      var dot = e.target.closest(".nav-dot");
      if (dot && dot.dataset.idx !== undefined) {
        blurExamChoices();
        state.examIndex = parseInt(dot.dataset.idx);
        renderExamQuestion();
        renderExamNavigator();
        saveState();
      }
    });

    $("results-full-review").addEventListener("click", function () { enterReport("practice"); });
    $("results-review-all").addEventListener("click", function () { enterMissedReview("practice"); });
    $("results-retry-missed").addEventListener("click", retryMissed);
    $("results-retake").addEventListener("click", retakeTest);
    $("results-another").addEventListener("click", generateAnother);
    $("results-home").addEventListener("click", function () {
      selectTab("tests");
      showView("view-home");
    });

    $("missed-back").addEventListener("click", function () {
      if (state.missedSource === "study") showView("view-study");
      else showView("view-results");
    });
    $("missed-prev").addEventListener("click", missedPrev);
    $("missed-next").addEventListener("click", missedNext);
    $("review-filters").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-filter]");
      if (!btn) return;
      state.reviewFilter = btn.getAttribute("data-filter");
      rebuildReviewList();
      state.missedIndex = 0;
      renderMissedQuestion();
    });
    $("review-home").addEventListener("click", function () {
      selectTab("exam-prep");
      showView("view-home");
    });

    $("report-back").addEventListener("click", function () { showView(state.reportReturnView); });
    $("report-print").addEventListener("click", function () { window.print(); });
    $("report-filters").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-filter]");
      if (!btn) return;
      state.reportFilter = btn.getAttribute("data-filter");
      renderReportList();
    });

    globalThis.HazmatStudy = {
      studiedCount: function (programId) {
        var program = programId || activeProgramId();
        return Object.keys(state.studyAnswers || {}).filter(function (id) {
          return questionProgram(id) === program;
        }).length;
      },
      totalQuestions: function (programId) {
        return programSources(programId).reduce(function (sum, source) {
          return sum + TestEngine.eligibleQuestions(source.questions).length;
        }, 0);
      },
      sourceSummary: function (programId) {
        return programSources(programId).map(function (source) {
          return TestEngine.eligibleQuestions(source.questions).length + " " +
            (source.kind === "handouts" ? "handout" : "book");
        }).join(" · ");
      },
      refreshProgram: refreshProgram,
      openBuilder: function () {
        refreshEligibility();
        updateResumeButton();
        showView("view-builder");
      }
    };

    refreshProgram();
    showView("view-home");
    maybeShowWhatsNew();
  }

  // Boot
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
