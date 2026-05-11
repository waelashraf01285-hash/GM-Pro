/* GM Pro - Gym Engine v1
 * Structured workout planner, session logging, analytics and heatmap helpers.
 */
(function () {
  const WORKOUT_SCHEMA_VERSION = 3;
  const MUSCLE_LABELS = {
    chest: "صدر",
    back: "ظهر",
    biceps: "بايسبس",
    triceps: "ترايسبس",
    forearms: "سواعد",
    legs: "رجل",
    abs: "بطن",
    shoulders: "أكتاف",
  };
  const MUSCLE_ORDER = ["chest", "back", "biceps", "triceps", "forearms", "legs", "abs", "shoulders"];
  const LEVEL_MUSCLE_COUNTS = {
    beginner: { chest: 4, back: 4, biceps: 2, triceps: 2, forearms: 2, legs: 5, abs: 3, shoulders: 3 },
    intermediate: { chest: 5, back: 5, biceps: 3, triceps: 3, forearms: 3, legs: 6, abs: 4, shoulders: 4 },
    advanced: { chest: 6, back: 6, biceps: 4, triceps: 4, forearms: 3, legs: 7, abs: 5, shoulders: 5 },
  };

  function normalizePrimaryMuscle(raw) {
    const m = String(raw || "").toLowerCase();
    if (["quads", "hamstrings", "glutes", "calves", "legs"].includes(m)) return "legs";
    if (["core", "lower_back"].includes(m)) return "abs";
    if (["traps"].includes(m)) return "shoulders";
    if (MUSCLE_ORDER.includes(m)) return m;
    return "abs";
  }

  function ensureWorkoutSchema(state) {
    state.workouts = state.workouts || {};
    const workouts = state.workouts;
    workouts.schemaVersion = workouts.schemaVersion || 0;
    workouts.heatmap = workouts.heatmap || {};
    workouts.myPlan = Array.isArray(workouts.myPlan) ? workouts.myPlan : [];
    workouts.history = workouts.history || {};
    workouts.sessions = Array.isArray(workouts.sessions) ? workouts.sessions : [];
    workouts.favorites = Array.isArray(workouts.favorites) ? workouts.favorites : [];
    workouts.activeSession = workouts.activeSession || null;

    if (workouts.schemaVersion < 1) {
      workouts.myPlan = workouts.myPlan.map((id) => ({ exerciseId: id, targetSets: 3, targetReps: "8-12" }));
      workouts.schemaVersion = 1;
    }
    if (workouts.schemaVersion < 2) {
      workouts.schemaVersion = 2;
    }
    if (workouts.schemaVersion < 3) {
      // Force empty plan after migration to simplified mode.
      workouts.myPlan = [];
      workouts.schemaVersion = 3;
    }
    return state;
  }

  function getExerciseLibrary() {
    const dbItems = [];
    if (typeof WORKOUT_DB === "object") {
      Object.values(WORKOUT_DB).forEach((cat) => {
        (cat.exercises || []).forEach((ex) => {
          dbItems.push({
            id: ex.id,
            name: ex.name,
            primaryMuscle: normalizePrimaryMuscle(ex.muscles?.[0] || "abs"),
            secondaryMuscles: (ex.muscles || []).slice(1),
            equipment: ex.equipment || "mixed",
            difficulty: "intermediate",
            cues: [ex.desc || "نفذ الحركة بتحكم كامل."],
            commonMistakes: ["استخدام وزن أعلى من قدرتك", "تسريع الحركة بدون تحكم"],
            animation: ex.video || "",
            video: ex.video || "",
            place: ex.equipment === "bodyweight" ? "home" : "gym",
            source: "core",
          });
        });
      });
    }
    const extended =
      (typeof WORKOUT_LIBRARY_500 !== "undefined" && Array.isArray(WORKOUT_LIBRARY_500))
        ? WORKOUT_LIBRARY_500
        : (Array.isArray(window.WORKOUT_LIBRARY_500) ? window.WORKOUT_LIBRARY_500 : []);
    const merged = [...dbItems, ...extended];
    const map = new Map();
    merged.forEach((e) => {
      if (!map.has(e.id)) map.set(e.id, e);
    });
    return Array.from(map.values());
  }

  function getExerciseById(id) {
    return getExerciseLibrary().find((e) => e.id === id) || null;
  }

  function getMuscleGuideLink(muscleKey) {
    const muscle = MUSCLE_LABELS[muscleKey] || muscleKey;
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(muscle + " anatomy workout form")}`;
  }

  function getMuscleSections(exercises) {
    const sections = {};
    (exercises || []).forEach((ex) => {
      const key = normalizePrimaryMuscle(ex.primaryMuscle || "abs");
      if (!sections[key]) {
        sections[key] = { key, label: MUSCLE_LABELS[key] || key, items: [] };
      }
      sections[key].items.push(ex);
    });
    return Object.values(sections).sort((a, b) => MUSCLE_ORDER.indexOf(a.key) - MUSCLE_ORDER.indexOf(b.key));
  }

  function filterExercises(exercises, filters) {
    const q = (filters?.query || "").trim().toLowerCase();
    return (exercises || []).filter((ex) => {
      if (filters?.muscle && filters.muscle !== "all" && ex.primaryMuscle !== filters.muscle) return false;
      if (filters?.equipment && filters.equipment !== "all" && ex.equipment !== filters.equipment) return false;
      if (filters?.place && filters.place !== "all" && ex.place !== filters.place) return false;
      if (filters?.difficulty && filters.difficulty !== "all" && ex.difficulty !== filters.difficulty) return false;
      if (q) {
        const bucket = `${ex.name} ${ex.primaryMuscle} ${(ex.secondaryMuscles || []).join(" ")}`.toLowerCase();
        if (!bucket.includes(q)) return false;
      }
      return true;
    });
  }

  function toggleFavorite(state, exerciseId) {
    const list = state.workouts.favorites || [];
    if (list.includes(exerciseId)) {
      state.workouts.favorites = list.filter((id) => id !== exerciseId);
      return false;
    }
    state.workouts.favorites = [...list, exerciseId];
    return true;
  }

  function addExerciseToPlan(state, exerciseId) {
    const exists = state.workouts.myPlan.some((p) => p.exerciseId === exerciseId);
    if (!exists) {
      state.workouts.myPlan.push({ exerciseId, targetSets: 3, targetReps: "8-12" });
    }
  }

  function buildSmartPlan(state, options) {
    const muscle = options?.muscle || "chest";
    const place = options?.place || "all";
    const level = options?.difficulty || "all";
    const source = getExerciseLibrary().filter((ex) => {
      if (ex.primaryMuscle !== muscle) return false;
      if (place !== "all" && ex.place !== place) return false;
      if (level !== "all" && ex.difficulty !== level) return false;
      return true;
    });
    const picked = source.slice(0, 12);
    state.workouts.myPlan = (state.workouts.myPlan || []).filter((p) => {
      const ex = getExerciseById(p.exerciseId);
      return ex && ex.primaryMuscle !== muscle;
    });
    picked.forEach((ex, idx) => {
      state.workouts.myPlan.push({
        exerciseId: ex.id,
        targetSets: idx < 4 ? 4 : 3,
        targetReps: idx < 3 ? "6-10" : "10-15",
      });
    });
    return picked;
  }

  function buildLevelSuggestion(state, options) {
    const level = options?.level || "beginner";
    const muscle = options?.muscle || "chest";
    const place = options?.place || "all";
    const baseCount = LEVEL_MUSCLE_COUNTS[level]?.[muscle] || 3;
    const ctx = getAIWorkoutContext(state);
    let adaptiveCount = baseCount;
    let all = getExerciseLibrary().filter((ex) => {
      if (ex.primaryMuscle !== muscle) return false;
      if (place !== "all" && ex.place !== place) return false;
      return true;
    });
    
    // Try to filter by level
    const levelFiltered = all.filter(ex => level === "all" || ex.difficulty === level);
    if (levelFiltered.length >= adaptiveCount) {
        all = levelFiltered;
    }
    // Shuffle the array to provide different suggestions each time
    const shuffled = all.sort(() => 0.5 - Math.random());
    const picked = [];
    const usedBaseNames = new Set();
    const usedMechanics = new Set();
    
    // Pass 1: Try to get totally different exercises that hit different secondary muscles (e.g., upper vs lower chest)
    for (const ex of shuffled) {
      const baseName = ex.name.split(" - ")[0];
      const mechanic = ex.secondaryMuscles && ex.secondaryMuscles.length > 0 ? ex.secondaryMuscles[0] : "none";
      const isUniqueMechanic = mechanic === "none" || !usedMechanics.has(mechanic);
      
      if (!usedBaseNames.has(baseName) && isUniqueMechanic) {
        picked.push(ex);
        usedBaseNames.add(baseName);
        usedMechanics.add(mechanic);
      }
      if (picked.length >= adaptiveCount) break;
    }
    
    // Pass 2: If we need more, just ensure different base names (ignoring secondary muscle overlap)
    if (picked.length < adaptiveCount) {
      for (const ex of shuffled) {
        const baseName = ex.name.split(" - ")[0];
        if (!usedBaseNames.has(baseName)) {
           picked.push(ex);
           usedBaseNames.add(baseName);
        }
        if (picked.length >= adaptiveCount) break;
      }
    }
    
    // Pass 3: If still not enough, fill with whatever is left
    if (picked.length < adaptiveCount) {
      for (const ex of shuffled) {
        if (!picked.find(p => p.id === ex.id)) {
           picked.push(ex);
        }
        if (picked.length >= adaptiveCount) break;
      }
    }
    
    state.workouts.myPlan = (state.workouts.myPlan || []).filter((p) => {
      const ex = getExerciseById(p.exerciseId);
      return ex && ex.primaryMuscle !== muscle;
    });
    picked.forEach((ex, idx) => {
      state.workouts.myPlan.push({
        exerciseId: ex.id,
        targetSets: level === "advanced" ? (ctx.fatigueHigh ? 3 : 4) : 3,
        targetReps: idx < 2 ? "6-10" : "10-15",
      });
    });
    return { picked, count: adaptiveCount };
  }

  function startSession(state, sessionName) {
    state.workouts.activeSession = {
      id: "ws_" + Date.now(),
      name: sessionName || "جلسة اليوم",
      startedAt: Date.now(),
      exerciseLogs: [],
    };
  }

  function ensureExerciseLogInSession(session, exerciseId) {
    let exLog = session.exerciseLogs.find((l) => l.exerciseId === exerciseId);
    if (!exLog) {
      exLog = { exerciseId, sets: [] };
      session.exerciseLogs.push(exLog);
    }
    return exLog;
  }

  function saveSetInSession(state, exerciseId, setIndex, payload) {
    if (!state.workouts.activeSession) startSession(state, "جلسة سريعة");
    const session = state.workouts.activeSession;
    const exLog = ensureExerciseLogInSession(session, exerciseId);
    exLog.sets[setIndex] = {
      reps: Number(payload.reps) || 0,
      weight: Number(payload.weight) || 0,
      rpe: Number(payload.rpe) || 0,
      restSec: Number(payload.restSec) || 90,
    };

    const hist = state.workouts.history[exerciseId] || [];
    hist.push({
      date: new Date().toLocaleDateString(),
      reps: Number(payload.reps) || 0,
      weight: Number(payload.weight) || 0,
      rpe: Number(payload.rpe) || 0,
    });
    state.workouts.history[exerciseId] = hist.slice(-120);
  }

  function finishSession(state) {
    const session = state.workouts.activeSession;
    if (!session) return null;
    const finishedAt = Date.now();
    const durationMin = Math.max(1, Math.round((finishedAt - session.startedAt) / 60000));
    const tonnage = (session.exerciseLogs || []).reduce((sum, ex) => {
      return sum + (ex.sets || []).reduce((s, st) => s + (Number(st?.weight) || 0) * (Number(st?.reps) || 0), 0);
    }, 0);
    const finalized = { ...session, finishedAt, durationMin, tonnage };
    state.workouts.sessions.unshift(finalized);
    state.workouts.sessions = state.workouts.sessions.slice(0, 100);
    state.workouts.activeSession = null;
    updateHeatmapFromSession(state, finalized);
    return finalized;
  }

  function updateHeatmapFromSession(state, session) {
    (session.exerciseLogs || []).forEach((l) => {
      const ex = getExerciseById(l.exerciseId);
      if (!ex) return;
      const load = (l.sets || []).reduce((sum, st) => sum + ((Number(st.weight) || 0) * (Number(st.reps) || 0)), 0);
      const bump = Math.min(12, Math.max(2, load / 200));
      const primary = MUSCLE_LABELS[ex.primaryMuscle] || ex.primaryMuscle;
      state.workouts.heatmap[primary] = Math.min(100, (state.workouts.heatmap[primary] || 0) + bump);
      (ex.secondaryMuscles || []).slice(0, 2).forEach((m) => {
        const sec = MUSCLE_LABELS[m] || m;
        state.workouts.heatmap[sec] = Math.min(100, (state.workouts.heatmap[sec] || 0) + bump * 0.55);
      });
    });
  }

  function getDashboardAnalytics(state) {
    const sessions = state.workouts.sessions || [];
    const weekly = sessions.filter((s) => Date.now() - (s.finishedAt || 0) <= 7 * 24 * 3600000);
    const monthly = sessions.filter((s) => Date.now() - (s.finishedAt || 0) <= 30 * 24 * 3600000);
    const weeklyVolume = Math.round(weekly.reduce((s, e) => s + (e.tonnage || 0), 0));
    const avgDuration = monthly.length ? Math.round(monthly.reduce((s, e) => s + (e.durationMin || 0), 0) / monthly.length) : 0;
    const adherence = Math.min(100, Math.round((weekly.length / 4) * 100));
    return { weeklyCount: weekly.length, weeklyVolume, avgDuration, adherence };
  }

  function getWeeklyMuscleVolume(state) {
    const out = {};
    const sessions = (state.workouts.sessions || []).filter((s) => Date.now() - (s.finishedAt || 0) <= 7 * 24 * 3600000);
    sessions.forEach((session) => {
      (session.exerciseLogs || []).forEach((l) => {
        const ex = getExerciseById(l.exerciseId);
        if (!ex) return;
        const volume = (l.sets || []).reduce((sum, st) => sum + ((Number(st.weight) || 0) * (Number(st.reps) || 0)), 0);
        const key = MUSCLE_LABELS[ex.primaryMuscle] || ex.primaryMuscle || "other";
        out[key] = (out[key] || 0) + volume;
      });
    });
    return Object.entries(out).sort((a, b) => b[1] - a[1]);
  }

  function getPeriodWorkoutSummary(state, days) {
    const spanDays = Math.max(1, Number(days) || 7);
    const fromMs = Date.now() - (spanDays * 24 * 3600000);
    const sessions = (state.workouts.sessions || []).filter((s) => (s.finishedAt || 0) >= fromMs);
    const totalVolume = Math.round(sessions.reduce((sum, s) => sum + (Number(s.tonnage) || 0), 0));
    const avgDuration = sessions.length
      ? Math.round(sessions.reduce((sum, s) => sum + (Number(s.durationMin) || 0), 0) / sessions.length)
      : 0;
    const byMuscle = {};
    sessions.forEach((session) => {
      (session.exerciseLogs || []).forEach((l) => {
        const ex = getExerciseById(l.exerciseId);
        if (!ex) return;
        const key = MUSCLE_LABELS[ex.primaryMuscle] || ex.primaryMuscle || "other";
        const volume = (l.sets || []).reduce((sum, st) => sum + ((Number(st.weight) || 0) * (Number(st.reps) || 0)), 0);
        byMuscle[key] = (byMuscle[key] || 0) + volume;
      });
    });
    return {
      days: spanDays,
      sessions: sessions.length,
      totalVolume,
      avgDuration,
      byMuscle: Object.entries(byMuscle).sort((a, b) => b[1] - a[1]),
    };
  }

  function getAIWorkoutContext(state) {
    const a = getDashboardAnalytics(state);
    const planNames = (state.workouts.myPlan || [])
      .map((p) => getExerciseById(p.exerciseId))
      .filter(Boolean)
      .slice(0, 8)
      .map((e) => e.name);
    const hotMuscles = Object.entries(state.workouts.heatmap || {})
      .sort((x, y) => y[1] - x[1])
      .slice(0, 3)
      .map(([m, v]) => `${m}:${Math.round(v)}`);
    const recoveryFlag = hotMuscles.some((x) => {
      const val = Number(x.split(":")[1] || 0);
      return val >= 70;
    });
    return {
      weeklySessions: a.weeklyCount,
      weeklyVolume: a.weeklyVolume,
      adherence: a.adherence,
      hotMuscles,
      planExercises: planNames,
      fatigueHigh: recoveryFlag,
      suggestionLevel: state.workoutTodayLevel || "beginner",
      hasActiveSession: Boolean(state.workouts.activeSession),
    };
  }

  function computeSuggestedLoad(state, exerciseId) {
    const logs = state.workouts.history[exerciseId] || [];
    if (!logs.length) return null;
    const last = logs[logs.length - 1];
    const easy = Number(last.rpe) > 0 && Number(last.rpe) <= 7;
    const suggestedWeight = easy ? (Number(last.weight) + 2.5) : Number(last.weight);
    return { suggestedWeight, suggestedReps: Math.max(6, Number(last.reps) || 8) };
  }

  window.GMEngine = {
    WORKOUT_SCHEMA_VERSION,
    MUSCLE_LABELS,
    ensureWorkoutSchema,
    getExerciseLibrary,
    getExerciseById,
    getMuscleGuideLink,
    addExerciseToPlan,
    buildSmartPlan,
    buildLevelSuggestion,
    LEVEL_MUSCLE_COUNTS,
    toggleFavorite,
    filterExercises,
    getMuscleSections,
    startSession,
    saveSetInSession,
    finishSession,
    getDashboardAnalytics,
    getWeeklyMuscleVolume,
    getPeriodWorkoutSummary,
    getAIWorkoutContext,
    computeSuggestedLoad,
  };
})();
