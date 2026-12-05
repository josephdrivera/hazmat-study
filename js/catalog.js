/**
 * catalog.js — Joins the instructor handout bank and the book exams into one
 * content catalog. UI code should read this instead of mixing question text
 * into the page.
 *
 * Book exams register themselves on EXAM_PREP_EXAMS / EXAM_PREP_META through
 * js/exam-prep-common.js; load each exam file before this one. Add an
 * instructor handout by extending QUESTION_BANK in js/questions.js.
 *
 * Every record gets a `canonicalKey` built from its normalized question,
 * statements, and choice texts. Records that share a key are exact duplicates
 * (the book repeats many items across exams). The test engine uses the key so
 * one canonical question never appears twice in a test and unique counts are
 * not inflated. Answer letters are never copied between duplicates; if two
 * eligible duplicates disagree on the answer, both are pulled from scored
 * tests and flagged for review.
 */
(function () {
  "use strict";

  var CHOICE_IDS = ["A", "B", "C", "D"];
  var BOOK_SOURCE_ID = "hazardous-materials-exam-prep";
  var BOOK_SOURCE_LABEL = "Hazardous Materials Exam Prep";
  var HANDOUT_SOURCE_ID = "instructor-handouts";
  var HANDOUT_PROGRAM_ID = "hazmat";

  function normalizeText(value) {
    return String(value == null ? "" : value)
      .toLowerCase()
      .replace(/[\u2018\u2019\u201c\u201d]/g, "")
      .replace(/[^a-z0-9%]+/g, " ")
      .trim();
  }

  function statementText(statement) {
    if (statement == null) return "";
    if (typeof statement === "string") return statement;
    return statement.text || "";
  }

  function canonicalKey(question) {
    var statements = (question.statements || []).map(function (statement) {
      return normalizeText(statementText(statement));
    });
    var choices = (question.choices || []).map(function (choice) {
      return normalizeText(choice && choice.text);
    });
    return [normalizeText(question.question)].concat(statements, ["#"], choices).join("|");
  }

  function handoutRecord(question) {
    var choices = CHOICE_IDS.map(function (id) {
      var text = question.choices && question.choices[id];
      return { id: id, text: typeof text === "string" ? text : "" };
    });
    var answer = question.correctAnswer;
    var complete = !!(question.question && String(question.question).trim())
      && choices.every(function (choice) { return choice.text.trim() !== ""; })
      && CHOICE_IDS.indexOf(answer) !== -1;

    return {
      id: "handout-" + question.id,
      sourceId: HANDOUT_SOURCE_ID,
      sourceLabel: "Instructor Handouts",
      programId: HANDOUT_PROGRAM_ID,
      examId: "handout-quiz-" + question.quiz,
      examLabel: "Quiz #" + question.quiz + " — " + question.quizTitle,
      originalNumber: question.originalNumber,
      question: question.question,
      statements: [],
      choices: choices,
      correctChoiceId: complete ? answer : null,
      sourceAnswerLetter: answer || null,
      illustration: null,
      references: question.objective
        ? [{ text: question.objective, incomplete: false }]
        : [],
      explanation: question.explanation || null,
      standard: "NFPA 472",
      standardSection: question.objective || "",
      topic: question.level || "",
      referenceId: null,
      reviewStatus: complete ? "source_imported" : "unresolved",
      reviewNotes: [
        "Imported from the instructor handout question bank already in this project. The handout answer key is the source for the letter and has not been re-verified here."
      ],
      issues: [],
      requiredCorrection: complete ? "" : "This handout item is missing question text, a choice, or a valid A–D answer.",
      originalSourceText: question.question || "",
      eligibleForScoredTest: complete,
      answerIndependentlyVerified: false,
      level: question.level,
      objective: question.objective,
      legacyId: question.id
    };
  }

  function groupExams(questions, metaById) {
    var exams = [];
    var index = {};
    questions.forEach(function (question) {
      var key = question.examId || "exam";
      if (index[key] == null) {
        index[key] = exams.length;
        var meta = metaById[key] || null;
        exams.push({
          id: key,
          label: question.examLabel || key,
          shortLabel: question.examShort || (meta && meta.shortLabel) || question.examLabel || key,
          level: question.examLevel || (meta && meta.level) || null,
          meta: meta,
          questions: []
        });
      }
      exams[index[key]].questions.push(question);
    });
    return exams;
  }

  /* ── Build the sources ─────────────────────────────────────────────
     One handout source (HazMat) plus one book source per exam-prep book.
     Books register through js/exam-prep-common.js; every record carries the
     sourceId and programId of its book, so the catalog never has to guess
     which program a question belongs to. sources[1] is always the HazMat
     book so older callers that assume two sources keep working. */

  var handoutQuestions = (globalThis.QUESTION_BANK || []).map(handoutRecord);

  var bookMeta = globalThis.EXAM_PREP_META || [];
  var bookMetaById = {};
  bookMeta.forEach(function (meta) { bookMetaById[meta.id] = meta; });

  var bookQuestions = [];
  (globalThis.EXAM_PREP_EXAMS || []).forEach(function (bank) {
    bookQuestions = bookQuestions.concat(bank || []);
  });

  var bookSources = [];
  var bookSourceIndex = {};
  function bookSourceFor(question) {
    var id = question.sourceId || BOOK_SOURCE_ID;
    if (bookSourceIndex[id] == null) {
      bookSourceIndex[id] = bookSources.length;
      bookSources.push({
        id: id,
        label: question.sourceLabel || id,
        kind: question.sourceKind || "book",
        programId: question.programId || "hazmat",
        standard: question.standard || null,
        exams: [],
        questions: []
      });
    }
    return bookSources[bookSourceIndex[id]];
  }
  // The HazMat book is created first even when its files are not loaded,
  // so its position in the source list is stable.
  bookSourceFor({ sourceId: BOOK_SOURCE_ID, sourceLabel: BOOK_SOURCE_LABEL, programId: "hazmat", standard: "NFPA 1072" });
  bookQuestions.forEach(function (question) {
    bookSourceFor(question).questions.push(question);
  });
  bookSources.forEach(function (source) {
    source.exams = groupExams(source.questions, bookMetaById);
  });

  var sources = [
    {
      id: HANDOUT_SOURCE_ID,
      label: "Instructor Handouts",
      kind: "handouts",
      programId: HANDOUT_PROGRAM_ID,
      standard: "NFPA 472",
      exams: groupExams(handoutQuestions, {}),
      questions: handoutQuestions
    }
  ].concat(bookSources);

  var allQuestions = handoutQuestions.concat(bookQuestions);

  var byId = {};
  allQuestions.forEach(function (question) {
    byId[question.id] = question;
  });

  /* ── Canonical keys and duplicate groups ───────────────────────────── */

  function baseEligible(question) {
    if (!question || question.eligibleForScoredTest !== true) return false;
    if (question.reviewStatus === "unresolved") return false;
    if (CHOICE_IDS.indexOf(question.correctChoiceId) === -1) return false;
    if (question.illustration && question.illustration.required && !question.illustration.asset) return false;
    return (question.choices || []).length === 4 && question.choices.every(function (choice) {
      return choice && typeof choice.text === "string" && choice.text.trim() !== "";
    });
  }

  var groupsByKey = {};
  allQuestions.forEach(function (question) {
    var key = canonicalKey(question);
    question.canonicalKey = key;
    if (!groupsByKey[key]) groupsByKey[key] = [];
    groupsByKey[key].push(question);
  });

  var duplicateGroups = [];
  Object.keys(groupsByKey).forEach(function (key) {
    var members = groupsByKey[key];
    if (members.length < 2) {
      members[0].duplicateGroupId = null;
      members[0].duplicateIds = [];
      members[0].duplicateConflict = false;
      return;
    }
    var groupId = "dup-" + (duplicateGroups.length + 1);
    var eligibleMembers = members.filter(baseEligible);
    var answers = {};
    eligibleMembers.forEach(function (member) { answers[member.correctChoiceId] = true; });
    var conflict = Object.keys(answers).length > 1;

    members.forEach(function (member) {
      member.duplicateGroupId = groupId;
      member.duplicateIds = members.filter(function (other) { return other !== member; })
        .map(function (other) { return other.id; });
      member.duplicateConflict = conflict;
      if (conflict && baseEligible(member)) {
        var others = eligibleMembers.filter(function (other) { return other !== member; }).map(function (other) {
          return other.id + " (answer " + other.correctChoiceId + ")";
        });
        member.eligibleForScoredTest = false;
        member.reviewStatus = "unresolved";
        member.issues = (member.issues || []).concat([{
          summary: "An identical question elsewhere in the catalog is keyed to a different answer letter.",
          excerpt: "This record: answer " + member.correctChoiceId + ". Duplicate(s): " + others.join("; ") + ".",
          correction: "Confirm the correct letter against the printed sources; until then neither copy is scored."
        }]);
        member.requiredCorrection = ((member.requiredCorrection || "") + " Resolve the conflicting duplicate answer.").trim();
      }
    });

    duplicateGroups.push({
      id: groupId,
      key: key,
      ids: members.map(function (member) { return member.id; }),
      sourceIds: unique(members.map(function (member) { return member.sourceId; })),
      examIds: unique(members.map(function (member) { return member.examId; })),
      answers: Object.keys(answers).sort(),
      conflict: conflict,
      question: members[0].question
    });
  });

  function unique(list) {
    var seen = {};
    return list.filter(function (item) {
      if (seen[item]) return false;
      seen[item] = true;
      return true;
    });
  }

  /* ── Book exam filters ─────────────────────────────────────────────
     Every book source has its own filter: "all", a level group when the
     book's exams carry levels (HazMat: awareness / operations), one exam id,
     or a list of exam ids in book order. The sourceId argument defaults to
     the HazMat book so the original call sites keep working. */

  var bookSource = sources[1];
  var bookExams = bookSource.exams;

  function bookSourceById(sourceId) {
    var id = sourceId || BOOK_SOURCE_ID;
    for (var i = 0; i < bookSources.length; i++) {
      if (bookSources[i].id === id) return bookSources[i];
    }
    return null;
  }

  function examsForSource(sourceId) {
    var source = bookSourceById(sourceId);
    return source ? source.exams : [];
  }

  function levelGroupsFor(sourceId) {
    var exams = examsForSource(sourceId);
    var levels = unique(exams.map(function (exam) { return exam.level; }).filter(Boolean));
    if (levels.length < 2) return [];
    return levels.map(function (level) {
      var names = exams.filter(function (exam) { return exam.level === level; }).map(function (exam) {
        return String(exam.shortLabel || exam.id).replace(/^Examination\s+/, "");
      });
      var title = level.charAt(0).toUpperCase() + level.slice(1);
      return { value: level, label: title + " only (" + names.join(", ") + ")", kind: "group", level: level };
    });
  }

  function bookFilterOptions(sourceId) {
    var exams = examsForSource(sourceId);
    var source = bookSourceById(sourceId);
    var allLabel = source && source.kind === "handouts" ? "Entire handout" : "All book exams";
    var options = [{ value: "all", label: allLabel, kind: "group" }].concat(levelGroupsFor(sourceId));
    exams.forEach(function (exam) {
      options.push({ value: exam.id, label: exam.shortLabel, kind: "exam", level: exam.level });
    });
    return options;
  }

  function examIdsForBookFilter(filter, sourceId) {
    var exams = examsForSource(sourceId);
    if (Array.isArray(filter)) {
      var wanted = {};
      filter.forEach(function (value) {
        examIdsForBookFilter(value, sourceId).forEach(function (id) { wanted[id] = true; });
      });
      return exams.filter(function (exam) { return wanted[exam.id]; })
        .map(function (exam) { return exam.id; });
    }
    var value = filter || "all";
    if (value === "all") return exams.map(function (exam) { return exam.id; });
    var isLevel = levelGroupsFor(sourceId).some(function (group) { return group.value === value; });
    if (isLevel) {
      return exams.filter(function (exam) { return exam.level === value; })
        .map(function (exam) { return exam.id; });
    }
    return exams.filter(function (exam) { return exam.id === value; })
      .map(function (exam) { return exam.id; });
  }

  function sameExamIds(left, right) {
    if (left.length !== right.length) return false;
    for (var i = 0; i < left.length; i++) {
      if (left[i] !== right[i]) return false;
    }
    return true;
  }

  /* Collapse a selection to the shortest saved form: "all", a level group,
     one exam id, or a list of exam ids in book order. */
  function normalizeBookFilter(filter, sourceId) {
    var ids = examIdsForBookFilter(filter, sourceId);
    if (!ids.length) return [];
    if (sameExamIds(ids, examIdsForBookFilter("all", sourceId))) return "all";
    var groups = levelGroupsFor(sourceId);
    for (var i = 0; i < groups.length; i++) {
      if (sameExamIds(ids, examIdsForBookFilter(groups[i].value, sourceId))) return groups[i].value;
    }
    if (ids.length === 1) return ids[0];
    return ids;
  }

  function bookQuestionsForFilter(filter, sourceId) {
    var source = bookSourceById(sourceId);
    if (!source) return [];
    var wanted = {};
    examIdsForBookFilter(filter, sourceId).forEach(function (id) { wanted[id] = true; });
    return source.questions.filter(function (question) { return wanted[question.examId]; });
  }

  function bookFilterLabel(filter, sourceId) {
    if (Array.isArray(filter)) {
      var normalized = normalizeBookFilter(filter, sourceId);
      if (!Array.isArray(normalized)) return bookFilterLabel(normalized, sourceId);
      if (!normalized.length) return "No book exams";
      var names = normalized.map(function (id) {
        var exam = bookExamById(id);
        var name = exam ? (exam.shortLabel || exam.label || id) : id;
        return String(name).replace(/^Examination\s+/, "");
      });
      return "Examinations " + names.join(", ");
    }
    var options = bookFilterOptions(sourceId);
    for (var i = 0; i < options.length; i++) {
      if (options[i].value === (filter || "all")) return options[i].label;
    }
    return "All book exams";
  }

  /* ── Programs ──────────────────────────────────────────────────────── */

  // Handouts first, then books, matching the order of the home cards.
  function sourcesForProgram(programId) {
    var mine = sources.filter(function (source) { return source.programId === programId; });
    return mine.filter(function (source) { return source.kind === "handouts"; })
      .concat(mine.filter(function (source) { return source.kind !== "handouts"; }));
  }

  // The class-handout source registered through the exam-prep files for a
  // program (Fire Fighter I). HazMat's handouts come from js/questions.js.
  function handoutSourceForProgram(programId) {
    for (var i = 0; i < bookSources.length; i++) {
      if (bookSources[i].programId === programId && bookSources[i].kind === "handouts") return bookSources[i];
    }
    return null;
  }

  function bookSourceForProgram(programId) {
    for (var i = 0; i < bookSources.length; i++) {
      if (bookSources[i].programId === programId && bookSources[i].kind === "book") return bookSources[i];
    }
    return null;
  }

  function programForSource(sourceId) {
    var source = sourceById(sourceId);
    return source ? source.programId : null;
  }

  function programHasLevels(programId) {
    return sourcesForProgram(programId).some(function (source) {
      if (source.kind === "book") return levelGroupsFor(source.id).length > 0;
      return source.questions.some(function (question) { return !!question.level; });
    });
  }

  /* ── Level filter (applies to every source) ─────────────────────────
     Handout items carry a free-text `level` ("Awareness", "Operations",
     "Awareness, Operations", occasionally "Technician" etc.). Book items
     carry `examLevel` ("awareness" | "operations"). A question matches a
     level when that word appears in whichever field it has; "both" means
     no filtering at all, so Technician-only handout items stay in. */

  var LEVEL_FILTERS = [
    { value: "both", label: "Awareness and Operations" },
    { value: "awareness", label: "Awareness only" },
    { value: "operations", label: "Operations only" }
  ];

  function normalizeLevelFilter(value) {
    return value === "awareness" || value === "operations" ? value : "both";
  }

  function questionLevelText(question) {
    if (!question) return "";
    if (question.level) return String(question.level);
    if (question.examLevel) return String(question.examLevel);
    return "";
  }

  function matchesLevel(question, levelFilter) {
    var level = normalizeLevelFilter(levelFilter);
    if (level === "both") return true;
    return questionLevelText(question).toLowerCase().indexOf(level) !== -1;
  }

  function filterByLevel(questions, levelFilter) {
    var level = normalizeLevelFilter(levelFilter);
    if (level === "both") return questions;
    return questions.filter(function (question) { return matchesLevel(question, level); });
  }

  function levelFilterLabel(value) {
    var level = normalizeLevelFilter(value);
    for (var i = 0; i < LEVEL_FILTERS.length; i++) {
      if (LEVEL_FILTERS[i].value === level) return LEVEL_FILTERS[i].label;
    }
    return LEVEL_FILTERS[0].label;
  }

  function sourceQuestions(source, options) {
    var bookFilter = options && options.bookFilter;
    var levelFilter = options && options.levelFilter;
    var base = source.kind === "book" ? bookQuestionsForFilter(bookFilter, source.id) : source.questions;
    return filterByLevel(base, levelFilter);
  }

  function questionsForSources(sourceIds, options) {
    var wanted = {};
    (sourceIds || []).forEach(function (id) { wanted[id] = true; });
    var questions = [];
    sources.forEach(function (source) {
      if (!wanted[source.id]) return;
      questions = questions.concat(sourceQuestions(source, options));
    });
    return questions;
  }

  function poolsForSources(sourceIds, options) {
    var wanted = {};
    (sourceIds || []).forEach(function (id) { wanted[id] = true; });
    var filter = options && options.bookFilter;
    var levelFilter = normalizeLevelFilter(options && options.levelFilter);
    return sources.filter(function (source) {
      return wanted[source.id];
    }).map(function (source) {
      var isBook = source.kind === "book";
      return {
        sourceId: source.id,
        label: source.label,
        programId: source.programId,
        bookFilter: isBook ? (filter || "all") : null,
        levelFilter: levelFilter,
        questions: sourceQuestions(source, options)
      };
    });
  }

  function sourceById(id) {
    for (var i = 0; i < sources.length; i++) {
      if (sources[i].id === id) return sources[i];
    }
    return null;
  }

  function bookExamById(id) {
    for (var s = 0; s < bookSources.length; s++) {
      var exams = bookSources[s].exams;
      for (var i = 0; i < exams.length; i++) {
        if (exams[i].id === id) return exams[i];
      }
    }
    return null;
  }

  /* ── Per-exam import reports ───────────────────────────────────────── */

  function examReport(exam) {
    var questions = exam.questions;
    var eligible = questions.filter(baseEligible);
    var keysMatched = questions.filter(function (q) {
      return q.answerKeyNumber === q.originalNumber && q.keyHeader;
    }).length;
    var withAnswer = questions.filter(function (q) {
      return CHOICE_IDS.indexOf(q.sourceAnswerLetter) !== -1;
    }).length;
    var seenKeys = {};
    var distinct = 0;
    eligible.forEach(function (q) {
      if (seenKeys[q.canonicalKey]) return;
      seenKeys[q.canonicalKey] = true;
      distinct += 1;
    });
    return {
      examId: exam.id,
      label: exam.label,
      shortLabel: exam.shortLabel,
      level: exam.level,
      expected: exam.meta && exam.meta.itemCount != null ? exam.meta.itemCount : null,
      imported: questions.length,
      keysMatched: keysMatched,
      keyAnswersReadable: withAnswer,
      eligible: eligible.length,
      distinctEligible: distinct,
      held: questions.filter(function (q) { return q.reviewStatus === "unresolved"; }).length,
      needsReview: questions.filter(function (q) { return q.reviewStatus === "needs_review"; }).length,
      missingIllustrations: questions.filter(function (q) {
        return q.illustration && q.illustration.required && !q.illustration.asset;
      }).length,
      citationIssues: questions.filter(function (q) {
        return (q.references || []).some(function (ref) { return ref && ref.incomplete; });
      }).length,
      duplicateGroups: duplicateGroups.filter(function (group) {
        return group.examIds.indexOf(exam.id) !== -1;
      }).length,
      duplicateConflicts: questions.filter(function (q) { return q.duplicateConflict; }).length
    };
  }

  function bookReport(sourceId) {
    var source = bookSourceById(sourceId) || bookSource;
    var exams = source.exams.map(examReport);
    var sourceQuestionsList = source.questions;
    var eligible = sourceQuestionsList.filter(baseEligible);
    var seen = {};
    var distinct = 0;
    eligible.forEach(function (q) {
      if (seen[q.canonicalKey]) return;
      seen[q.canonicalKey] = true;
      distinct += 1;
    });
    return {
      sourceId: source.id,
      label: source.label,
      exams: exams,
      imported: sourceQuestionsList.length,
      eligible: eligible.length,
      distinctEligible: distinct,
      held: sourceQuestionsList.filter(function (q) { return q.reviewStatus === "unresolved"; }).length,
      needsReview: sourceQuestionsList.filter(function (q) { return q.reviewStatus === "needs_review"; }).length,
      duplicateGroups: duplicateGroups.filter(function (group) {
        return group.sourceIds.indexOf(source.id) !== -1;
      }).length
    };
  }

  globalThis.CONTENT_CATALOG = { sources: sources };
  globalThis.StudyCatalog = globalThis.HazmatCatalog = {
    sources: sources,
    byId: byId,
    sourceById: sourceById,
    bookSourceId: BOOK_SOURCE_ID,
    handoutSourceId: HANDOUT_SOURCE_ID,
    bookExams: bookExams,
    bookSources: bookSources,
    bookSourceById: bookSourceById,
    examsForSource: examsForSource,
    sourcesForProgram: sourcesForProgram,
    bookSourceForProgram: bookSourceForProgram,
    handoutSourceForProgram: handoutSourceForProgram,
    programForSource: programForSource,
    programHasLevels: programHasLevels,
    bookExamById: bookExamById,
    bookFilterOptions: bookFilterOptions,
    bookFilterLabel: bookFilterLabel,
    normalizeBookFilter: normalizeBookFilter,
    examIdsForBookFilter: examIdsForBookFilter,
    bookQuestionsForFilter: bookQuestionsForFilter,
    questionsForSources: questionsForSources,
    poolsForSources: poolsForSources,
    levelFilters: LEVEL_FILTERS,
    normalizeLevelFilter: normalizeLevelFilter,
    matchesLevel: matchesLevel,
    filterByLevel: filterByLevel,
    levelFilterLabel: levelFilterLabel,
    duplicateGroups: duplicateGroups,
    canonicalKey: canonicalKey,
    normalizeText: normalizeText,
    examReport: examReport,
    bookReport: bookReport,
    handoutRecord: handoutRecord
  };
})();
