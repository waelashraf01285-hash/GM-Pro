// --- App Version (غيّر هذا الرقم مع كل تحديث ترفعه على Netlify) ---
const APP_VERSION = '3.0.0'; // سفاح النسخة الجبارة — Adaptive TDEE + Vision + IndexedDB Alarms

// --- Constants & Global Icons ---
const ICONS = {
  fire: "🔥",
  water: "💧",
  calories: "🎯",
  food: "🍴",
  workout: "💪",
  measure: "📈",
  drink: "☕",
  star: "⭐",
  fiber: "🌾",
  ai: "🤖",
};

const GEMINI_API_KEY = null; // AI Coach removed

const ACTIVITY_FACTORS = {
  sedentary: { factor: 1.2, label: "خامل (لا يوجد تمارين)" },
  light: { factor: 1.375, label: "نشاط خفيف (1-3 أيام تمرين)" },
  moderate: { factor: 1.55, label: "نشاط متوسط (3-5 أيام تمرين)" },
  active: { factor: 1.725, label: "نشاط عالي (6-7 أيام تمرين)" },
  very_active: { factor: 1.9, label: "نشاط رياضي مكثف (تمرينين يومياً)" },
};

const DRINK_LIST = [
  { name: "كمون", key: "cumin", icon: "🌿" },
  { name: "ليمون دافئ", key: "warm_lemon", icon: "🍋" },
  { name: "زنجبيل", key: "ginger", icon: "🧂" },
  { name: "قرفة", key: "cinnamon", icon: "🥄" },
  { name: "يانسون", key: "anise", icon: "🌱" },
  { name: "حلبة", key: "fenugreek", icon: "🌾" },
  { name: "شاي", key: "tea", icon: "🍵" },
  { name: "قهوة", key: "coffee", icon: "☕" },
];

// --- State Management ---
const STATE_KEY = "gm_pro";
const DEFAULT_STATE = {
  user: {
    name: "",
    height: "",
    age: "",
    startWeight: "",
    currentWeight: "",
    goal: "cut",
    activityLevel: "moderate",
    waterTarget: 3.0,
    gender: "male",
    useCalorieBank: true,
  },
  daily: {
    date: new Date().toLocaleDateString(),
    caloriesConsumed: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    fiber: 0,
    waterConsumed: 0,
    drinks: {},
    foodLogs: [],
  },
  workouts: { 
    heatmap: {}, 
    myPlan: [], // List of exercise IDs in the user's current plan
    history: {} // Logged sets: { "exerciseId": [ {date, weight, reps}, ... ] }
  },
  history: { measurements: [], dailyLogs: [], weeklyBank: 0 }, // Weekly bank added
  customFoods: [],
  recipes: [], // Chef mode recipes
    currentWorkoutTab: "plan", // "plan" or "library"
    workoutTodayMuscle: "chest",
    workoutTodayPlace: "all",
    workoutTodayLevel: "beginner",
    currentWorkoutCat: "shoulders",
    currentFoodCat: "vegetables",
  currentFoodSub: "",
  currentMealType: "breakfast",
  fasting: {
    isFasting: false,
    startTime: null,
    targetHours: 16,
    lastDuration: null,
  },
  medicines: [],
  deletedFoods: [],
  aiChat: [],       // Persistent AI chat history
  weeklyMealPlan: null, // AI-generated weekly plan
  nutritionScore: { date: '', score: 0, details: {} }, // Daily nutrition score
  adaptiveTDEE: {   // Learns from real weight trend
    samples: [],    // [{date, weight, calories}]
    estimate: null, // Calculated real TDEE
  },
  morningBrief: { date: '', shown: false }, // Morning AI brief
};

let state = JSON.parse(localStorage.getItem(STATE_KEY)) || DEFAULT_STATE;

// Migration: ensure new fields exist for states saved before current version
if (!Array.isArray(state.aiChat))       state.aiChat = [];
if (!Array.isArray(state.deletedFoods)) state.deletedFoods = [];
if (!Array.isArray(state.medicines))    state.medicines = [];
if (!state.workoutTodayMuscle)          state.workoutTodayMuscle = "chest";
if (!state.workoutTodayPlace)           state.workoutTodayPlace = "all";
if (!state.workoutTodayLevel)           state.workoutTodayLevel = "beginner";
// v3.0.0 migrations
if (!state.weeklyMealPlan)              state.weeklyMealPlan = null;
if (!state.nutritionScore)              state.nutritionScore = { date: '', score: 0, details: {} };
if (!state.adaptiveTDEE)               state.adaptiveTDEE = { samples: [], estimate: null };
if (!state.morningBrief)               state.morningBrief = { date: '', shown: false };
if (!Array.isArray(state.adaptiveTDEE?.samples)) state.adaptiveTDEE.samples = [];

const saveState = () => localStorage.setItem(STATE_KEY, JSON.stringify(state));

if (window.GMEngine) {
  state = window.GMEngine.ensureWorkoutSchema(state);
  saveState();
}

// ══════════════════════════════════════════════════════
// 🏆 NUTRITION SCORE — درجة تغذية يومية من 100
// ══════════════════════════════════════════════════════
function calcNutritionScore() {
  const today = new Date().toLocaleDateString();
  if (state.nutritionScore?.date === today) return state.nutritionScore.score;

  const calData = getCaloriesDetails(state.user.currentWeight, state.user.height, state.user.age, state.user.activityLevel, state.user.gender);
  const target = state.user.goal === 'cut' ? calData.cut : state.user.goal === 'bulk' ? calData.bulk : calData.maintenance;
  const cal    = state.daily.caloriesConsumed || 0;
  const prot   = state.daily.protein || 0;
  const water  = state.daily.waterConsumed || 0;
  const fiber  = state.daily.fiber || 0;
  const protTarget  = Math.round((state.user.currentWeight || 70) * 2.0);
  const waterTarget = state.user.waterTarget || 3.0;
  const fiberTarget = Math.round((state.user.currentWeight || 70) * 0.4);

  let score = 0;
  const details = {};

  // Calorie accuracy (30 pts)
  const calDiff = Math.abs(cal - target) / target;
  const calScore = cal > 0 ? Math.max(0, Math.round(30 * (1 - Math.min(calDiff * 2, 1)))) : 0;
  score += calScore;
  details.calories = { score: calScore, max: 30, label: 'السعرات' };

  // Protein (25 pts)
  const protScore = Math.round(25 * Math.min(prot / protTarget, 1));
  score += protScore;
  details.protein = { score: protScore, max: 25, label: 'البروتين' };

  // Water (20 pts)
  const waterScore = Math.round(20 * Math.min(water / waterTarget, 1));
  score += waterScore;
  details.water = { score: waterScore, max: 20, label: 'الماء' };

  // Fiber (15 pts)
  const fiberScore = Math.round(15 * Math.min(fiber / fiberTarget, 1));
  score += fiberScore;
  details.fiber = { score: fiberScore, max: 15, label: 'الألياف' };

  // Meal diversity (10 pts) — 4 meals logged = full points
  const mealTypes = new Set((state.daily.foodLogs || []).map(l => l.mealType || 'snacks'));
  const mealScore = Math.round(10 * Math.min(mealTypes.size / 3, 1));
  score += mealScore;
  details.meals = { score: mealScore, max: 10, label: 'تنوع الوجبات' };

  state.nutritionScore = { date: today, score, details };
  return score;
}

// ══════════════════════════════════════════════════════
// 📊 ADAPTIVE TDEE — يتعلم من وزنك الحقيقي
// ══════════════════════════════════════════════════════
function updateAdaptiveTDEE() {
  if (!state.user.currentWeight || !state.daily.caloriesConsumed) return;
  const today = new Date().toLocaleDateString();
  const samples = state.adaptiveTDEE?.samples || [];
  // Add today's sample if not already added
  if (!samples.some(s => s.date === today)) {
    samples.push({ date: today, weight: state.user.currentWeight, calories: Math.round(state.daily.caloriesConsumed) });
    // Keep last 14 days
    if (samples.length > 14) samples.splice(0, samples.length - 14);
    state.adaptiveTDEE.samples = samples;
  }

  // Need at least 5 days to estimate
  if (samples.length < 5) { state.adaptiveTDEE.estimate = null; return; }

  // Calculate avg calories and weight change
  const avgCal = samples.reduce((s, x) => s + x.calories, 0) / samples.length;
  const firstW  = samples[0].weight;
  const lastW   = samples[samples.length - 1].weight;
  const daysDiff = samples.length - 1;
  if (daysDiff < 1) return;

  // 7700 calories ≈ 1 kg fat
  const weightChangeCal = ((lastW - firstW) * 7700) / daysDiff;
  const realTDEE = Math.round(avgCal - weightChangeCal);

  // Sanity check
  if (realTDEE >= 1200 && realTDEE <= 5000) {
    state.adaptiveTDEE.estimate = realTDEE;
  }
}

// ══════════════════════════════════════════════════════
// 💪 PROGRESSIVE OVERLOAD — تحليل تقدم التمرين
// ══════════════════════════════════════════════════════
function getProgressiveOverload(exerciseId) {
  const history = state.workouts?.history?.[exerciseId] || [];
  if (history.length < 2) return null;
  const last    = history[history.length - 1];
  const prev    = history[history.length - 2];
  const diffW   = (last.weight || 0) - (prev.weight || 0);
  const diffR   = (last.reps || 0) - (prev.reps || 0);
  return {
    weightDiff: diffW,
    repsDiff:   diffR,
    isProgress: diffW > 0 || diffR > 0,
    isRegress:  diffW < 0 && diffR < 0,
    lastWeight: last.weight,
    lastReps:   last.reps,
    prevWeight: prev.weight,
    prevReps:   prev.reps,
  };
}


// Reset Day & Calorie Bank Logic
function checkMidnightReset() {
  const todayStr = new Date().toLocaleDateString();
  if (state.daily.date !== todayStr) {
    // Calculate diff for calorie bank
    const calData = getCaloriesDetails(
      state.user.currentWeight,
      state.user.height,
      state.user.age,
      state.user.activityLevel,
      state.user.gender,
    );
    const target =
      state.user.goal === "cut"
        ? calData.cut
        : state.user.goal === "bulk"
          ? calData.bulk
          : calData.maintenance;
    const diff = target - state.daily.caloriesConsumed;

    if (state.user.useCalorieBank !== false) {
      state.history.weeklyBank = (state.history.weeklyBank || 0) + diff;
    } else {
      state.history.weeklyBank = 0;
    }

    if (state.history.dailyLogs.length % 7 === 0) {
      state.history.weeklyBank = 0;
    }

    // Log the day that just ended
    state.history.dailyLogs.push({
      date: state.daily.date,
      calories: Math.round(state.daily.caloriesConsumed || 0),
      p: Math.round(state.daily.protein || 0),
      c: Math.round(state.daily.carbs || 0),
      f: Math.round(state.daily.fats || 0),
      fib: Math.round(state.daily.fiber || 0),
      weight: state.user.currentWeight,
      bank: state.history.weeklyBank,
    });

    // Fill gap: if app was closed for multiple days, insert placeholder entries
    try {
      const lastDate = new Date(state.daily.date);
      const today = new Date(todayStr);
      const dayGap = Math.round((today - lastDate) / 86400000);
      for (let d = 1; d < dayGap; d++) {
        const gapDate = new Date(lastDate.getTime() + d * 86400000);
        const gapStr = gapDate.toLocaleDateString();
        const alreadyLogged = state.history.dailyLogs.some(l => l.date === gapStr);
        if (!alreadyLogged) {
          state.history.dailyLogs.push({
            date: gapStr,
            calories: 0, p: 0, c: 0, f: 0, fib: 0,
            weight: state.user.currentWeight,
            bank: state.history.weeklyBank,
            missed: true,
          });
        }
      }
    } catch(e) {}

    if (state.history.dailyLogs.length > 90) {
      state.history.dailyLogs = state.history.dailyLogs.slice(-90);
    }

    // Decay muscle heatmap by 20% per day for recovery
    if (!state.workouts.heatmap) state.workouts.heatmap = {};
    for (let m in state.workouts.heatmap) {
      state.workouts.heatmap[m] = Math.max(0, state.workouts.heatmap[m] - 20);
    }

    // Update Adaptive TDEE with yesterday's data before reset
    updateAdaptiveTDEE();
    // Reset nutrition score for new day
    state.nutritionScore = { date: '', score: 0, details: {} };

    state.daily = { ...DEFAULT_STATE.daily, date: todayStr };
    saveState();
    if (typeof render === "function") render();
  }
}
checkMidnightReset();
setInterval(() => {
  checkMidnightReset();
}, 60000); // Check reset every min

// Highly Accurate Mifflin-St Jeor Equation
function getCaloriesDetails(w, h, a, activity, gender = "male") {
  if (!w || !h || !a) {
    return { maintenance: 0, cut: 0, bulk: 0, pureMaintenance: 0, bankOffset: 0 };
  }
  // Mifflin-St Jeor Formula OR InBody BMR
  let bmr = 0;
  if (state.user.inbodyBmr && state.user.useInbodyBmr) {
    bmr = state.user.inbodyBmr;
  } else {
    const baseBMR = 10 * w + 6.25 * h - 5 * a;
    bmr = gender === "female" ? baseBMR - 161 : baseBMR + 5;
  }
  
  const factor = ACTIVITY_FACTORS[activity]?.factor || 1.2;
  const maintenance = Math.round(bmr * factor);

  // Apply weekly bank offset (distributed over remaining week days, roughly / 5)
  let bankOffset = 0;
  if (state.user.useCalorieBank !== false && state.history && state.history.weeklyBank) {
    bankOffset = Math.round(state.history.weeklyBank / 5);
    // Cap the bank offset to avoid extreme starvation or overeating target
    if (bankOffset > 300) bankOffset = 300;
    if (bankOffset < -300) bankOffset = -300;
  }

  return {
    maintenance: maintenance + bankOffset,
    cut: maintenance - 500 + bankOffset,
    bulk: maintenance + 500 + bankOffset,
    pureMaintenance: maintenance, // without bank
    bankOffset: bankOffset,
  };
}

// --- Router ---
const router = {
  current: "dashboard",
  navigate(page) {
    this.current = page;
    render();
    window.scrollTo(0, 0);
    document.querySelectorAll(".nav-item").forEach((el) => {
      if (el.getAttribute("data-page") === page) {
        el.classList.add("active");
      } else {
        el.classList.remove("active");
      }
    });
  },
};

// --- UI Components ---

// Helper: format AI reply text → HTML (bold/italic/newlines/log buttons)
function formatAIText(reply) {
  // Parse Details block to HTML Accordion
  let f = reply.replace(/(?:---<br>)?▼\s*(?:تفاصيل إضافية|تفاصيل الحسابات)[\s\S]*$/i, (match) => {
    let content = match.replace(/^(?:---<br>)?▼\s*(?:تفاصيل إضافية|تفاصيل الحسابات)/i, '').trim();
    content = content.replace(/\n/g, '<br>');
    return `<details style="margin-top:15px;background:rgba(0,0,0,0.3);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.1);"><summary style="cursor:pointer;color:#a78bfa;font-weight:bold;font-size:13px;outline:none;user-select:none;display:flex;align-items:center;justify-content:space-between;"><span>تفاصيل الحسابات (اضغط للفتح)</span><span style="transition:transform 0.3s;display:inline-block;" class="details-arrow">▼</span></summary><div style="margin-top:10px;font-size:13px;color:rgba(255,255,255,0.8);padding-top:10px;border-top:1px solid rgba(255,255,255,0.05);">${content}</div></details>`;
  });

  // Regular markdown bold, italic and newlines (if not already handled inside details)
  f = f
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fbbf24;font-weight:bold;text-shadow:0 0 5px rgba(251,191,36,0.3);">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em style="color:#a78bfa;">$1</em>')
    .replace(/\n/g, '<br>');

  // Parse [سجل: اسم | سعرات | بروتين | كارب | دهون | الياف | نوع]
  f = f.replace(/\[سجل:\s*(.*?)\s*\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|\s*(.*?)\]/g,
    (match, name, calStr, pStr, cStr, fatStr, fibStr, type) => {
      const cal = parseFloat(calStr) || 0;
      const p = parseFloat(pStr) || 0;
      const c = parseFloat(cStr) || 0;
      const fat = parseFloat(fatStr) || 0;
      const fib = parseFloat(fibStr) || 0;
      const sn = name.replace(/'/g, "\\'");
      const st = type.trim().replace(/'/g, "\\'");
      return `<button onclick="logic.logAIMeal('${sn}',${cal},${p},${c},${fat},${fib},'${st}',event)" style="margin-top:12px;width:100%;background:linear-gradient(135deg,rgba(124,58,237,0.25),rgba(167,139,250,0.15));color:white;border:1px solid rgba(251,191,36,0.6);padding:12px;border-radius:12px;font-size:13px;font-weight:bold;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 0 15px rgba(251,191,36,0.1);transition:transform 0.1s;font-family:Cairo,sans-serif;" onmousedown="this.style.transform='scale(0.97)'" onmouseup="this.style.transform='scale(1)'">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
        تسجيل "${name}" &nbsp;|&nbsp; <span style="color:#fbbf24;">${cal}س · ${p}g بروتين · ${fib}g ألياف</span>
      </button>`;
    }
  );
  return f;
}

const ui = {
  header() {
    const calData = getCaloriesDetails(
      state.user.currentWeight,
      state.user.height,
      state.user.age,
      state.user.activityLevel,
      state.user.gender,
    );
    const goal = state.user.goal || "cut";
    const target =
      goal === "cut"
        ? calData.cut
        : goal === "bulk"
          ? calData.bulk
          : calData.maintenance;
    const remaining = target > 0 ? target - state.daily.caloriesConsumed : 0;

    return `
            <div class="app-header relative" style="background:linear-gradient(135deg,rgba(13,13,20,0.98),rgba(19,11,33,0.95),rgba(13,13,20,0.98)); border-bottom:1px solid rgba(124,58,237,0.15); box-shadow:0 4px 30px rgba(0,0,0,0.4);">
                <div class="user-name">
                    <input type="text" class="user-name-input" style="text-shadow:0 0 10px rgba(255,255,255,0.1);" oninput="state.user.name = this.value; saveState()" value="${state.user.name}">
                    <span style="color: #fbbf24; text-shadow: 0 0 12px rgba(251,191,36,0.5); font-size:18px;">🔥</span>
                </div>
                <div class="program-title font-bold mt-1 tracking-wide" style="background:linear-gradient(90deg,#fbbf24,#f59e0b,#fbbf24); -webkit-background-clip:text; -webkit-text-fill-color:transparent; font-size:13px; text-shadow:none;">🏆 GM Pro | رحلة التحول 🚀</div>
                
                <div class="absolute top-3 left-3" style="background:linear-gradient(145deg,rgba(0,0,0,0.7),rgba(20,20,30,0.8)); backdrop-filter:blur(15px); border:1px solid ${remaining < 0 ? 'rgba(248,113,113,0.4)' : 'rgba(251,191,36,0.3)'}; border-radius:16px; padding:8px 14px; display:flex; flex-direction:column; align-items:center; justify-content:center; box-shadow:0 4px 20px ${remaining < 0 ? 'rgba(248,113,113,0.15)' : 'rgba(251,191,36,0.15)'};">
                    <div style="font-size:9px; color:rgba(255,255,255,0.6); font-weight:700; margin-bottom:2px;">المتبقي</div>
                    <div style="font-size:20px; font-weight:900; color:${remaining < 0 ? '#f87171' : '#fbbf24'}; line-height:1; text-shadow:0 0 12px ${remaining < 0 ? 'rgba(248,113,113,0.4)' : 'rgba(251,191,36,0.4)'};">${remaining}</div>
                </div>
            </div>
        `;
  },

  dashboard() {
    // Self-healing: Recalculate totals from logs to fix desync bugs
    if (state.daily && state.daily.foodLogs) {
      let tc = 0, tp = 0, tcb = 0, tf = 0, tfb = 0;
      state.daily.foodLogs.forEach(l => {
        tc += l.calories || 0;
        tp += l.p || 0;
        tcb += l.c || 0;
        tf += l.f || l.fats || 0;
        tfb += l.fib || 0;
      });
      state.daily.caloriesConsumed = tc;
      state.daily.protein = tp;
      state.daily.carbs = tcb;
      state.daily.fats = tf;
      state.daily.fiber = tfb;
    }

    const hasData = state.user.height && state.user.currentWeight && state.user.age;
    const h_m = (state.user.height || 164) / 100;
    const w = state.user.currentWeight || 70;
    const age = state.user.age || 20;
    const bmi = w / (h_m * h_m) || 0;
    const goal = state.user.goal || "cut";

    // WHO BMI color zones
    const bmiColor =
      bmi < 16
        ? "#93c5fd"
        : bmi < 18.5
          ? "#fcd34d"
          : bmi < 25
            ? "#4ade80"
            : bmi < 30
              ? "#fb923c"
              : "#f87171";
    const bmiLabel =
      bmi < 16
        ? "نحافة شديدة ⚠️"
        : bmi < 18.5
          ? "نحافة ⚠️"
          : bmi < 25
            ? "طبيعي ✅"
            : bmi < 30
              ? "وزن زائد ⚠️"
              : "سمنة ❌";

    // BMI scale bar — RTL FIXED (physical left = high BMI = red, physical right = low BMI = blue)
    const BMI_MIN_SCALE = 14,
      BMI_MAX_SCALE = 40;
    // bmiPct = distance from physical LEFT (which is high-BMI side in RTL)
    const bmiPct = Math.min(
      100,
      Math.max(
        0,
        ((BMI_MAX_SCALE - bmi) / (BMI_MAX_SCALE - BMI_MIN_SCALE)) * 100,
      ),
    );
    // Healthy zone: BMI 18.5-25. Physical left positions (counting from the obese/left side)
    const healthyLeftPct = (
      ((BMI_MAX_SCALE - 25) / (BMI_MAX_SCALE - BMI_MIN_SCALE)) *
      100
    ).toFixed(1);
    const healthyWidthPct = (
      ((25 - 18.5) / (BMI_MAX_SCALE - BMI_MIN_SCALE)) *
      100
    ).toFixed(1);

    // Ideal weight range (WHO)
    const idealMinKg = (18.5 * h_m * h_m).toFixed(1);
    const idealMaxKg = (24.9 * h_m * h_m).toFixed(1);

    // Devine Formula – medical ideal body weight
    const inches = (state.user.height || 164) / 2.54;
    let targetW =
      state.user.gender === "female"
        ? 45.5 + 2.3 * (inches - 60)
        : 50.0 + 2.3 * (inches - 60);
    if (targetW < parseFloat(idealMinKg)) targetW = parseFloat(idealMinKg);

    // Age-based clinical note
    let bfNote = "";
    if (age >= 60) bfNote = "فوق الـ 60: BMI 22-27 مثالي للحفاظ على العضلات";
    else if (age >= 40)
      bfNote = "فوق الـ 40: يُفضَّل BMI أقل من 23 للوقاية من الأمراض المزمنة";

    const diff = Math.abs(w - targetW).toFixed(1);
    const weightMsg =
      w > targetW
        ? `تحتاج إنقاص ${diff} كجم للوزن المثالي`
        : w < targetW
          ? `تحتاج زيادة ${diff} كجم للوزن المثالي`
          : `✅ أنت في وزنك المثالي طبياً!`;

    // Calories & macros
    const calData = getCaloriesDetails(
      w,
      state.user.height,
      age,
      state.user.activityLevel,
      state.user.gender,
    );
    const target =
      goal === "cut"
        ? calData.cut
        : goal === "bulk"
          ? calData.bulk
          : calData.maintenance;

    const baseTarget = target - calData.bankOffset;
    const remaining = target - state.daily.caloriesConsumed;

    let bankNoteUI = "";
    if (hasData && state.user.useCalorieBank !== false) {
      const sign = calData.bankOffset > 0 ? "+" : "";
      const color = calData.bankOffset > 0 ? "text-primary" : calData.bankOffset < 0 ? "text-danger" : "text-white";
      bankNoteUI = `
            <div class="glass-card mb-4" style="border-right: 3px solid #fbbf24; background: linear-gradient(145deg, rgba(20,20,20,0.8), rgba(0,0,0,0.6));">
                <div class="card-title text-[#fbbf24] mb-2">📊 تفاصيل سعرات اليوم (البنك الأسبوعي)</div>
                <div class="text-[10px] text-dim mb-3">النظام يجدد نفسه أسبوعياً. يظهر هنا التعديل المخصص <b>لليوم فقط</b> للوصول لهدفك.</div>
                
                <div class="flex justify-between items-center bg-black/40 p-2 rounded mb-1">
                    <span class="text-white text-[11px]">السعرات الأصلية لهدفك:</span>
                    <b class="text-[13px] text-white">${baseTarget}</b>
                </div>
                
                <div class="flex justify-between items-center bg-black/40 p-2 rounded mb-1 border border-white/5">
                    <span class="text-white text-[11px]">التعديل المضاف لليوم:</span>
                    <b class="text-[13px] ${color}" style="direction:ltr;">${sign}${calData.bankOffset}</b>
                </div>
                
                <div class="flex justify-between items-center bg-primary/20 p-2 rounded border border-primary/30 mt-2">
                    <span class="text-primary font-bold text-[12px]">التوتال النهائي (المطلوب اليوم):</span>
                    <b class="text-primary font-bold text-[16px]">${target}</b>
                </div>
            </div>
        `;
    }

    // ===== MACROS - ISSN/ACSM Evidence-Based =====
    // البروتين: حسب الوزن والهدف (أعلى في التنشيف للحفاظ على العضل)
    const protPerKg = goal === "cut" ? 2.2 : goal === "bulk" ? 1.8 : 2.0;
    let protTarget = Math.round(w * protPerKg);
    // حد البروتين: لا يتجاوز 40% من السعرات
    if (protTarget * 4 > target * 0.40) protTarget = Math.round((target * 0.40) / 4);

    // الدهون: 25% من إجمالي السعرات (الحد الأمثل للهرمونات والصحة)
    const fatsTarget = Math.round((target * 0.25) / 9);

    // الكارب: ما يتبقى بعد البروتين والدهون
    const carbsTarget = Math.max(0, Math.round((target - protTarget * 4 - fatsTarget * 9) / 4));

    // ألياف: 14g لكل 1000 سعرة (توصية WHO/DRI)
    const fiberTarget = Math.round((target / 1000) * 14);

    return `
            <div class="p-4 pb-32">

                <!-- 🔥 Streak Counter & Today's Progress -->
                ${(() => {
                  // Calculate streak
                  const logs = state.history.dailyLogs || [];
                  let streak = 0;
                  const today = new Date();
                  for (let i = 0; i < 365; i++) {
                    const d = new Date(today);
                    d.setDate(d.getDate() - i);
                    const ds = d.toLocaleDateString();
                    if (logs.some(l => l.date === ds && !l.missed)) streak++;
                    else if (i > 0) break;
                  }
                  const calPct = target > 0 ? Math.min(100, Math.round((state.daily.caloriesConsumed / target) * 100)) : 0;
                  const pPct = protTarget > 0 ? Math.min(100, Math.round((state.daily.protein / protTarget) * 100)) : 0;
                  const cPct = carbsTarget > 0 ? Math.min(100, Math.round((state.daily.carbs / carbsTarget) * 100)) : 0;
                  const fPct = fatsTarget > 0 ? Math.min(100, Math.round((state.daily.fats / fatsTarget) * 100)) : 0;
                  const fibPct = fiberTarget > 0 ? Math.min(100, Math.round((state.daily.fiber / fiberTarget) * 100)) : 0;
                  const waterPct = state.user.waterTarget > 0 ? Math.min(100, Math.round((state.daily.waterConsumed / state.user.waterTarget) * 100)) : 0;
                  return `
                  <div class="glass-card mb-4" style="background:linear-gradient(145deg,rgba(124,58,237,0.12),rgba(0,0,0,0.7)); border:1px solid rgba(124,58,237,0.3);">
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
                      <div style="display:flex; align-items:center; gap:10px;">
                        <div style="width:45px;height:45px;border-radius:50%;background:linear-gradient(135deg,#f59e0b,#ef4444);display:flex;align-items:center;justify-content:center;font-size:22px;box-shadow:0 0 20px rgba(245,158,11,0.4);">🔥</div>
                        <div>
                          <div style="font-size:22px;font-weight:900;color:#fbbf24;text-shadow:0 0 15px rgba(251,191,36,0.4);line-height:1;">${streak}</div>
                          <div style="font-size:10px;color:rgba(255,255,255,0.6);">يوم متتالي 💪</div>
                        </div>
                      </div>
                      <div style="text-align:center;">
                        <div style="font-size:24px;font-weight:900;color:${remaining < 0 ? '#f87171' : '#4ade80'};line-height:1;">${remaining}</div>
                        <div style="font-size:10px;color:rgba(255,255,255,0.6);">سعرة متبقية</div>
                      </div>
                      <div style="text-align:center;">
                        <div style="font-size:24px;font-weight:900;color:#60a5fa;line-height:1;">${waterPct}%</div>
                        <div style="font-size:10px;color:rgba(255,255,255,0.6);">💧 ماء</div>
                      </div>
                    </div>
                    <!-- Macro Progress Bars -->
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                      <div style="background:rgba(0,0,0,0.3);border-radius:8px;padding:6px 8px;">
                        <div style="display:flex;justify-content:space-between;font-size:9px;color:rgba(255,255,255,0.7);margin-bottom:3px;"><span>🥩 بروتين</span><span>${Math.round(state.daily.protein)}/${protTarget}g</span></div>
                        <div style="height:5px;background:rgba(255,255,255,0.1);border-radius:5px;overflow:hidden;"><div style="height:100%;width:${pPct}%;background:linear-gradient(90deg,#ef4444,#f87171);border-radius:5px;transition:width 0.5s;"></div></div>
                      </div>
                      <div style="background:rgba(0,0,0,0.3);border-radius:8px;padding:6px 8px;">
                        <div style="display:flex;justify-content:space-between;font-size:9px;color:rgba(255,255,255,0.7);margin-bottom:3px;"><span>🍚 كارب</span><span>${Math.round(state.daily.carbs)}/${carbsTarget}g</span></div>
                        <div style="height:5px;background:rgba(255,255,255,0.1);border-radius:5px;overflow:hidden;"><div style="height:100%;width:${cPct}%;background:linear-gradient(90deg,#f59e0b,#fbbf24);border-radius:5px;transition:width 0.5s;"></div></div>
                      </div>
                      <div style="background:rgba(0,0,0,0.3);border-radius:8px;padding:6px 8px;">
                        <div style="display:flex;justify-content:space-between;font-size:9px;color:rgba(255,255,255,0.7);margin-bottom:3px;"><span>🥑 دهون</span><span>${Math.round(state.daily.fats)}/${fatsTarget}g</span></div>
                        <div style="height:5px;background:rgba(255,255,255,0.1);border-radius:5px;overflow:hidden;"><div style="height:100%;width:${fPct}%;background:linear-gradient(90deg,#8b5cf6,#a78bfa);border-radius:5px;transition:width 0.5s;"></div></div>
                      </div>
                      <div style="background:rgba(0,0,0,0.3);border-radius:8px;padding:6px 8px;">
                        <div style="display:flex;justify-content:space-between;font-size:9px;color:rgba(255,255,255,0.7);margin-bottom:3px;"><span>🥦 ألياف</span><span>${Math.round(state.daily.fiber)}/${fiberTarget}g</span></div>
                        <div style="height:5px;background:rgba(255,255,255,0.1);border-radius:5px;overflow:hidden;"><div style="height:100%;width:${fibPct}%;background:linear-gradient(90deg,#22c55e,#4ade80);border-radius:5px;transition:width 0.5s;"></div></div>
                      </div>
                    </div>
                  </div>`;
                })()}

                <!-- 🏆 NUTRITION SCORE — درجة التغذية اليومية -->
                ${(() => {
                  const score = calcNutritionScore();
                  const d = state.nutritionScore?.details || {};
                  const color = score >= 80 ? '#4ade80' : score >= 60 ? '#fbbf24' : score >= 40 ? '#fb923c' : '#f87171';
                  const label = score >= 80 ? '🏆 ممتاز!' : score >= 60 ? '💪 جيد' : score >= 40 ? '⚠️ يمكن أفضل' : '🔴 يحتاج تحسين';
                  const r = 36, circ = 2 * Math.PI * r;
                  const dash = circ - (score / 100) * circ;
                  return `<div class="glass-card mb-4" style="background:linear-gradient(145deg,rgba(74,222,128,0.08),rgba(0,0,0,0.7));border:1px solid rgba(74,222,128,0.2);">
                    <div style="display:flex;align-items:center;gap:14px;">
                      <div style="position:relative;width:88px;height:88px;flex-shrink:0;">
                        <svg width="88" height="88" viewBox="0 0 88 88" style="transform:rotate(-90deg);">
                          <circle cx="44" cy="44" r="${r}" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="8"/>
                          <circle cx="44" cy="44" r="${r}" fill="none" stroke="${color}" stroke-width="8"
                            stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dash.toFixed(1)}"
                            stroke-linecap="round" style="filter:drop-shadow(0 0 6px ${color});transition:stroke-dashoffset 1s ease;"/>
                        </svg>
                        <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;">
                          <div style="font-size:22px;font-weight:900;color:${color};line-height:1;">${score}</div>
                          <div style="font-size:8px;color:rgba(255,255,255,0.5);">/ 100</div>
                        </div>
                      </div>
                      <div style="flex:1;">
                        <div style="font-size:13px;font-weight:900;color:${color};margin-bottom:8px;">${label} <span style="font-size:10px;color:rgba(255,255,255,0.4);font-weight:normal;">درجة اليوم</span></div>
                        ${Object.values(d).map(item => `
                          <div style="margin-bottom:4px;">
                            <div style="display:flex;justify-content:space-between;font-size:9px;color:rgba(255,255,255,0.6);margin-bottom:2px;">
                              <span>${item.label}</span><span>${item.score}/${item.max}</span>
                            </div>
                            <div style="height:3px;background:rgba(255,255,255,0.1);border-radius:3px;overflow:hidden;">
                              <div style="height:100%;width:${Math.round(item.score/item.max*100)}%;background:${color};border-radius:3px;transition:width 0.8s;"></div>
                            </div>
                          </div>`).join('')}
                      </div>
                    </div>
                  </div>`;
                })()}

                <!-- 📊 ADAPTIVE TDEE — تعلم من وزنك -->
                ${(() => {
                  const est = state.adaptiveTDEE?.estimate;
                  const samples = state.adaptiveTDEE?.samples?.length || 0;
                  if (!est && samples < 5) return `
                  <div class="glass-card mb-4" style="background:linear-gradient(145deg,rgba(59,130,246,0.08),rgba(0,0,0,0.7));border:1px solid rgba(59,130,246,0.2);cursor:pointer;" onclick="document.getElementById('ai-msg-input')?.focus();router.navigate('ai');">
                    <div style="display:flex;align-items:center;gap:12px;">
                      <div style="font-size:32px;">🧠</div>
                      <div>
                        <div style="font-size:13px;font-weight:900;color:#60a5fa;">TDEE التكيفي</div>
                        <div style="font-size:10px;color:rgba(255,255,255,0.5);">سجّل وزنك ${5 - samples} أيام أكثر لمعرفة سعراتك الحقيقية</div>
                        <div style="margin-top:4px;height:4px;background:rgba(255,255,255,0.1);border-radius:4px;overflow:hidden;">
                          <div style="height:100%;width:${Math.round(samples/5*100)}%;background:linear-gradient(90deg,#3b82f6,#60a5fa);border-radius:4px;transition:width 0.8s;"></div>
                        </div>
                      </div>
                    </div>
                  </div>`;
                  const calData = getCaloriesDetails(state.user.currentWeight, state.user.height, state.user.age, state.user.activityLevel, state.user.gender);
                  const formulaTDEE = calData.pureMaintenance;
                  const diff = est - formulaTDEE;
                  const diffColor = Math.abs(diff) > 100 ? '#f87171' : '#4ade80';
                  return `<div class="glass-card mb-4" style="background:linear-gradient(145deg,rgba(59,130,246,0.1),rgba(0,0,0,0.7));border:1px solid rgba(59,130,246,0.3);">
                    <div style="display:flex;align-items:center;justify-content:space-between;">
                      <div style="display:flex;align-items:center;gap:10px;">
                        <div style="font-size:28px;">🧠</div>
                        <div>
                          <div style="font-size:11px;color:rgba(255,255,255,0.5);">TDEE الحقيقي (من ${samples} يوم)</div>
                          <div style="font-size:22px;font-weight:900;color:#60a5fa;">${est.toLocaleString()} <span style="font-size:11px;font-weight:normal;color:rgba(255,255,255,0.5);">kcal</span></div>
                        </div>
                      </div>
                      <div style="text-align:center;">
                        <div style="font-size:10px;color:rgba(255,255,255,0.4);">vs المعادلة</div>
                        <div style="font-size:15px;font-weight:900;color:${diffColor};">${diff > 0 ? '+' : ''}${diff}</div>
                        <div style="font-size:9px;color:rgba(255,255,255,0.4);">${Math.abs(diff) > 150 ? '⚠️ فارق كبير!' : '✅ دقيق'}</div>
                      </div>
                    </div>
                  </div>`;
                })()}

                <!-- 🌅 MORNING BRIEF BUTTON -->
                ${(() => {
                  const today = new Date().toLocaleDateString();
                  const shown = state.morningBrief?.date === today;
                  const hour = new Date().getHours();
                  const ismorning = hour >= 5 && hour <= 11;
                  return `<div class="mb-4" style="display:flex;gap:8px;">
                    <button onclick="logic.generateMorningBrief()" class="glass-card" style="flex:1;padding:14px;display:flex;align-items:center;gap:10px;background:linear-gradient(135deg,rgba(245,158,11,0.15),rgba(0,0,0,0.7));border:1px solid rgba(245,158,11,0.4);cursor:pointer;transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.97)'" onmouseup="this.style.transform='scale(1)'">
                      <div style="font-size:28px;">${ismorning ? '🌅' : '📋'}</div>
                      <div style="text-align:right;">
                        <div style="font-size:12px;font-weight:900;color:#fbbf24;">${ismorning ? 'صباح الخير! ملخصك الذكي' : 'ملخص اليوم من سفاح'}</div>
                        <div style="font-size:9px;color:rgba(255,255,255,0.4);">${shown ? '✅ تم تحديثه اليوم' : 'اضغط لتوليد خطة اليوم بالـ AI'}</div>
                      </div>
                    </button>
                    <button onclick="logic.generateWeekPlan()" class="glass-card" style="flex:0 0 56px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(124,58,237,0.15),rgba(0,0,0,0.7));border:1px solid rgba(124,58,237,0.4);cursor:pointer;font-size:24px;transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.93)'" onmouseup="this.style.transform='scale(1)'" title="خطة وجبات أسبوعية">📅</button>
                  </div>`;
                })()}

                <div class="mb-4">
                    <button onclick="router.navigate('reports')" class="glass-card w-full p-3 flex items-center justify-center transition-colors gap-2 cursor-pointer" style="box-shadow: 0 4px 15px rgba(251,191,36,0.15); border: 1px solid rgba(251,191,36,0.3);">
                        <span class="text-2xl">📈</span>
                        <span class="font-bold text-[13px]" style="color: #fbbf24;">التقارير الشهرية وسجل القياسات</span>
                    </button>
                </div>

                <!-- ⌚ SMARTWATCH SYNC MOCK -->
                <div class="mb-4">
                  <button onclick="alert('جارِ البحث عن الأجهزة القريبة (Apple Watch / Galaxy Watch / Garmin)... ⌚\\nسيتم إضافة الربط الفعلي في الإصدارات القادمة.');" class="glass-card w-full p-3 flex items-center justify-between transition-colors gap-2 cursor-pointer" style="box-shadow:0 4px 15px rgba(56,189,248,0.15); border:1px solid rgba(56,189,248,0.3); background:linear-gradient(135deg,rgba(56,189,248,0.1),rgba(0,0,0,0.6));">
                    <div class="flex items-center gap-3">
                      <div style="font-size:24px; position:relative;">
                        ⌚
                        <span style="position:absolute; bottom:0; right:-2px; width:8px; height:8px; background:#4ade80; border-radius:50%; box-shadow:0 0 5px #4ade80; animation:pulse 2s infinite;"></span>
                      </div>
                      <div style="text-align:right;">
                        <div class="font-bold text-[13px]" style="color:#38bdf8;">مزامنة الساعة الذكية</div>
                        <div class="text-[9px]" style="color:rgba(255,255,255,0.5);">Apple Watch • Galaxy Watch • Garmin</div>
                      </div>
                    </div>
                    <span style="font-size:10px; background:rgba(56,189,248,0.2); color:#38bdf8; padding:4px 8px; border-radius:12px; font-weight:bold;">اتصال 🔄</span>
                  </button>
                </div>

                <!-- 💧 INTERACTIVE WATER TRACKER -->
                <div class="glass-card mb-4" style="border-right:3px solid #38bdf8;">
                  <div class="flex justify-between items-center mb-3">
                    <div class="card-title mb-0" style="color:#38bdf8;">💧 تتبع شرب الماء</div>
                    <div style="font-size:12px; font-weight:900; color:#fff;">${state.daily.waterConsumed} / ${state.user.waterTarget || 3} لتر</div>
                  </div>
                  <div class="flex items-center gap-4">
                    <button onclick="if(state.daily.waterConsumed>0){state.daily.waterConsumed=Math.max(0,parseFloat((state.daily.waterConsumed-0.25).toFixed(2)));saveState();render();}" style="width:36px; height:36px; border-radius:50%; background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.3); color:#ef4444; font-size:18px; display:flex; align-items:center; justify-content:center; cursor:pointer;">-</button>
                    <div style="flex:1; height:12px; background:rgba(255,255,255,0.05); border-radius:12px; overflow:hidden; border:1px solid rgba(56,189,248,0.2); position:relative;">
                      <div style="position:absolute; top:0; left:0; bottom:0; width:${Math.min(100, ((state.daily.waterConsumed)/(state.user.waterTarget || 3))*100)}%; background:linear-gradient(90deg,#0ea5e9,#38bdf8); border-radius:12px; transition:width 0.4s ease-out; box-shadow:0 0 10px rgba(56,189,248,0.5);"></div>
                    </div>
                    <button onclick="state.daily.waterConsumed=parseFloat((state.daily.waterConsumed+0.25).toFixed(2));saveState();render();" style="width:36px; height:36px; border-radius:50%; background:rgba(56,189,248,0.15); border:1px solid rgba(56,189,248,0.3); color:#38bdf8; font-size:18px; display:flex; align-items:center; justify-content:center; cursor:pointer;">+</button>
                  </div>
                  <div style="text-align:center; font-size:9px; color:rgba(255,255,255,0.4); margin-top:8px;">كل ضغطة = 250 مل (كوب ماء)</div>
                </div>

                <!-- 🏆 CHALLENGES SYSTEM -->
                <div class="glass-card mb-4" style="background:linear-gradient(145deg,rgba(234,179,8,0.05),rgba(0,0,0,0.6)); border:1px solid rgba(234,179,8,0.2);">
                  <div class="flex justify-between items-center mb-3">
                    <div class="card-title mb-0" style="color:#facc15;">🏆 تحديات السفاح</div>
                    <span style="font-size:10px; background:rgba(234,179,8,0.15); color:#facc15; padding:3px 8px; border-radius:12px;">نظام جديد ✨</span>
                  </div>
                  
                  <div class="flex flex-col gap-2">
                    <div style="background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.05); border-radius:12px; padding:10px; display:flex; gap:10px; align-items:center;">
                      <div style="font-size:24px; background:rgba(239,68,68,0.1); width:40px; height:40px; display:flex; align-items:center; justify-content:center; border-radius:10px;">🚫</div>
                      <div style="flex:1;">
                        <div style="font-size:11px; font-weight:bold; color:#fff;">تحدي 7 أيام بدون سكر</div>
                        <div style="font-size:9px; color:rgba(255,255,255,0.5);">اقطع السكر الصناعي تماماً لـ 7 أيام</div>
                        <div style="height:4px; background:rgba(255,255,255,0.1); border-radius:4px; margin-top:6px; overflow:hidden;">
                          <div style="width:40%; height:100%; background:#ef4444;"></div>
                        </div>
                      </div>
                      <button onclick="alert('أنت مشترك في هذا التحدي بالفعل! واصل التقدم يا بطل 💪')" style="background:transparent; border:1px solid #ef4444; color:#ef4444; font-size:10px; padding:4px 8px; border-radius:8px; cursor:pointer;">اليوم 3</button>
                    </div>

                    <div style="background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.05); border-radius:12px; padding:10px; display:flex; gap:10px; align-items:center;">
                      <div style="font-size:24px; background:rgba(56,189,248,0.1); width:40px; height:40px; display:flex; align-items:center; justify-content:center; border-radius:10px;">👟</div>
                      <div style="flex:1;">
                        <div style="font-size:11px; font-weight:bold; color:#fff;">تحدي 10,000 خطوة</div>
                        <div style="font-size:9px; color:rgba(255,255,255,0.5);">قم بمشي 10 آلاف خطوة يومياً للقلب</div>
                      </div>
                      <button onclick="alert('تم الانضمام لتحدي الـ 10K خطوة! اربط ساعتك الذكية لتحديث الخطوات تلقائياً. 🏃‍♂️')" style="background:var(--primary); border:none; color:white; font-size:10px; padding:6px 10px; border-radius:8px; cursor:pointer; font-weight:bold;">انضمام</button>
                    </div>
                  </div>
                </div>


                <!-- 📋 Today's Food Log Summary -->
                ${state.daily.foodLogs && state.daily.foodLogs.length > 0 ? `
                <div class="glass-card mb-4" style="border-right:3px solid rgba(74,222,128,0.5);">
                    <div class="card-title" style="color:#4ade80; display:flex; align-items:center; justify-content:space-between;">
                      <span>📋 وجبات اليوم (${state.daily.foodLogs.length})</span>
                      <span style="font-size:11px; color:rgba(255,255,255,0.5); font-weight:normal;">${Math.round(state.daily.caloriesConsumed)} سعرة</span>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:6px; max-height:200px; overflow-y:auto;">
                      ${state.daily.foodLogs.slice(-8).reverse().map((log, idx) => {
                        const realIdx = state.daily.foodLogs.length - 1 - idx;
                        return `<div style="display:flex; align-items:center; justify-content:space-between; background:rgba(0,0,0,0.3); padding:8px 10px; border-radius:10px; border:1px solid rgba(255,255,255,0.04);">
                          <div style="flex:1; min-width:0;">
                            <div style="font-size:11px; color:rgba(255,255,255,0.85); font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${log.name || log.food || 'وجبة'}</div>
                            <div style="font-size:9px; color:rgba(255,255,255,0.4); margin-top:1px;">${log.grams || ''}g · P${Math.round(log.protein || 0)} C${Math.round(log.carbs || 0)} F${Math.round(log.fat || log.fats || 0)}</div>
                          </div>
                          <div style="display:flex; align-items:center; gap:8px;">
                            <span style="font-size:12px; font-weight:800; color:#fbbf24;">${Math.round(log.calories || 0)}</span>
                            <button onclick="if(confirm('حذف هذه الوجبة؟')){ logic.deleteFoodLog(${realIdx}); }" style="background:rgba(248,113,113,0.15); border:1px solid rgba(248,113,113,0.3); border-radius:8px; width:26px; height:26px; display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:12px; color:#f87171;">✕</button>
                          </div>
                        </div>`;
                      }).join('')}
                    </div>
                    ${state.daily.foodLogs.length > 8 ? `<div style="text-align:center;margin-top:6px;font-size:10px;color:rgba(255,255,255,0.4);">+ ${state.daily.foodLogs.length - 8} وجبات أخرى...</div>` : ''}
                </div>
                ` : ''}

                <div class="glass-card mb-4">
                    <div class="card-title text-primary">${ICONS.measure} الإعدادات والحاسبة الذكية</div>
                    <div class="flex flex-col gap-3">
                        <div class="grid-3">
                            <div><label class="text-[9px] text-dim block mb-1">الوزن</label><input type="number" id="inp-w" value="${state.user.currentWeight}" oninput="state.user.currentWeight = parseFloat(this.value); saveState();"></div>
                            <div><label class="text-[9px] text-dim block mb-1">الطول</label><input type="number" id="inp-h" value="${state.user.height}" oninput="state.user.height = parseFloat(this.value); saveState();"></div>
                            <div><label class="text-[9px] text-dim block mb-1">العمر</label><input type="number" id="inp-age" value="${state.user.age}" oninput="state.user.age = parseFloat(this.value); saveState();"></div>
                        </div>
                        <div class="grid-2">
                            <div><label class="text-[9px] text-dim block mb-1">النوع</label>
                                <select onchange="state.user.gender = this.value; saveState();">
                                    <option value="male" ${state.user.gender === "male" ? "selected" : ""}>ذکر</option>
                                    <option value="female" ${state.user.gender === "female" ? "selected" : ""}>أنثى</option>
                                </select>
                            </div>
                            <div><label class="text-[9px] text-dim block mb-1">الهدف</label>
                                <select onchange="state.user.goal = this.value; saveState();">
                                    <option value="cut" ${goal === "cut" ? "selected" : ""}>نزول وزن</option>
                                    <option value="maintain" ${goal === "maintain" ? "selected" : ""}>ثبات وزن</option>
                                    <option value="bulk" ${goal === "bulk" ? "selected" : ""}>زيادة وزن</option>
                                </select>
                            </div>
                        </div>
                        <div><label class="text-[9px] text-dim block mb-1">مستوى النشاط</label>
                            <select onchange="state.user.activityLevel = this.value; saveState();">
                                ${Object.keys(ACTIVITY_FACTORS)
        .map(
          (k) =>
            `<option value="${k}" ${state.user.activityLevel === k ? "selected" : ""}>${ACTIVITY_FACTORS[k].label}</option>`,
        )
        .join("")}
                            </select>
                        </div>
                        <div class="mt-3 p-3 bg-black/40 rounded-xl border border-white/10 shadow-lg relative overflow-hidden">
                            <div style="position:absolute; right:0; top:0; width:4px; height:100%; background:#10b981; box-shadow:0 0 10px #10b981;"></div>
                            <div class="flex justify-between items-center w-full mb-3">
                                <div class="flex items-center gap-2">
                                    <span style="font-size:1.2rem;">🌿</span>
                                    <div class="text-[13px] font-bold" style="color:#10b981; text-shadow:0 0 5px rgba(16,185,129,0.5);">نظام الصيام (مسيحي / نباتي)</div>
                                </div>
                                <label style="position:relative; display:inline-block; width:44px; height:24px;">
                                    <input type="checkbox" style="opacity:0; width:0; height:0;" ${state.user.isFasting ? 'checked' : ''} onchange="state.user.isFasting = this.checked; saveState(); render();">
                                    <span style="position:absolute; cursor:pointer; top:0; left:0; right:0; bottom:0; background-color:${state.user.isFasting ? '#10b981' : '#4b5563'}; transition:.4s; border-radius:24px;">
                                        <span style="position:absolute; height:18px; width:18px; left:${state.user.isFasting ? '4px' : '22px'}; bottom:3px; background-color:white; transition:.4s; border-radius:50%; box-shadow:0 2px 4px rgba(0,0,0,0.3);"></span>
                                    </span>
                                </label>
                            </div>
                            ${state.user.isFasting ? `
                            <div class="flex justify-between items-center w-full mt-2 pt-2 border-t border-white/10">
                                <div class="text-[11px] text-white font-bold flex items-center gap-1">🐟 هل يُسمح بالأسماك؟</div>
                                <label style="position:relative; display:inline-block; width:44px; height:24px;">
                                    <input type="checkbox" style="opacity:0; width:0; height:0;" ${state.user.fastingAllowsFish ? 'checked' : ''} onchange="state.user.fastingAllowsFish = this.checked; saveState(); render();">
                                    <span style="position:absolute; cursor:pointer; top:0; left:0; right:0; bottom:0; background-color:${state.user.fastingAllowsFish ? '#0ea5e9' : '#4b5563'}; transition:.4s; border-radius:24px;">
                                        <span style="position:absolute; height:18px; width:18px; left:${state.user.fastingAllowsFish ? '4px' : '22px'}; bottom:3px; background-color:white; transition:.4s; border-radius:50%; box-shadow:0 2px 4px rgba(0,0,0,0.3);"></span>
                                    </span>
                                </label>
                            </div>
                            <div class="text-[9px] text-dim mt-2">ملاحظة: سيقوم الذكاء الاصطناعي بتخصيص كافة الوصفات والمقترحات بناءً على حالة الصيام تلقائياً.</div>
                            ` : ''}
                        </div>
                        <div class="mt-3 p-3 bg-black/40 rounded-xl border border-white/10 shadow-lg relative overflow-hidden">
                            <div style="position:absolute; right:0; top:0; width:4px; height:100%; background:var(--primary); box-shadow:0 0 10px var(--primary);"></div>
                            <div class="flex justify-between items-center w-full mb-3">
                                <div class="flex items-center gap-2">
                                    <span style="font-size:1.2rem;">🏦</span>
                                    <div class="text-[13px] font-bold" style="color:var(--primary); text-shadow:0 0 5px rgba(167,139,250,0.5);">البنك الذكي للسعرات</div>
                                </div>
                                <label style="position:relative; display:inline-block; width:44px; height:24px;">
                                    <input type="checkbox" style="opacity:0; width:0; height:0;" ${state.user.useCalorieBank !== false ? 'checked' : ''} onchange="state.user.useCalorieBank = this.checked; if(!this.checked){state.history.weeklyBank=0;} saveState(); render();">
                                    <span style="position:absolute; cursor:pointer; top:0; left:0; right:0; bottom:0; background-color:${state.user.useCalorieBank !== false ? 'var(--primary)' : '#4b5563'}; transition:.4s; border-radius:24px;">
                                        <span style="position:absolute; height:18px; width:18px; left:${state.user.useCalorieBank !== false ? '4px' : '22px'}; bottom:3px; background-color:white; transition:.4s; border-radius:50%; box-shadow:0 2px 4px rgba(0,0,0,0.3);"></span>
                                    </span>
                                </label>
                            </div>
                            <details class="text-[10px] text-dim cursor-pointer group" style="outline:none;">
                                <summary class="font-bold text-[#fbbf24] outline-none select-none flex items-center justify-between transition-colors hover:text-white" style="list-style:none;">
                                    <span>شرح نظام ترحيل السعرات 💡</span>
                                    <span style="font-size:0.7rem;">▼</span>
                                </summary>
                                <div class="mt-3 leading-relaxed bg-black/50 p-3 rounded-lg border border-white/5">
                                    <p class="text-[11px] mb-2 text-white border-b border-white/10 pb-2"><b class="text-[#fbbf24]">ملاحظة هامة:</b> هذا النظام يعمل بشكل أسبوعي فقط ويتجدد كل 7 أيام.</p>
                                    <div class="flex items-start gap-2 mb-2 mt-2">
                                        <span class="text-primary text-[14px]">✔️</span>
                                        <div><b class="text-white">عند التفعيل:</b> يحسب السعرات المتبقية أو الزائدة من الأيام الماضية في الأسبوع، ويضيف <b>فقط التعديل المخصص لليوم</b> على هدفك الأصلي، ليعطيك التوتال النهائي وتوصل لهدفك الأسبوعي بمرونة.</div>
                                    </div>
                                    <div class="flex items-start gap-2">
                                        <span class="text-danger text-[14px]">❌</span>
                                        <div><b class="text-white">عند التعطيل:</b> كل يوم بيبدأ منفصل تماماً بناءً على سعراتك الأصلية فقط وبدون أي ترحيل للأيام السابقة (نظام التزام صارم).</div>
                                    </div>
                                </div>
                            </details>
                        </div>
                        <button onclick="render();" class="btn-primary mt-2">حساب وتحديث الأرقام ↻</button>

                    </div>
                </div>

                ${bankNoteUI}

                ${hasData ? `
                <!-- ═══ BMI CARD ═══ -->
                <div class="glass-card mb-4" style="border-right: 3px solid ${bmiColor};">
                    <!-- Header -->
                    <div class="flex justify-between items-center mb-1">
                        <div class="card-title mb-0" style="color:${bmiColor}">📊 مؤشر كتلة الجسم (BMI)</div>
                        <div style="text-align:left;">
                            <div class="text-3xl font-bold" style="color:${bmiColor}; line-height:1;">${bmi.toFixed(1)}</div>
                            <div class="text-[10px] font-bold" style="color:${bmiColor};">${bmiLabel}</div>
                        </div>
                    </div>

                    <!-- Scale bar with floating needle label -->
                    <div style="direction:ltr; position:relative; margin: 18px 0 6px;">
                        <!-- Needle BMI label above -->
                        <div style="position:absolute; top:-18px; left:${bmiPct.toFixed(1)}%; transform:translateX(-50%);
                                    background:${bmiColor}; color:#000; font-size:0.6rem; font-weight:900;
                                    padding:1px 5px; border-radius:4px; white-space:nowrap; pointer-events:none;">
                            ${bmi.toFixed(1)}
                        </div>
                        <!-- Bar -->
                        <div style="height:20px; border-radius:10px; overflow:hidden;
                                    background: linear-gradient(to right,
                                      #ef4444 0%   38.5%,
                                      #fb923c 38.5% 57.7%,
                                      #4ade80 57.7% 82.7%,
                                      #fcd34d 82.7% 92.3%,
                                      #93c5fd 92.3% 100%);
                                    position:relative;">
                            <!-- Healthy zone outline -->
                            <div style="position:absolute; top:0; bottom:0; left:57.7%; width:25%;
                                        border:2.5px solid rgba(255,255,255,0.8); border-radius:8px; pointer-events:none;"></div>
                            <!-- Zone dividers -->
                            <div style="position:absolute; top:0; bottom:0; left:38.5%; width:2px; background:rgba(0,0,0,0.25);"></div>
                            <div style="position:absolute; top:0; bottom:0; left:57.7%; width:2px; background:rgba(0,0,0,0.25);"></div>
                            <div style="position:absolute; top:0; bottom:0; left:82.7%; width:2px; background:rgba(0,0,0,0.25);"></div>
                            <div style="position:absolute; top:0; bottom:0; left:92.3%; width:2px; background:rgba(0,0,0,0.25);"></div>
                            <!-- Needle -->
                            <div style="position:absolute; top:0; bottom:0; width:4px;
                                        background:rgba(255,255,255,0.95); border-radius:2px;
                                        left:${bmiPct.toFixed(1)}%; transform:translateX(-50%);
                                        box-shadow: 0 0 0 2px rgba(0,0,0,0.35), 0 0 10px ${bmiColor};"></div>
                        </div>
                        <!-- Zone boundary numbers below -->
                        <div style="position:relative; height:14px; margin-top:2px;">
                            <span style="position:absolute; left:0%;   font-size:0.6rem; color:#ef4444; transform:translateX(0);">40</span>
                            <span style="position:absolute; left:38.5%; font-size:0.6rem; color:#fb923c; transform:translateX(-50%);">30</span>
                            <span style="position:absolute; left:57.7%; font-size:0.6rem; color:#4ade80; transform:translateX(-50%);">25</span>
                            <span style="position:absolute; left:82.7%; font-size:0.6rem; color:#fcd34d; transform:translateX(-50%);">18.5</span>
                            <span style="position:absolute; left:92.3%; font-size:0.6rem; color:#93c5fd; transform:translateX(-50%);">16</span>
                            <span style="position:absolute; left:100%; font-size:0.6rem; color:#93c5fd; transform:translateX(-100%);">14</span>
                        </div>
                    </div>

                    <!-- Zone Legend chips -->
                    <div style="direction:ltr; display:flex; gap:4px; flex-wrap:wrap; margin:8px 0 12px;">
                        <span style="background:#ef4444; color:#fff; font-size:0.6rem; padding:2px 7px; border-radius:20px; font-weight:700;">سمنة &gt;30</span>
                        <span style="background:#fb923c; color:#fff; font-size:0.6rem; padding:2px 7px; border-radius:20px; font-weight:700;">زائد 25-30</span>
                        <span style="background:#4ade80; color:#000; font-size:0.6rem; padding:2px 7px; border-radius:20px; font-weight:700;">✓ طبيعي 18.5-25</span>
                        <span style="background:#fcd34d; color:#000; font-size:0.6rem; padding:2px 7px; border-radius:20px; font-weight:700;">نحيف 16-18.5</span>
                        <span style="background:#93c5fd; color:#000; font-size:0.6rem; padding:2px 7px; border-radius:20px; font-weight:700;">نحافة شديدة &lt;16</span>
                    </div>

                    <!-- Stats row -->
                    <div class="grid-3 text-center" style="gap:0.5rem;">
                        <div class="secondary-card p-2">
                            <div class="text-[9px] text-dim">الحد الأدنى (WHO)</div>
                            <div class="font-bold text-sm">${idealMinKg} <span class="text-[9px] text-dim">كج</span></div>
                        </div>
                        <div class="secondary-card p-2" style="border:1px solid ${bmiColor};">
                            <div class="text-[9px] text-dim">المثالي (Devine)</div>
                            <div class="font-bold text-sm" style="color:${bmiColor}">${targetW.toFixed(1)} <span class="text-[9px]">كج</span></div>
                        </div>
                        <div class="secondary-card p-2">
                            <div class="text-[9px] text-dim">الحد الأعلى (WHO)</div>
                            <div class="font-bold text-sm">${idealMaxKg} <span class="text-[9px] text-dim">كج</span></div>
                        </div>
                    </div>

                    <div class="mt-3 p-2 rounded-xl text-center" style="background:rgba(255,255,255,0.04);">
                        <div class="text-[11px] font-bold" style="color:${bmiColor}">${weightMsg}</div>
                        ${bfNote ? `<div class="text-[9px] text-dim mt-1">${bfNote}</div>` : ""}
                    </div>
                </div>
                ` : `
                <div class="glass-card mb-4 text-center border-t-2 border-danger shadow-[0_0_15px_rgba(239,68,68,0.2)]">
                    <div class="text-[35px] mb-2">⚠️</div>
                    <div class="text-[14px] text-white font-bold mb-2">بياناتك غير مكتملة</div>
                    <div class="text-[11px] text-dim mb-2">يرجى كتابة الوزن والطول والعمر في قسم (الإعدادات) بالأعلى، ثم اضغط على <b>حساب وتحديث الأرقام</b> لحساب مؤشر كتلة الجسم الخاص بك بدقة.</div>
                </div>
                `}

                <div class="glass-card mb-4 cursor-pointer hover:bg-white/5 transition-all" onclick="router.navigate('drinks')" style="border:1px solid rgba(56,189,248,0.3); background:linear-gradient(145deg,rgba(56,189,248,0.08),rgba(0,0,0,0.5));">
                    <div class="flex items-center justify-between p-1">
                        <div class="flex items-center gap-3">
                            <div style="width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#0ea5e9,#38bdf8);display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 0 15px rgba(56,189,248,0.4);">💧</div>
                            <div class="text-right">
                                <div class="font-bold text-[#38bdf8] text-[13px]">تتبع السوائل والماء</div>
                                <div class="text-[9px] text-dim">اضغط هنا لإدارة كوب الماء والمشروبات</div>
                            </div>
                        </div>
                        <div style="background:linear-gradient(135deg,rgba(56,189,248,0.2),rgba(0,0,0,0.4));border:1px solid rgba(56,189,248,0.4);border-radius:12px;padding:6px 12px;text-align:center;">
                            <div class="text-[16px] font-black text-[#38bdf8]">${state.daily.waterConsumed.toFixed(1)}L</div>
                            <div class="text-[8px] text-dim">من ${state.user.waterTarget || 3}L</div>
                        </div>
                    </div>
                </div>

                <div id="fasting-container">${this.fastingCard()}</div>

            </div>
        `;
  },

  ring(label, val, target, color) {
    // Kept for backwards compatibility if needed
    return "";
  },

  fastingCard() {
    const isF = state.fasting.isFasting;
    const isCountdown = state.fasting.mode === "countdown";
    if (isF) {
      return `
                <div class="glass-card mb-4 text-center border-t-2 border-[#fbbf24] shadow-[0_0_20px_rgba(251,191,36,0.15)] relative overflow-hidden">
                    <div class="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-[#fbbf24]/5 to-transparent pointer-events-none"></div>
                    <div class="card-title text-[#fbbf24] justify-center mb-1 flex items-center gap-2">
                        <span class="animate-pulse">⏳</span> ${isCountdown ? "صيام عكسي (تنازلي)" : "صيام مفتوح (تصاعدي)"}
                    </div>
                    <div class="text-[40px] font-bold font-mono py-2 tracking-wider" id="fast-timer" style="text-shadow: 0 0 15px rgba(251,191,36,0.5);">00:00:00</div>
                    ${isCountdown ? `<div class="progress-container mb-3 bg-black/40 h-3 rounded-full overflow-hidden border border-white/10"><div class="progress-bar h-full transition-all duration-1000 ease-linear" id="fast-progress" style="background:linear-gradient(90deg, #fbbf24, #f59e0b); box-shadow: 0 0 10px rgba(251,191,36,0.5);"></div></div>` : ''}
                    <button onclick="logic.stopFasting()" class="w-full mt-2 py-3 rounded-xl font-bold bg-danger/20 text-danger border border-danger/50 hover:bg-danger/30 transition-colors shadow-[0_0_15px_rgba(239,68,68,0.2)]">⏹ إنهاء الصيام الآن</button>
                    ${state.fasting.lastDuration ? `<div class="text-[10px] text-dim mt-3 bg-black/30 p-2 rounded-lg inline-block border border-white/5">آخر صيام استمر: <span class="text-[#fbbf24] font-bold">${state.fasting.lastDuration}</span></div>` : ""}
                </div>
            `;
    } else {
      return `
                <div class="glass-card mb-4 text-center relative overflow-hidden">
                    <div class="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#fbbf24] to-transparent opacity-50"></div>
                    <div class="card-title text-[#fbbf24] justify-center mb-4 text-lg">⏳ نظام الصيام المتقطع</div>
                    
                    <div class="grid-2 gap-3 mb-4">
                        <div class="bg-black/30 p-3 rounded-xl border border-white/5 hover:border-[#fbbf24]/50 transition-colors cursor-pointer group" onclick="logic.startFasting(0, 'open')">
                            <div class="text-3xl mb-1 group-hover:scale-110 transition-transform">⏱️</div>
                            <div class="text-sm font-bold text-white mb-1">نظام مفتوح</div>
                            <div class="text-[9px] text-dim">يبدأ العد التصاعدي فوراً</div>
                        </div>
                        <!-- Countdown Mode -->
                        <div class="bg-black/30 p-3 rounded-xl border border-white/5 flex flex-col justify-between items-center relative overflow-hidden">
                            <div class="absolute inset-0 bg-gradient-to-br from-[#fbbf24]/5 to-transparent pointer-events-none"></div>
                            <div class="text-3xl mb-1 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]">🎯</div>
                            <div class="text-sm font-bold text-white mb-1">نظام الهدف</div>
                            <div class="text-[9px] text-dim mb-3">تحديد ساعات للعد التنازلي</div>
                            
                            <div class="w-full flex flex-col gap-2 mt-auto">
                                <input type="number" id="fast-custom-h" placeholder="اكتب عدد الساعات (مثال: 16)" class="w-full text-center font-bold bg-black/60 text-white border border-white/10 rounded-lg py-2 outline-none text-xs focus:border-[#fbbf24]/50 transition-colors shadow-inner placeholder-white/30">
                                <button onclick="const val=parseFloat(document.getElementById('fast-custom-h').value); if(!isNaN(val) && val>0) logic.startFasting(val, 'countdown'); else alert('يرجى إدخال عدد الساعات أولاً');" class="w-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] text-black py-2 rounded-lg text-[11px] font-extrabold shadow-[0_0_15px_rgba(251,191,36,0.4)] hover:opacity-90 hover:scale-[1.02] transition-all">بدء العد التنازلي</button>
                            </div>
                        </div>
                    </div>

                    ${state.fasting.lastDuration ? `<div class="text-[10px] text-dim mt-4 inline-block bg-black/40 px-4 py-2 rounded-full border border-white/5 shadow-inner">🏆 آخر صيام لك كان: <span class="text-white font-bold ml-1">${state.fasting.lastDuration}</span></div>` : ""}
                </div>
            `;
    }
  },

  dailyPlan() {
    const calData = getCaloriesDetails(
      state.user.currentWeight,
      state.user.height,
      state.user.age,
      state.user.activityLevel,
      state.user.gender,
    );
    const target =
      state.user.goal === "cut"
        ? calData.cut
        : state.user.goal === "bulk"
          ? calData.bulk
          : calData.maintenance;

    // ===== علم الماكروز (بناءً على معايير ISSN و ACSM) =====
    const w = state.user.currentWeight || 70;
    const goal = state.user.goal || "cut";

    // ===== MACROS - ISSN/ACSM Evidence-Based =====
    // البروتين: حسب الوزن والهدف
    const protPerKg = goal === "cut" ? 2.2 : goal === "bulk" ? 1.8 : 2.0;
    let totalProt = Math.round(w * protPerKg);
    // حد البروتين: لا يتجاوز 40% من السعرات
    if (totalProt * 4 > target * 0.40) totalProt = Math.round((target * 0.40) / 4);

    // الدهون: 25% من إجمالي السعرات
    const totalFats = Math.round((target * 0.25) / 9);

    // الكارب: ما يتبقى بعد البروتين والدهون
    const totalCarbs = Math.max(0, Math.round((target - totalProt * 4 - totalFats * 9) / 4));

    // ألياف: 14g لكل 1000 سعرة (توصية WHO/DRI)
    const totalFiber = Math.round((target / 1000) * 14);

    // توزيع الوجبات - نسب البروتين والكارب والدهون والألياف
    // ppct = نسبة البروتين | cpct = نسبة الكارب | fpct = نسبة الدهون
    // المجموع لكل عمود = 1.0
    const meals = [
      { id: "breakfast", name: "🍳 الفطور", pct: 0.25, ppct: 0.20, cpct: 0.25, fpct: 0.30 },
      { id: "lunch", name: "🥘 الغداء", pct: 0.35, ppct: 0.40, cpct: 0.35, fpct: 0.30 },
      { id: "dinner", name: "🥗 العشاء", pct: 0.25, ppct: 0.30, cpct: 0.25, fpct: 0.25 },
      { id: "snacks", name: "🥜 سناك", pct: 0.15, ppct: 0.10, cpct: 0.15, fpct: 0.15 },
    ];
    // تحقق: مجموع ppct=1.0 | cpct=1.0 | fpct=1.0

    const hasData = state.user.height && state.user.currentWeight && state.user.age;

    if (!hasData) {
      return `
            <div class="p-4 pb-32">
                <div class="text-xl font-bold mb-4">🍽️ يوميات التغذية</div>
                <div class="glass-card mb-4 text-center border-t-2 border-danger shadow-[0_0_15px_rgba(239,68,68,0.2)]">
                    <div class="text-[35px] mb-2">⚠️</div>
                    <div class="text-[14px] text-white font-bold mb-2">بياناتك غير مكتملة</div>
                    <div class="text-[11px] text-dim mb-2">الرجاء الذهاب إلى (الرئيسية) وتعبئة إعداداتك (الوزن، الطول، العمر) لكي يتمكن البرنامج من حساب حصصك وموازنة وجباتك بدقة!</div>
                </div>
            </div>`;
    }

    return `
            <div class="p-4 pb-32">
                <div style="display:flex; align-items:center; gap:12px; margin-bottom:6px;">
                  <div style="width:40px;height:40px;border-radius:14px;background:linear-gradient(135deg,#7c3aed,#a78bfa);display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 0 20px rgba(124,58,237,0.3);">🍽️</div>
                  <div>
                    <div style="font-size:17px; font-weight:900; color:white;">الموازنة الذكية للوجبات</div>
                    <div style="font-size:9px; color:rgba(255,255,255,0.4);">${totalProt}g بروتين · ${totalCarbs}g كارب · ${totalFats}g دهون · ${totalFiber}g ألياف</div>
                  </div>
                </div>
                <div class="glass-card mb-3" style="border:1px solid rgba(124,58,237,0.25); background:linear-gradient(145deg,rgba(124,58,237,0.08),rgba(0,0,0,0.5));">
                    <div style="font-size:12px; font-weight:800; color:#a78bfa; margin-bottom:8px; display:flex; align-items:center; gap:6px;">🤖 <span>مساعد التغذية الذكي</span></div>
                    <div class="grid-2 gap-2">
                        <button onclick="logic.askGymAI('اعمل لي خطة اكل اليوم كاملة موزعة على فطار وغداء وعشاء وسناك حسب سعراتي وماكروز اليوم.')" class="btn-primary text-[10px] py-2" style="font-size:10px; border-radius:10px;">📋 خطة أكل اليوم</button>
                        <button onclick="logic.askGymAI('حلل اكلي اليوم واعطيني تعديلات علمية للوصول لهدفي بدون تجويع.')" class="btn-secondary text-[10px] py-2" style="font-size:10px; border-radius:10px; border:1px solid rgba(124,58,237,0.3);">📊 تحليل أكلي</button>
                    </div>
                </div>
                <div class="glass-card mb-3">
                    <div style="font-size:12px; font-weight:800; color:#a78bfa; margin-bottom:8px;">📊 Nutrition Analytics</div>
                    <div style="height:170px; margin-bottom:10px;"><canvas id="macroSplitChart"></canvas></div>
                    <div style="height:170px;"><canvas id="mealCaloriesChart"></canvas></div>
                </div>
                ${meals
        .map((m) => {
          const logs = state.daily.foodLogs.filter(
            (l) =>
              l.mealType === m.id ||
              (m.id === "snacks" && !l.mealType),
          );
          const totalCals = Math.round(
            logs.reduce((s, l) => s + l.calories, 0),
          );

          const mTargetCals = Math.round(target * m.pct);
          const tP = Math.round(totalProt * m.ppct);
          const tF = Math.round(totalFats * m.fpct);
          const tC = Math.round(totalCarbs * m.cpct);
          const tFib = Math.round(totalFiber * m.pct);

          const cP = Math.round(logs.reduce((s, l) => s + (l.p || 0), 0));
          const cC = Math.round(logs.reduce((s, l) => s + (l.c || 0), 0));
          const cF = Math.round(logs.reduce((s, l) => s + (l.f || 0), 0));
          const cFib = Math.round(logs.reduce((s, l) => s + (l.fib || 0), 0));

          const pPct = tP > 0 ? Math.min(100, Math.round((cP / tP) * 100)) : 0;
          const cPct = tC > 0 ? Math.min(100, Math.round((cC / tC) * 100)) : 0;
          const fPct = tF > 0 ? Math.min(100, Math.round((cF / tF) * 100)) : 0;
          const fibPct = tFib > 0 ? Math.min(100, Math.round((cFib / tFib) * 100)) : 0;
          const calPct = mTargetCals > 0 ? Math.min(100, Math.round((totalCals / mTargetCals) * 100)) : 0;

          return `
                        <div class="glass-card mb-3">
                            <div class="flex justify-between items-center mb-2">
                                <div class="text-sm font-bold text-primary">${m.name}</div>
                                <div class="text-[10px] text-primary">${totalCals} / ${mTargetCals} سعرة</div>
                            </div>
                            <div class="progress-container mb-3" style="height:4px;">
                                <div class="progress-bar" style="width:${calPct}%; transition:width 0.4s;"></div>
                            </div>
                            
                            <div class="grid-4 gap-1.5 mb-3 pb-3 border-b border-white/5">
                                <div class="text-center p-1.5 rounded-lg" style="background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.2);">
                                    <div class="text-[8px] text-danger font-bold mb-0.5">🥩 بروتين</div>
                                    <div class="text-[11px] font-bold ${cP > tP ? "text-danger" : "text-white"}">${cP}g</div>
                                    <div class="text-[8px] text-dim">/ ${tP}g</div>
                                    <div style="height:2px; background:rgba(239,68,68,0.15); border-radius:99px; margin-top:3px;"><div style="width:${Math.min(100, (cP / Math.max(1, tP)) * 100)}%; height:100%; background:#ef4444; border-radius:99px;"></div></div>
                                </div>
                                <div class="text-center p-1.5 rounded-lg" style="background:rgba(251,191,36,0.1); border:1px solid rgba(251,191,36,0.2);">
                                    <div class="text-[8px] text-[#fbbf24] font-bold mb-0.5">🍚 كارب</div>
                                    <div class="text-[11px] font-bold ${cC > tC ? "text-[#fbbf24]" : "text-white"}">${cC}g</div>
                                    <div class="text-[8px] text-dim">/ ${tC}g</div>
                                    <div style="height:2px; background:rgba(251,191,36,0.15); border-radius:99px; margin-top:3px;"><div style="width:${Math.min(100, (cC / Math.max(1, tC)) * 100)}%; height:100%; background:#fbbf24; border-radius:99px;"></div></div>
                                </div>
                                <div class="text-center p-1.5 rounded-lg" style="background:rgba(248,113,113,0.1); border:1px solid rgba(248,113,113,0.2);">
                                    <div class="text-[8px] text-[#f87171] font-bold mb-0.5">🥑 دهون</div>
                                    <div class="text-[11px] font-bold ${cF > tF ? "text-[#f87171]" : "text-white"}">${cF}g</div>
                                    <div class="text-[8px] text-dim">/ ${tF}g</div>
                                    <div style="height:2px; background:rgba(248,113,113,0.15); border-radius:99px; margin-top:3px;"><div style="width:${Math.min(100, (cF / Math.max(1, tF)) * 100)}%; height:100%; background:#f87171; border-radius:99px;"></div></div>
                                </div>
                                <div class="text-center p-1.5 rounded-lg" style="background:rgba(52,211,153,0.1); border:1px solid rgba(52,211,153,0.2);">
                                    <div class="text-[8px] text-[#34d399] font-bold mb-0.5">🥦 ألياف</div>
                                    <div class="text-[11px] font-bold ${cFib > tFib ? "text-[#34d399]" : "text-white"}">${cFib}g</div>
                                    <div class="text-[8px] text-dim">/ ${tFib}g</div>
                                    <div style="height:2px; background:rgba(52,211,153,0.15); border-radius:99px; margin-top:3px;"><div style="width:${Math.min(100, (cFib / Math.max(1, tFib)) * 100)}%; height:100%; background:#34d399; border-radius:99px;"></div></div>
                                </div>
                            </div>

                            <div class="flex flex-col gap-1">
                                ${logs.map((l) => `<div class="secondary-card p-2 flex flex-col gap-1 text-[10px]">
                                    <div class="flex justify-between items-center">
                                        <span class="truncate pr-1 font-bold text-white">${l.name} <span class="text-[9px] text-white/50 font-normal">(${l.weight}g)</span></span>
                                        <div class="flex items-center">
                                            <b class="text-primary-light">${Math.round(l.calories)} 🔥</b>
                                            <button onclick="logic.deleteFoodLog(${state.daily.foodLogs.indexOf(l)})" style="color:var(--danger); border:none; background:none; cursor:pointer; padding-right:8px; font-size:12px;" title="حذف">✕</button>
                                        </div>
                                    </div>
                                    <div class="flex gap-3 text-[9px] text-white/60">
                                        <span>🥩 ${Math.round(l.p || 0)}g</span>
                                        <span>🍚 ${Math.round(l.c || 0)}g</span>
                                        <span>🥑 ${Math.round(l.f || 0)}g</span>
                                        <span>🥦 ${Math.round(l.fib || 0)}g</span>
                                    </div>
                                </div>`,
              )
              .join("")}
                            </div>
                            <button onclick="state.currentMealType = '${m.id}'; router.navigate('food')" class="btn-secondary w-full py-2 mt-2 text-[10px] border-primary-dim">+ أضف وجبة</button>
                        </div>
                    `;
        })
        .join("")}
            </div>
        `;
  },

  workout() {
    const library = window.GMEngine ? window.GMEngine.getExerciseLibrary() : [];
    const workoutFilters = {
      query: state.workoutSearch || "",
      muscle: state.workoutFilterMuscle || "all",
      place: state.workoutFilterPlace || "all",
      equipment: state.workoutFilterEquipment || "all",
      difficulty: state.workoutFilterDifficulty || "all",
    };
    const filteredLibrary = window.GMEngine ? window.GMEngine.filterExercises(library, workoutFilters) : library;
    const byMuscleSections = window.GMEngine ? window.GMEngine.getMuscleSections(filteredLibrary) : [];
    const favoriteSet = new Set(state.workouts?.favorites || []);
    const planItems = (state.workouts?.myPlan || [])
      .map((p) => ({ plan: p, ex: window.GMEngine ? window.GMEngine.getExerciseById(p.exerciseId) : null }))
      .filter((x) => x.ex);
    const todayMuscle = state.workoutTodayMuscle || "chest";
    const todayPlace = state.workoutTodayPlace || "all";
    const todayLevel = state.workoutTodayLevel || "beginner";
    const todayLabel = window.GMEngine?.MUSCLE_LABELS?.[todayMuscle] || todayMuscle;
    const todayPlanItems = planItems.filter(({ ex }) => ex.primaryMuscle === todayMuscle);
    const activeSession = state.workouts?.activeSession;
    const analytics = window.GMEngine ? window.GMEngine.getDashboardAnalytics(state) : { weeklyCount: 0, weeklyVolume: 0, adherence: 0, avgDuration: 0 };
    const heatEntries = Object.entries(state.workouts?.heatmap || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
    state.currentWorkoutTab = state.currentWorkoutTab || "plan";
    const tab = state.currentWorkoutTab;
    const weeklyMuscleVolume = window.GMEngine ? window.GMEngine.getWeeklyMuscleVolume(state).slice(0, 8) : [];
    const recentSessions = (state.workouts?.sessions || []).slice(0, 8);

    const tabButtons = `
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:10px;">
        <div style="width:40px;height:40px;border-radius:14px;background:linear-gradient(135deg,#ef4444,#f59e0b);display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 0 20px rgba(239,68,68,0.3);">💪</div>
        <div>
          <div style="font-size:17px; font-weight:900; color:white;">التمارين والجيم</div>
          <div style="font-size:9px; color:rgba(255,255,255,0.4);">عضلة اليوم: ${todayLabel} · ${todayPlace === 'gym' ? 'جيم' : todayPlace === 'home' ? 'بيت' : 'بيت + جيم'}</div>
        </div>
      </div>
      <div class="category-tabs no-scrollbar mb-3" style="gap:4px;">
        ${[
          { id: "plan", label: "📋 الخطة" },
          { id: "suggest", label: "💡 المقترح" },
          { id: "library", label: "📚 المكتبة" },
          { id: "progress", label: "📈 التحليلات" },
          { id: "coach", label: "🤖 Gym AI" },
        ].map((t) => `<button onclick="logic.setWorkoutTab('${t.id}')" style="border-radius:10px; font-size:10px; padding:6px 10px; ${tab === t.id ? 'background:linear-gradient(135deg,#7c3aed,#a78bfa);color:white;box-shadow:0 0 12px rgba(124,58,237,0.3);border:none;' : 'background:rgba(255,255,255,0.05);color:rgba(255,255,255,0.5);border:1px solid rgba(255,255,255,0.08);'} font-weight:700;cursor:pointer;white-space:nowrap;font-family:Cairo,sans-serif;transition:all 0.2s;">${t.label}</button>`).join("")}
      </div>
    `;

    const planView = `
      <div class="glass-card p-3 mb-4">
        <div class="text-[11px] font-bold text-primary mb-2">🎯 عضلة اليوم</div>
        <div class="grid-3 gap-2 mb-2">
          <select onchange="logic.setWorkoutTodayMuscle(this.value)">
            ${Object.keys(window.GMEngine?.MUSCLE_LABELS || {}).map((m) => `<option value="${m}" ${todayMuscle === m ? "selected" : ""}>${window.GMEngine.MUSCLE_LABELS[m]}</option>`).join("")}
          </select>
          <select onchange="logic.setWorkoutTodayPlace(this.value)">
            <option value="all" ${todayPlace === "all" ? "selected" : ""}>بيت + جيم</option>
            <option value="gym" ${todayPlace === "gym" ? "selected" : ""}>جيم فقط</option>
            <option value="home" ${todayPlace === "home" ? "selected" : ""}>بيت فقط</option>
          </select>
          <select onchange="logic.setWorkoutTodayLevel(this.value)">
            <option value="beginner" ${todayLevel === "beginner" ? "selected" : ""}>مبتدئ</option>
            <option value="intermediate" ${todayLevel === "intermediate" ? "selected" : ""}>متوسط</option>
            <option value="advanced" ${todayLevel === "advanced" ? "selected" : ""}>متقدم</option>
          </select>
        </div>
        <div class="grid-2 gap-2 mb-2">
          <button onclick="logic.applySuggestedPlan()" class="btn-secondary text-[10px] py-2">💡 المقترح الذكي (${todayLabel})</button>
          <button onclick="logic.askGymAI('ابني لي خطة تمرين كاملة لعضلة ${todayLabel} بمستوى علمي بناءً على المتاح ${todayPlace}')" class="btn-primary text-[10px] py-2">🤖 AI يبني الخطة</button>
        </div>
        <button onclick="logic.clearWorkoutPlan()" class="btn-secondary text-[10px] py-2 mb-2">🧹 تفريغ خطتي</button>
        <div class="text-[10px] text-dim mb-2">المقترح يعطي عدد تمارين مناسب حسب المستوى: مبتدئ/متوسط/متقدم.</div>

        <div class="text-[10px] text-dim">${activeSession ? `الجلسة الحالية: ${activeSession.name}` : `لا توجد جلسة نشطة • عضلة اليوم: ${todayLabel}`}</div>
      </div>
      <div class="glass-card p-3 mb-4">
        <div class="text-sm font-bold mb-2">🎯 خطتي التدريبية (${todayLabel})</div>
        ${(todayPlanItems.length ? todayPlanItems : planItems).length ? (todayPlanItems.length ? todayPlanItems : planItems).map(({ plan, ex }) => {
          const suggest = window.GMEngine ? window.GMEngine.computeSuggestedLoad(state, ex.id) : null;
          const muscleLabel = window.GMEngine?.MUSCLE_LABELS?.[ex.primaryMuscle] || ex.primaryMuscle || '';
          return `<div class="ex-card plan-ex-card p-3 mb-3" style="border-right:3px solid var(--primary); direction:rtl;">
            <div class="flex justify-between items-start mb-2">
              <div style="flex:1; min-width:0;">
                <div class="text-[13px] font-bold text-primary mb-1" style="word-break:break-word;">${ex.name}</div>
                <div class="flex flex-wrap gap-2 text-[9px]" style="direction:rtl;">
                  <span class="bg-primary/20 text-primary px-2 py-0.5 rounded-full font-bold">${plan.targetSets} جولة</span>
                  <span class="bg-white/10 text-white px-2 py-0.5 rounded-full">${plan.targetReps} تكرار</span>
                  ${muscleLabel ? `<span class="bg-white/5 text-dim px-2 py-0.5 rounded-full">${muscleLabel}</span>` : ''}
                  ${suggest ? `<span class="bg-green-900/40 text-green-400 px-2 py-0.5 rounded-full font-bold">⚡ ${suggest.suggestedWeight}kg مقترح</span>` : ''}
                </div>
              </div>
              <div class="flex flex-col gap-1 mr-2" style="flex-shrink:0;">
                ${ex.video ? `<button onclick="window.open('${ex.video}','_blank')" class="btn-secondary text-[9px] px-2 py-1 w-auto" style="white-space:nowrap;">▶ فيديو</button>` : ''}
                <button onclick="window.open('${window.GMEngine?.getMuscleGuideLink ? window.GMEngine.getMuscleGuideLink(ex.primaryMuscle) : '#'}','_blank')" class="btn-secondary text-[9px] px-2 py-1 w-auto" style="white-space:nowrap;">🧠 دليل</button>
              </div>
            </div>
            <div class="text-[9px] text-dim mb-2">📝 سجّل الوزن لكل جولة (كجم):</div>
            <div class="grid-3 gap-2">
              ${[0,1,2].map(i => `
                <div class="flex flex-col items-center gap-1">
                  <div class="text-[8px] text-dim">جولة ${i + 1}</div>
                  <input type="number" onchange="logic.saveWorkoutSet('${ex.id}', ${i})" id="w_${ex.id}_${i}_w"
                    class="p-2 text-[11px] text-center font-bold" style="border-radius:10px; min-width:0;"
                    placeholder="كجم">
                </div>`).join('')}
            </div>
          </div>`;
        }).join('') : `<div class="text-center py-6 text-dim text-[11px]">💡 لا يوجد تمارين لهذه العضلة في خطتك.<br>استخدم زر <b class="text-primary">المقترح الذكي</b> أو أضف من المكتبة.</div>`}
      </div>
    `;

    const libraryView = `
      <div class="glass-card p-3 mb-4">
        <div class="text-sm font-bold mb-2">📚 مكتبة التمارين (${library.length})</div>
        <input type="text" class="mb-2" value="${state.workoutSearch || ""}" oninput="state.workoutSearch=this.value; render();" placeholder="ابحث عن تمرين...">
        <div class="grid-4 gap-2 mb-2">
          <select onchange="state.workoutFilterMuscle=this.value; render();" class="text-[10px]">
            <option value="all" ${workoutFilters.muscle === "all" ? "selected" : ""}>كل العضلات</option>
            ${Object.keys(window.GMEngine?.MUSCLE_LABELS || {}).map((m) => `<option value="${m}" ${workoutFilters.muscle === m ? "selected" : ""}>${window.GMEngine.MUSCLE_LABELS[m]}</option>`).join("")}
          </select>
          <select onchange="state.workoutFilterPlace=this.value; render();" class="text-[10px]">
            <option value="all" ${workoutFilters.place === "all" ? "selected" : ""}>بيت + جيم</option>
            <option value="home" ${workoutFilters.place === "home" ? "selected" : ""}>تمارين البيت</option>
            <option value="gym" ${workoutFilters.place === "gym" ? "selected" : ""}>تمارين الجيم</option>
          </select>
          <select onchange="state.workoutFilterEquipment=this.value; render();" class="text-[10px]">
            <option value="all" ${workoutFilters.equipment === "all" ? "selected" : ""}>كل المعدات</option>
            ${["bodyweight","dumbbells","barbell","cable","machine","mixed"].map((e) => `<option value="${e}" ${workoutFilters.equipment === e ? "selected" : ""}>${e}</option>`).join("")}
          </select>
          <select onchange="state.workoutFilterDifficulty=this.value; render();" class="text-[10px]">
            <option value="all" ${workoutFilters.difficulty === "all" ? "selected" : ""}>كل المستويات</option>
            ${["beginner","intermediate","advanced"].map((d) => `<option value="${d}" ${workoutFilters.difficulty === d ? "selected" : ""}>${d}</option>`).join("")}
          </select>
        </div>
        <div class="flex flex-col gap-3" style="max-height:420px;overflow:auto;">
          ${byMuscleSections.map((section) => `
            <div class="secondary-card p-2">
              <div class="text-[11px] font-bold text-primary mb-1">🧩 ${section.label} (${section.items.length})</div>
              ${section.items.map((ex) => `<div class="flex justify-between items-center gap-2 p-1 border-b border-white/5">
                <div>
                  <div class="text-[10px] font-bold">${ex.name}</div>
                  <div class="text-[8px] text-dim">${ex.place === "home" ? "🏠 بيت" : "🏋️ جيم"} • ${ex.equipment} • ${ex.difficulty}</div>
                </div>
                <div class="flex gap-1">
                  <button onclick="logic.toggleWorkoutFavorite('${ex.id}')" class="btn-secondary text-[9px] w-auto px-2 py-1">${favoriteSet.has(ex.id) ? "★" : "☆"}</button>
                  <button onclick="logic.addExerciseToPlan('${ex.id}')" class="btn-primary text-[9px] w-auto px-2 py-1">+ خطة</button>
                </div>
              </div>`).join("")}
            </div>
          `).join("")}
        </div>
      </div>
    `;

    const suggestRows = Object.keys(window.GMEngine?.MUSCLE_LABELS || {}).map((m) => {
      const c = window.GMEngine?.LEVEL_MUSCLE_COUNTS?.[todayLevel]?.[m] || 3;
      const label = window.GMEngine.MUSCLE_LABELS[m];
      return `<div class="secondary-card p-2 mb-1 flex justify-between items-center text-[10px]">
        <span>${label}</span>
        <div class="flex gap-1 items-center">
          <span class="text-primary font-bold">${c} تمارين</span>
          <button class="btn-secondary text-[9px] w-auto px-2 py-1" onclick="logic.applySuggestedForMuscle('${m}')">اقتراح / تبديل 🔄</button>
        </div>
      </div>`;
    }).join("");

    const suggestView = `
      <div class="glass-card p-3 mb-3">
        <div class="text-sm font-bold mb-1">💡 نظام المقترح</div>
        <div class="text-[10px] text-dim mb-2">اختار المستوى والمكان، ثم طبّق المقترح لكل عضلة مباشرة.</div>
        <div class="grid-3 gap-2 mb-2">
          <select onchange="logic.setWorkoutTodayLevel(this.value)">
            <option value="beginner" ${todayLevel === "beginner" ? "selected" : ""}>مبتدئ</option>
            <option value="intermediate" ${todayLevel === "intermediate" ? "selected" : ""}>متوسط</option>
            <option value="advanced" ${todayLevel === "advanced" ? "selected" : ""}>متقدم</option>
          </select>
          <select onchange="logic.setWorkoutTodayPlace(this.value)">
            <option value="all" ${todayPlace === "all" ? "selected" : ""}>بيت + جيم</option>
            <option value="gym" ${todayPlace === "gym" ? "selected" : ""}>جيم</option>
            <option value="home" ${todayPlace === "home" ? "selected" : ""}>بيت</option>
          </select>
          <button class="btn-primary text-[10px] py-2" onclick="logic.applySuggestedPlan()">تطبيق لعضلة اليوم</button>
        </div>
      </div>
      <div class="glass-card p-3">${suggestRows}</div>
    `;

    const progressView = `
      <div class="glass-card p-3 mb-3">
        <div class="grid-2 gap-2 text-[10px]">
          <div>📅 جلسات الأسبوع: <b>${analytics.weeklyCount}</b></div>
          <div>🏋️ Weekly Volume: <b>${analytics.weeklyVolume}</b></div>
          <div>✅ الالتزام: <b>${analytics.adherence}%</b></div>
          <div>⏱️ متوسط الجلسة: <b>${analytics.avgDuration} د</b></div>
        </div>
      </div>
      <div class="glass-card p-3 mb-3">
        <div class="text-sm font-bold mb-2">🧠 إجهاد العضلات</div>
        <div class="muscle-heatmap">
          ${heatEntries.map(([name, val]) => `<div class="muscle-block" style="background:rgba(239,68,68,${Math.min(0.85, (val / 140) + 0.12)});color:white;">${name}<br>${Math.round(val)}%</div>`).join("")}
        </div>
      </div>
      <div class="glass-card p-3 mb-3">
        <div class="text-sm font-bold mb-2">📊 Weekly Volume لكل عضلة</div>
        <div style="height:190px; margin-bottom:10px;"><canvas id="muscleVolumeChart"></canvas></div>
        ${weeklyMuscleVolume.length ? weeklyMuscleVolume.map(([m, v]) => `<div class="secondary-card p-2 mb-1 flex justify-between"><span>${m}</span><b>${Math.round(v)}</b></div>`).join("") : '<div class="text-[10px] text-dim">لا توجد بيانات كافية بعد.</div>'}
      </div>
      <div class="glass-card p-3 mb-3">
        <div class="text-sm font-bold mb-2">🗓️ التحليل الشهري</div>
        <div style="height:190px; margin-bottom:10px;"><canvas id="monthlyVolumeChart"></canvas></div>
        ${(window.GMEngine?.getPeriodWorkoutSummary ? window.GMEngine.getPeriodWorkoutSummary(state, 30).byMuscle.slice(0, 8) : []).map(([m, v]) => `<div class="secondary-card p-2 mb-1 flex justify-between text-[10px]"><span>${m}</span><b>${Math.round(v)}</b></div>`).join("") || '<div class="text-[10px] text-dim">لا توجد بيانات شهرية كافية بعد.</div>'}
      </div>
      <div class="glass-card p-3">
        <div class="text-sm font-bold mb-2">🗂️ آخر الجلسات</div>
        <div style="height:190px; margin-bottom:10px;"><canvas id="sessionDurationChart"></canvas></div>
        ${recentSessions.length ? recentSessions.map((s) => `<div class="secondary-card p-2 mb-1 flex justify-between text-[10px]"><span>${s.name}</span><span>${s.durationMin}د • ${Math.round(s.tonnage || 0)}kg</span></div>`).join("") : '<div class="text-[10px] text-dim">لا توجد جلسات محفوظة.</div>'}
      </div>
      <div class="glass-card p-3">
        <div class="text-sm font-bold mb-2">📁 ملفات التحليل</div>
        <div class="grid-2 gap-2">
          <button onclick="logic.downloadWorkoutReport('weekly')" class="btn-secondary text-[10px] py-2">تنزيل تقرير أسبوعي</button>
          <button onclick="logic.downloadWorkoutReport('monthly')" class="btn-primary text-[10px] py-2">تنزيل تقرير شهري</button>
        </div>
      </div>
    `;

    const coachView = `
      <div class="glass-card p-3 mb-3">
        <div class="text-sm font-bold mb-2">🤖 Gym AI Coach</div>
        <div class="text-[10px] text-dim mb-2">المساعد مرتبط بخطتك، الأداء، العضلات المجهدة، والالتزام الأسبوعي.</div>
        <div class="grid-2 gap-2">
          <button onclick="logic.askGymAI('اعمل لي تمرين اليوم بناء على خطتي الحالية واجهادي العضلي مع sets/reps/RPE/rest بشكل علمي.')" class="btn-primary text-[10px] py-2">تمرين اليوم</button>
          <button onclick="logic.askGymAI('حلل أدائي الأسبوعي واعطيني تعديل علمي للخطة القادمة مع progressive overload.')" class="btn-secondary text-[10px] py-2">تحليل الخطة</button>
          <button onclick="logic.askGymAI('عندي إجهاد عضلي مرتفع، اعطيني recovery day او deload day مناسب.')" class="btn-secondary text-[10px] py-2">Recovery/Deload</button>
          <button onclick="logic.askGymAI('اعطيني بدائل للتمارين لو المعدات غير متوفرة في الجيم.')" class="btn-secondary text-[10px] py-2">بدائل المعدات</button>
        </div>
        <button onclick="router.navigate('ai_coach')" class="btn-primary mt-3">فتح الشات الكامل</button>
      </div>
    `;

    return `
      <div class="p-4 pb-32">
        <div class="gym-hub-hero p-3 mb-2">
          <div class="text-xl font-bold mb-1">💪 GM Gym Hub</div>
          <div class="text-[10px] text-dim mb-2">منطقة متكاملة: خطة تمرين + سجل جلسات + تحليلات + AI Coach.</div>
          <div class="flex gap-1">
            <span class="glow-chip">Planner</span>
            <span class="glow-chip">Gym Log</span>
            <span class="glow-chip">Analytics</span>
            <span class="glow-chip">AI</span>
          </div>
        </div>
        ${tabButtons}
        ${tab === "plan" ? planView : ""}
        ${tab === "suggest" ? suggestView : ""}
        ${tab === "library" ? libraryView : ""}
        ${tab === "progress" ? progressView : ""}
        ${tab === "coach" ? coachView : ""}
      </div>
    `;
  },

  food() {
    return `
            <div class="p-4 pb-32">
                <div class="flex justify-between items-center mb-4 mt-2">
                    <div class="text-xl font-bold">🍽️ قاعدة الأطعمة والمكونات</div>
                    <div class="flex gap-2">
                        <button onclick="ui.showDeletedFoodsModal()" class="text-[10px] text-danger border border-danger/30 px-2 py-1 rounded shadow-lg bg-black/30" title="سلة المهملات">🗑️</button>
                        <button onclick="ui.showManualAdd()" class="text-[9px] text-primary border border-primary/30 px-3 py-1 rounded shadow-lg bg-black/30">إضافة صنف يدوياً ➕</button>
                    </div>
                </div>

                <div class="flex gap-2 mb-4">
                    <input type="text" id="food-search-inp" placeholder="ابحث عن طعام أو اكتب صنف (مثال: شوفان)..." oninput="logic.searchFood(this.value)" class="flex-1 text-[11px] p-2 bg-black/40 border border-white/10 rounded">
                </div>
                <div class="category-tabs no-scrollbar mb-4">
                    ${[
        { k: "recent", l: "⭐ المفضلة" },
        { k: "ai_meals", l: "🤖 وجبات الذكاء" },
        { k: "vegetables", l: "🥗 الخضار" },
        { k: "main_meals", l: "🍲 الوجبات الرئيسية" },
        { k: "fruits", l: "🍎 الفواكه" },
        { k: "snacks", l: "🍫 سناكس ومسليات" },
        { k: "juices", l: "🍹 مشروبات وعصائر" },
      ]
        .map(
          (c) =>
            `<button onclick="ui.renderFoodCategory('${c.k}')" class="tab ${state.currentFoodCat === c.k ? "active" : ""}" id="tab-${c.k}">${c.l}</button>`,
        )
        .join("")}
                </div>
                <div id="sub-cat-container" class="flex gap-2 overflow-x-auto no-scrollbar mb-4"></div>
                <div id="food-items-list" class="food-grid"></div>
            </div>
        `;
  },

  renderFoodCategory(cat) {
    state.currentFoodCat = cat;
    document
      .querySelectorAll(".tab")
      .forEach((t) => t.classList.remove("active"));
    document.getElementById(`tab-${cat}`)?.classList.add("active");
    const subC = document.getElementById("sub-cat-container");
    const listC = document.getElementById("food-items-list");

    if (cat === "recent") {
      subC.innerHTML = "";
      if (!state.recentFoods || state.recentFoods.length === 0) {
        listC.innerHTML = '<div style="grid-column:1/-1; text-align:center; color:var(--text-dim); padding:2rem 1rem;">لا يوجد أطعمة مستخدمة مؤخراً 💭<br><small>أضف أطعمة من الفئات الأخرى وستظهر هنا تلقائياً</small></div>';
      } else {
        const byMeal = { breakfast: [], lunch: [], dinner: [], snacks: [] };
        state.recentFoods.forEach(r => {
          if (r.mealType && byMeal[r.mealType]) byMeal[r.mealType].push(r);
          else byMeal.snacks.push(r);
        });
        const mealLabels = { breakfast: '🍳 فطور', lunch: '🥘 غداء', dinner: '🥗 عشاء', snacks: '🥜 سناك' };

        listC.style.display = 'block';
        listC.innerHTML = Object.keys(byMeal).filter(m => byMeal[m].length > 0).map(mealKey => {
          const items = byMeal[mealKey];
          return `
                   <div style="margin-bottom: 16px;">
                       <div style="font-weight:bold; color:var(--primary); font-size:12px; padding:6px 0; border-bottom:1px solid rgba(167,139,250,0.2); margin-bottom:8px;">${mealLabels[mealKey]}</div>
                       ${items.map(i => `
                           <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 10px; background:rgba(255,255,255,0.04); border-radius:10px; margin-bottom:6px; border:1px solid rgba(255,255,255,0.07);">
                               <div style="flex:1; cursor:pointer;" onclick="state.currentMealType='${i.mealType || mealKey}'; ui.showFoodCalcModal('${i.name.replace(/'/g, "\\'").replace(/"/g, '&quot;')}', ${i.c100}, ${i.p100 || 0}, ${i.cb100 || 0}, ${i.f100 || 0}, ${i.fib100 || 0}, ${i.pi || false}, ${i.m || false})">
                                   <div style="font-size:12px; font-weight:600; color:#fff;">${i.name}</div>
                                   <div style="font-size:10px; color:var(--text-dim); margin-top:2px;">🔥 ${i.c100} سعرة · 💪 ${i.p100 || 0}g بروتين · 🍚 ${i.cb100 || 0}g كارب</div>
                               </div>
                               <button onclick="event.stopPropagation(); state.recentFoods=state.recentFoods.filter(rf=>rf.name!=='${i.name.replace(/'/g, "\\'").replace(/"/g, '&quot;')}'); saveState(); ui.renderFoodCategory('recent');" style="background:rgba(239,68,68,0.15); color:#ef4444; border:1px solid rgba(239,68,68,0.3); border-radius:8px; padding:4px 10px; cursor:pointer; font-size:11px; margin-right:8px; flex-shrink:0;">✕</button>
                           </div>
                       `).join('')}
                   </div>
               `;
        }).join('');
      }
      return;
    }
    
    if (cat === "ai_meals") {
      subC.innerHTML = "";
      const aiMeals = state.customFoods.filter(f => f.category === "وجبات_الذكاء_الاصطناعي");
      if (aiMeals.length === 0) {
        listC.innerHTML = '<div style="grid-column:1/-1; text-align:center; color:var(--text-dim); padding:2rem 1rem;">لا توجد وجبات مقترحة من الذكاء الاصطناعي بعد 🤖<br><small>اسأل الكوتش عن وجبات وسيتم حفظها هنا تلقائياً</small></div>';
      } else {
        this.renderFoodItems(aiMeals, listC);
      }
      return;
    }
    
    listC.style.display = '';

    const data = INITIAL_FOOD_DATA[cat];
    if (data && !Array.isArray(data)) {
      const keys = Object.keys(data);
      if (!keys.includes(state.currentFoodSub)) state.currentFoodSub = keys[0];
      subC.innerHTML = keys
        .map((k) => {
          const parts = k.split(" ");
          const icon = parts[0];
          const text = parts.slice(1).join(" ");
          return `<button onclick="state.currentFoodSub='${k}'; ui.renderFoodCategory('${cat}')" class="tab sub-tab ${state.currentFoodSub === k ? "active" : ""}" style="display:flex; flex-direction:column; justify-content:center; align-items:center; line-height:1.2; padding:0.5rem 0.4rem; min-width:65px;">
                    <span class="text-[18px] mb-1">${icon}</span>
                    <span class="text-[9px] font-bold whitespace-nowrap text-dim">${text}</span>
                </button>`;
        })
        .join("");
      this.renderFoodItems(
        [
          ...data[state.currentFoodSub],
          ...state.customFoods.filter(
            (f) =>
              f.category === cat &&
              (!f.subCategory || f.subCategory === state.currentFoodSub),
          ),
        ],
        listC,
      );
    } else {
      subC.innerHTML = "";
      this.renderFoodItems(
        [
          ...(data || []),
          ...state.customFoods.filter((f) => f.category === cat),
        ],
        listC,
      );
    }
  },

  renderFoodItems(items, container) {
    const finalItems = items.filter(i => {
      if (state.deletedFoods && state.deletedFoods.includes(i.name)) {
        return false;
      }
      if (!i.category && state.customFoods.some(c => c.originalName === i.name)) {
        return false;
      }
      return true;
    });

    container.innerHTML = finalItems
      .map(
        (i) => `
            <div class="food-card" style="position:relative; padding-top:24px;">
                ${state.customFoods.some((c) => c.name === i.name && !c.originalName)
            ? `
                    <button onclick="event.stopPropagation(); logic.deleteCustomFood('${i.name}')" style="position:absolute; top:4px; right:4px; color:var(--danger); background:rgba(0,0,0,0.5); border:none;border-radius:50%; width:20px; height:20px; cursor:pointer; font-size:10px; display:flex; align-items:center; justify-content:center;" title="حذف الصنف اليدوي نهائياً">✕</button>
                `
            : `
                    <button onclick="event.stopPropagation(); logic.hideFood('${i.name}')" style="position:absolute; top:4px; right:4px; color:var(--danger); background:rgba(0,0,0,0.5); border:none;border-radius:50%; width:20px; height:20px; cursor:pointer; font-size:10px; display:flex; align-items:center; justify-content:center;" title="إخفاء الصنف ونقله لسلة المهملات">🗑️</button>
            `
          }
                <button onclick="event.stopPropagation(); ui.showEditFoodModal('${i.name}', ${i.caloriesPer100g}, ${i.p || 0}, ${i.c || 0}, ${i.f || 0}, ${i.fib || 0})" style="position:absolute; top:4px; left:4px; color:#fbbf24; background:rgba(0,0,0,0.5); border:none;border-radius:4px; padding:2px 6px; cursor:pointer; font-size:10px;">✏️</button>
                <div onclick="ui.showFoodCalcModal('${i.name}', ${i.caloriesPer100g}, ${i.p || 0}, ${i.c || 0}, ${i.f || 0}, ${i.fib || 0}, ${i.isPill}, ${i.isML})" style="cursor:pointer; height:100%;">
                    <div class="text-[10px] font-bold mt-1">${i.name}</div>
                    <div class="text-[8px] text-dim">${i.caloriesPer100g} سعرة / 100ج</div>
                </div>
            </div>
        `,
      )
      .join("");
  },

  showDeletedFoodsModal() {
    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    const deletedList = (state.deletedFoods || []);
    modal.innerHTML = `
            <div class="modal-content animate-fade-in" style="max-height: 80vh; display: flex; flex-direction: column;">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="font-bold text-danger">🗑️ سلة المهملات (الأصناف المخفية)</h3>
                    <button onclick="this.closest('.modal-overlay').remove()" style="background:none;border:none;color:#a0a0a0;font-size:1.3rem;cursor:pointer;">✕</button>
                </div>
                <div class="flex-1 overflow-y-auto no-scrollbar pb-2">
                    ${deletedList.length === 0
        ? '<p class="text-center py-6 text-dim text-[11px]">سلة المهملات فارغة 💭</p>'
        : deletedList.map(name => `
                            <div class="secondary-card p-3 mb-2 flex justify-between items-center border-l-2 border-danger">
                                <span class="text-sm font-bold">${name}</span>
                                <button onclick="logic.restoreHiddenFood('${name}'); this.closest('.secondary-card').remove();" class="btn-primary py-1 px-3 text-[10px]">استرجاع ↩️</button>
                            </div>
                        `).join("")
      }
                </div>
                <button onclick="this.closest('.modal-overlay').remove()" class="btn-secondary mt-2 w-full">إغلاق</button>
            </div>`;
    document.body.appendChild(modal);
  },

  showEditFoodModal(name, cal, p, c, f, fib) {
    const isCustom = state.customFoods.some(cf => cf.name === name);
    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.innerHTML = `
            <div class="modal-content animate-fade-in">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="font-bold">✏️ تعديل صنف</h3>
                    <button onclick="this.closest('.modal-overlay').remove()" style="background:none;border:none;color:#a0a0a0;font-size:1.3rem;cursor:pointer;">✕</button>
                </div>
                <input type="text" id="edit-name" value="${name}" class="mb-3">
                <input type="number" id="edit-cal" value="${cal}" class="mb-3">
                <div class="grid-2 mb-3">
                    <div><label class="text-[10px] text-dim block mb-1">بروتين</label><input type="number" id="edit-p" value="${p}"></div>
                    <div><label class="text-[10px] text-dim block mb-1">كارب</label><input type="number" id="edit-c" value="${c}"></div>
                </div>
                <div class="grid-2 mb-3">
                    <div><label class="text-[10px] text-dim block mb-1">دهون</label><input type="number" id="edit-f" value="${f}"></div>
                    <div><label class="text-[10px] text-dim block mb-1">ألياف</label><input type="number" id="edit-fib" value="${fib}"></div>
                </div>
                <div class="grid-2">
                    <button onclick="this.closest('.modal-overlay').remove()" class="btn-secondary">إلغاء</button>
                    <button id="edit-save-btn" class="btn-primary">حفظ التعديلات</button>
                </div>
                ${isCustom
        ? `<button onclick="logic.deleteCustomFood('${name}'); this.closest('.modal-overlay').remove();" class="btn-secondary w-full text-danger border-danger mt-3 py-2">🔄 استعادة البيانات الأصلية للصنف</button>`
        : `<button disabled class="btn-secondary w-full text-dim border-white/10 mt-3 py-2" style="opacity:0.4; cursor:not-allowed;" title="الصنف بحالته الأصلية بالفعل">🔄 استعادة البيانات الأصلية (الصنف غير معدل)</button>`
      }
            </div>`;
    document.body.appendChild(modal);

    modal.querySelector("#edit-save-btn").onclick = () => {
      const n = modal.querySelector("#edit-name").value.trim();
      const cal_val = parseFloat(modal.querySelector("#edit-cal").value);
      const p_val = parseFloat(modal.querySelector("#edit-p").value) || 0;
      const c_val = parseFloat(modal.querySelector("#edit-c").value) || 0;
      const f_val = parseFloat(modal.querySelector("#edit-f").value) || 0;
      const fib_val = parseFloat(modal.querySelector("#edit-fib").value) || 0;

      if (n && !isNaN(cal_val)) {
        state.customFoods = state.customFoods.filter(cf => cf.name !== name && cf.originalName !== name);
        state.customFoods.push({
          name: n,
          originalName: state.customFoods.some(cf => cf.originalName === name) ? name : name, // To track correct original Name
          caloriesPer100g: cal_val,
          p: p_val,
          c: c_val,
          f: f_val,
          fib: fib_val,
          category: state.currentFoodCat,
          subCategory: state.currentFoodSub || null,
        });
        saveState();
        if (router.current === "food") ui.renderFoodCategory(state.currentFoodCat);
        else render();
        modal.remove();
      }
    };
  },




  showFoodCalcModal(name, c100, p100, cb100, f100, fb100, isP, isM) {
    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.innerHTML = `
            <div class="modal-content animate-fade-in">
                <h3 class="font-bold mb-4">${name}</h3>
                <input type="number" id="gram-input-val" placeholder="الكمية" style="font-size:1.8rem; text-align:center;">
                <div class="text-[10px] text-dim text-center mt-1">${isP ? "حبة" : isM ? "مل" : "جرام"}</div>
                <div class="grid-5 text-center mt-4 text-[9px] gap-1">
                    <div>🔥<div id="m-out-c">0</div></div>
                    <div>P<div id="m-out-p">0</div></div>
                    <div>C<div id="m-out-cb">0</div></div>
                    <div>F<div id="m-out-f">0</div></div>
                    <div>Fi<div id="m-out-fib">0</div></div>
                </div>
                <div class="grid-2 mt-6">
                    <button onclick="this.closest('.modal-overlay').remove()" class="btn-secondary">إلغاء</button>
                    <button onclick="logic.addFoodLog('${name}', parseFloat(document.getElementById('gram-input-val').value), ${c100}, ${p100}, ${cb100}, ${f100}, ${fb100}, ${isM}, ${isP}); this.closest('.modal-overlay').remove();" class="btn-primary">إضافة</button>
                </div>
            </div>
        `;
    document.body.appendChild(modal);
    const inp = modal.querySelector("#gram-input-val");
    inp.focus();
    inp.oninput = () => {
      const v = parseFloat(inp.value) || 0;
      modal.querySelector("#m-out-c").innerText = Math.round((v * c100) / 100);
      modal.querySelector("#m-out-p").innerText = ((v * p100) / 100).toFixed(1);
      modal.querySelector("#m-out-cb").innerText = ((v * cb100) / 100).toFixed(
        1,
      );
      modal.querySelector("#m-out-f").innerText = ((v * f100) / 100).toFixed(1);
      modal.querySelector("#m-out-fib").innerText = ((v * fb100) / 100).toFixed(
        1,
      );
    };
  },

  showManualAdd() {
    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.innerHTML = `
            <div class="modal-content animate-fade-in">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="font-bold">➕ إضافة صنف جديد</h3>
                    <button onclick="this.closest('.modal-overlay').remove()" style="background:none;border:none;color:#a0a0a0;font-size:1.3rem;cursor:pointer;">✕</button>
                </div>
                <input type="text" id="man-name" placeholder="اسم الصنف" class="mb-3">
                <input type="number" id="man-cal" placeholder="السعرات لكل 100جم" class="mb-3">
                <div class="grid-2 mb-3">
                    <div><label class="text-[10px] text-dim block mb-1">بروتين</label><input type="number" id="man-p" placeholder="جرام"></div>
                    <div><label class="text-[10px] text-dim block mb-1">كارب</label><input type="number" id="man-c" placeholder="جرام"></div>
                </div>
                <div class="grid-2 mb-3">
                    <div><label class="text-[10px] text-dim block mb-1">دهون</label><input type="number" id="man-f" placeholder="جرام"></div>
                    <div><label class="text-[10px] text-dim block mb-1">ألياف</label><input type="number" id="man-fib" placeholder="جرام"></div>
                </div>
                <div class="mb-4">
                    <label class="text-[10px] text-dim block mb-1">حدد القسم الرئيسي</label>
                    <select id="man-cat" style="width:100%; padding:8px; background:rgba(0,0,0,0.5); border:1px solid rgba(255,255,255,0.1); border-radius:6px; color:white; font-size:11px;" class="mb-2">
                        <option value="main_meals">الوجبات الرئيسية والمطبوخة</option>
                        <option value="vegetables">خضار وورقيات</option>
                         <option value="fruits">فواكه</option>                        
                        <option value="snacks">سناكس ومسليات</option>
                        <option value="juices">عصائر ومشروبات</option>
                    </select>
                    
                    <label class="text-[10px] text-dim block mb-1 mt-2">حدد الصنف الفرعي (ليتم حفظه فيه)</label>
                    <select id="man-subcat" style="width:100%; padding:8px; background:rgba(0,0,0,0.5); border:1px solid rgba(255,255,255,0.1); border-radius:6px; color:white; font-size:11px;">
                    </select>
                </div>
                <div class="text-[9px] text-dim text-center mb-3">جميع القيم لكل 100 جرام</div>
                <div class="grid-2">
                    <button onclick="this.closest('.modal-overlay').remove()" class="btn-secondary">إلغاء</button>
                    <button id="man-save-btn" class="btn-primary">حفظ الصنف</button>
                </div>
            </div>`;
    document.body.appendChild(modal);

    const checkSubcats = () => {
      const cat = modal.querySelector("#man-cat").value;
      const subSelect = modal.querySelector("#man-subcat");
      const data = INITIAL_FOOD_DATA[cat];

      subSelect.innerHTML = "";
      if (data && !Array.isArray(data)) {
        const keys = Object.keys(data);
        keys.forEach((k) => {
          const opt = document.createElement("option");
          opt.value = k;
          opt.textContent = k;
          subSelect.appendChild(opt);
        });
        subSelect.style.display = "block";
        const lbl = modal.querySelectorAll(".text-dim.mt-2")[0];
        if (lbl) lbl.style.display = "block";
      } else {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "غير متاح (قسم مباشر)";
        subSelect.appendChild(opt);
        subSelect.style.display = "none";
        const lbl = modal.querySelectorAll(".text-dim.mt-2")[0];
        if (lbl) lbl.style.display = "none";
      }
    };
    modal.querySelector("#man-cat").addEventListener("change", checkSubcats);
    checkSubcats();

    modal.querySelector("#man-save-btn").onclick = () => {
      const n = modal.querySelector("#man-name").value.trim();
      const c = parseFloat(modal.querySelector("#man-cal").value);
      const p = parseFloat(modal.querySelector("#man-p").value) || 0;
      const cb = parseFloat(modal.querySelector("#man-c").value) || 0;
      const f = parseFloat(modal.querySelector("#man-f").value) || 0;
      const fib = parseFloat(modal.querySelector("#man-fib").value) || 0;
      const cat = modal.querySelector("#man-cat").value;
      const subcat = modal.querySelector("#man-subcat").value;
      if (n && !isNaN(c)) {
        state.customFoods.push({
          name: n,
          caloriesPer100g: c,
          p,
          c: cb,
          f,
          fib,
          category: cat,
          subCategory: subcat || null,
        });
        saveState();
        if (router.current === "food") {
          ui.renderFoodCategory(state.currentFoodCat);
        }
        modal.remove();
      } else {
        modal.querySelector("#man-name").style.borderColor = "var(--danger)";
      }
    };
  },



  drinks() {
    const target = state.user.waterTarget || 3;
    const waterPct = Math.min(100, (state.daily.waterConsumed / target) * 100);
    const customDrinks = state.customDrinks || [];
    const allDrinks = [
      ...DRINK_LIST.map((d) => ({ ...d, isCustom: false, calories: 0 })),
      ...customDrinks,
    ];
    return `<div class="p-4 pb-32">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
              <div style="width:40px;height:40px;border-radius:14px;background:linear-gradient(135deg,#0ea5e9,#38bdf8);display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 0 20px rgba(56,189,248,0.3);">💧</div>
              <div>
                <div style="font-size:17px; font-weight:900; color:white;">الماء والمشروبات</div>
                <div style="font-size:9px; color:rgba(255,255,255,0.4);">هدف اليوم: ${target}L · حالي: ${state.daily.waterConsumed.toFixed(1)}L</div>
              </div>
            </div>

            <!-- Water Sphere Card -->
            <div class="glass-card mb-4 text-center" style="border:1px solid rgba(56,189,248,0.15);">
                <div style="font-size:13px; font-weight:800; color:#38bdf8; margin-bottom:10px; display:flex; align-items:center; justify-content:center; gap:6px;">💧 <span>تتبع الماء</span></div>
                <div class="water-sphere" onclick="state.daily.waterConsumed += 0.25; saveState(); render();">
                    <div class="water-liquid" style="top: ${Math.max(-20, 100 - waterPct)}%"></div>
                    <div class="water-text">${state.daily.waterConsumed.toFixed(2)}L</div>
                </div>
                
                <div class="flex gap-2 items-center justify-center mb-3 mt-2">
                    <input type="number" id="water-ml-input" placeholder="مثال: 200 مل" class="p-2 text-sm bg-black/40 border border-white/10 rounded text-center w-[120px] text-white">
                    <button onclick="const v = parseFloat(document.getElementById('water-ml-input').value); if(!isNaN(v) && v>0){ state.daily.waterConsumed += (v/1000); saveState(); render(); document.getElementById('water-ml-input').value=''; }" class="btn-primary text-[11px] px-4">إضافة 💧</button>
                </div>
                
                <div class="grid-4 gap-2 mb-2">
                    ${[0.25, 0.5, 1.0, 1.5].map((v) => `<button onclick="state.daily.waterConsumed += ${v}; saveState(); render();" class="btn-secondary text-[11px] font-bold py-2">+${v}L</button>`).join("")}
                </div>
                
                <div class="flex justify-between items-center mt-3 text-[10px] text-dim bg-black/30 p-2 rounded-lg border border-white/5">
                    <span>هدفك: <b>${target}L</b></span>
                    ${state.daily.waterConsumed > target
        ? `<span class="text-primary font-bold">بطل! تجاوزت الهدف بـ ${(state.daily.waterConsumed - target).toFixed(2)}L</span>`
        : `<span>متبقي: <b>${(target - state.daily.waterConsumed).toFixed(2)}L</b></span>`}
                    <button onclick="state.daily.waterConsumed = 0; saveState(); render();" class="text-danger border border-danger/30 px-2 py-1 rounded">تصفير</button>
                </div>
            </div>

            <!-- Drinks Grid -->
            <div class="flex justify-between items-center mb-3">
                <div class="font-bold">🍵 المشروبات</div>
                <button onclick="ui.showAddDrink()" class="text-[10px] btn-secondary px-3 py-1">➕ إضافة مشروب</button>
            </div>
            <div class="grid-2 gap-3">
                ${allDrinks
        .map(
          (d) => `
                <div class="drink-card-new" style="position:relative;">
                    ${d.isCustom ? `<button onclick="logic.deleteCustomDrink('${d.key}')" style="position:absolute;top:6px;left:6px;background:none;border:none;color:var(--danger);font-size:0.7rem;cursor:pointer;">✕</button>` : ""}
                    <div class="drink-info">${d.icon} ${d.name}${d.calories ? `<span class="text-[8px] text-dim ml-1">${d.calories} سعرة</span>` : ""}</div>
                    <div class="flex items-center gap-2">
                        <button onclick="if(state.daily.drinks['${d.key}']>0){state.daily.drinks['${d.key}']--; ${d.calories ? `state.daily.caloriesConsumed -= ${d.calories};` : ""} saveState(); render();}" class="btn-ctrl btn-minus">-</button>
                        <div class="drink-counter-large">${state.daily.drinks[d.key] || 0}</div>
                        <button onclick="state.daily.drinks['${d.key}']=(state.daily.drinks['${d.key}']||0)+1; ${d.calories ? `state.daily.caloriesConsumed += ${d.calories};` : ""} saveState(); render();" class="btn-ctrl btn-plus">+</button>
                    </div>
                </div>`,
        )
        .join("")}
            </div>
        </div>`;
  },

  showAddDrink() {
    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.innerHTML = `
            <div class="modal-content animate-fade-in">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="font-bold">➕ إضافة مشروب جديد</h3>
                    <button onclick="this.closest('.modal-overlay').remove()" style="background:none;border:none;color:#a0a0a0;font-size:1.3rem;cursor:pointer;">&#10005;</button>
                </div>
                <input type="text" id="dr-name" placeholder="اسم المشروب" class="mb-3">
                <input type="text" id="dr-icon" placeholder="إيموجي (\u0627ختياري) 🌊" class="mb-3">
                <input type="number" id="dr-cal" placeholder="سعرات لكل كوب (0 = بدون سعرات)" class="mb-4">
                <div class="grid-2">
                    <button onclick="this.closest('.modal-overlay').remove()" class="btn-secondary">إلغاء</button>
                    <button id="dr-save" class="btn-primary">حفظ</button>
                </div>
            </div>`;
    document.body.appendChild(modal);
    modal.querySelector("#dr-save").onclick = () => {
      const name = modal.querySelector("#dr-name").value.trim();
      const icon = modal.querySelector("#dr-icon").value.trim() || "🍵";
      const cal = parseFloat(modal.querySelector("#dr-cal").value) || 0;
      if (!name) {
        modal.querySelector("#dr-name").style.borderColor = "var(--danger)";
        return;
      }
      if (!state.customDrinks) state.customDrinks = [];
      const key = "custom_" + Date.now();
      state.customDrinks.push({
        name,
        icon,
        key,
        calories: cal,
        isCustom: true,
      });
      state.daily.drinks[key] = 0;
      saveState();
      modal.remove();
      render();
    };
  },

  tracking() {
    const logs = state.history.dailyLogs || [];
    return `<div class="p-4 pb-32">
            <div class="text-xl font-bold mb-4">📈 سجل القياسات البدنية</div>
            
            <div class="glass-card mb-4">
                <div class="card-title text-primary mb-3">📌 تحديث الوزن والقياسات</div>
                <div class="grid-2 gap-2 mb-2">
                    <div><label class="text-[9px] text-dim block mb-1">الوزن (كجم)</label><input type="number" id="track-w" value="${state.user.currentWeight}" step="0.1"></div>
                    <div><label class="text-[9px] text-dim block mb-1">الخصر (سم)</label><input type="number" id="track-waist" value="${state.user.waist || ""}" step="0.1"></div>
                </div>
                <div class="grid-2 gap-2 mb-3">
                    <div><label class="text-[9px] text-dim block mb-1">البطن (سم)</label><input type="number" id="track-belly" value="${state.user.belly || ""}" step="0.1"></div>
                    <div><label class="text-[9px] text-dim block mb-1">الذراع (سم)</label><input type="number" id="track-arm" value="${state.user.arm || ""}" step="0.1"></div>
                </div>
                <button onclick="logic.updateTrackWeight()" class="btn-primary w-full">حفظ القياسات ✅</button>
            </div>
            
            <div class="glass-card mb-4">
                <div class="flex justify-between items-center mb-3">
                    <div class="card-title mb-0 text-primary">📏 سجل القياسات</div>
                    ${(state.history.measurements || []).length > 0
        ? `<button onclick="logic.clearMeasurements()" class="text-[9px] text-danger border border-danger/30 rounded px-2 py-1">مسح الكل</button>`
        : ""
      }
                </div>
                <div class="flex flex-col gap-2 no-scrollbar" style="max-height:320px; overflow-y:auto;">
                    ${(state.history.measurements || []).length === 0
        ? '<p class="text-center py-6 text-dim text-[11px]">💭 لا توجد قياسات بعد. اضغط حفظ للبدء</p>'
        : (state.history.measurements || [])
          .slice()
          .reverse()
          .map(
            (m, idx, arr) => `
                            <div class="secondary-card p-3" style="border-right: 2px solid var(--primary);">
                                <div class="flex justify-between items-center mb-1">
                                    <span class="text-[11px] font-bold text-primary">${m.date}</span>
                                    <button onclick="logic.deleteMeasurement(${arr.length - 1 - idx})" style="background:none;border:none;color:var(--danger);font-size:0.85rem;cursor:pointer;">&#128465;</button>
                                </div>
                                <div class="grid-4 text-center text-[10px] mt-1">
                                    <div><div class="text-dim">وزن</div><div class="font-bold">${m.weight || "--"} كج</div></div>
                                    <div><div class="text-dim">خصر</div><div class="font-bold">${m.waist || "--"}</div></div>
                                    <div><div class="text-dim">بطن</div><div class="font-bold">${m.belly || "--"}</div></div>
                                    <div><div class="text-dim">ذراع</div><div class="font-bold">${m.arm || "--"}</div></div>
                                </div>
                            </div>`,
          )
          .join("")
      }
                </div>
            </div>

            <div class="glass-card mb-4" style="border-right-color:#38bdf8;">
                <div class="card-title text-[#38bdf8] mb-2">📊 منحنى الوزن (آخر 30 يوم)</div>
                <div style="height:190px;"><canvas id="weightChart"></canvas></div>
            </div>

            <div class="glass-card mb-4" style="border-right-color:#fbbf24;">
                <div class="card-title text-[#fbbf24] mb-2">🔥 منحنى السعرات اليومية</div>
                <div style="height:190px;"><canvas id="caloriesChart"></canvas></div>
            </div>

            <div class="glass-card mb-4" style="border-right-color:#34d399;">
                <div class="card-title text-[#34d399]">📋 سجل اليوميات التلقائي</div>
                <div class="flex flex-col gap-1 no-scrollbar" style="max-height:300px; overflow-y:auto;">
                    ${logs.length === 0
        ? '<p class="text-center py-4 text-dim text-[10px]">سيبدأ السجل التلقائي قريباً</p>'
        : logs
          .slice()
          .reverse()
          .map((l) => `<div class="secondary-card p-2 flex justify-between text-[10px] ${l.missed ? 'opacity-40' : ''}">
              <span>${l.date}${l.missed ? ' 🔸مفقود' : ''}</span>
              <b>${l.missed ? '—' : (l.calories||0) + ' سعرة | ' + (l.weight||'--') + ' كجم'}</b>
            </div>`)
          .join("")
      }
                </div>
            </div>
        </div>`;
  },

  ai_coach() {
    const _calD = getCaloriesDetails(state.user.currentWeight, state.user.height, state.user.age, state.user.activityLevel, state.user.gender);
    const _goal = state.user.goal || 'cut';
    const _tgt  = _goal === 'cut' ? _calD.cut : _goal === 'bulk' ? _calD.bulk : _calD.maintenance;
    const rem   = Math.round(_tgt - state.daily.caloriesConsumed);
    const _savedHtml = (state.aiChat || []).map(m => m.role === 'user'
      ? `<div style="background:rgba(255,255,255,0.08);color:white;padding:14px;border-radius:20px;border-top-left-radius:0;align-self:flex-end;max-width:85%;font-size:14px;line-height:1.6;border:1px solid rgba(255,255,255,0.1);">${m.text}</div>`
      : `<div style="display:flex;gap:10px;align-self:flex-start;max-width:95%;"><div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#7c3aed,#a78bfa);display:flex;flex-shrink:0;align-items:center;justify-content:center;font-size:14px;margin-top:5px;">🤖</div><div style="background:linear-gradient(135deg,rgba(124,58,237,0.15),rgba(0,0,0,0.6));padding:15px;border-radius:20px;border-top-right-radius:0;color:white;font-size:14px;line-height:1.6;border:1px solid rgba(124,58,237,0.3);backdrop-filter:blur(5px);">${formatAIText(m.text)}</div></div>`
    ).join('');
    
    return `
      <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 70px; display: flex; flex-direction: column; padding: 10px; box-sizing: border-box; background: radial-gradient(ellipse at 20% 50%, rgba(124,58,237,0.1) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(56,189,248,0.06) 0%, transparent 50%), linear-gradient(180deg, #08080f 0%, #000000 100%); z-index: 50;">
          
          <!-- Header -->
          <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(135deg,rgba(124,58,237,0.15),rgba(0,0,0,0.7));border-radius:20px;border:1px solid rgba(124,58,237,0.3);backdrop-filter:blur(20px);box-shadow:0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05);margin-bottom:10px;flex-shrink:0;position:relative;overflow:hidden;">
              <div style="position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,rgba(167,139,250,0.5),transparent);"></div>
              <button onclick="router.navigate('dashboard')" style="background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.1);width:34px;height:34px;border-radius:12px;color:white;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:14px;transition:background 0.2s;flex-shrink:0;" onmousedown="this.style.background='rgba(255,255,255,0.15)'" onmouseup="this.style.background='rgba(255,255,255,0.07)'">&#9664;</button>
              <div style="display:flex;align-items:center;gap:10px;flex:1;">
                  <div style="position:relative;flex-shrink:0;">
                    <div style="width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,#6d28d9,#7c3aed,#a78bfa);display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 0 20px rgba(124,58,237,0.5),0 0 40px rgba(124,58,237,0.2);border:1.5px solid rgba(255,255,255,0.2);">⚔️</div>
                    <div style="position:absolute;bottom:-2px;right:-2px;width:10px;height:10px;background:#4ade80;border-radius:50%;border:2px solid #000;box-shadow:0 0 6px #4ade80;"></div>
                  </div>
                  <div style="display:flex;flex-direction:column;">
                      <span style="font-weight:900;color:white;font-size:16px;letter-spacing:0.5px;background:linear-gradient(90deg,#fff,#e2d9ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">سفاح</span>
                      <span style="font-size:10px;color:#4ade80;font-weight:600;display:flex;align-items:center;gap:4px;"><span style="width:5px;height:5px;background:#4ade80;border-radius:50%;display:inline-block;box-shadow:0 0 6px #4ade80;animation:pulse 2s infinite;"></span> خبير تغذية ذكي · ${rem} سعرة متبقية</span>
                  </div>
              </div>
              <button onclick="if(confirm('مسح كل المحادثة؟')){state.aiChat=[];saveState();render();}" style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.25);color:#f87171;border-radius:10px;padding:6px 10px;font-size:10px;cursor:pointer;font-family:Cairo,sans-serif;white-space:nowrap;transition:background 0.2s;" onmousedown="this.style.background='rgba(239,68,68,0.2)'" onmouseup="this.style.background='rgba(239,68,68,0.1)'">&#128465;</button>
          </div>
          
          <!-- Chat Area -->
          <div id="ai-chat-box" class="no-scrollbar" style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:16px;padding:5px 10px 20px 10px;scroll-behavior:smooth;">
              <!-- Welcome Bubble -->
              <div style="display:flex;gap:10px;align-self:flex-start;max-width:95%;">
                  <div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#7c3aed,#a78bfa);display:flex;flex-shrink:0;align-items:center;justify-content:center;font-size:14px;margin-top:5px;">&#129302;</div>
                  <div style="background:linear-gradient(135deg,rgba(124,58,237,0.15),rgba(0,0,0,0.6));padding:15px;border-radius:20px;border-top-right-radius:0;color:white;font-size:14px;line-height:1.7;border:1px solid rgba(124,58,237,0.3);box-shadow:0 5px 15px rgba(0,0,0,0.3);backdrop-filter:blur(5px);">
                      &#128640; مرحباً يا بطل! أنا <strong style="color:#a78bfa;">GM Coach</strong> مدربك الذكي.<br>
                      &#127919; سعراتك المتبقية لليوم: <strong style="color:#fbbf24;font-size:17px;font-weight:900;text-shadow:0 0 10px rgba(251,191,36,0.5);">${rem} سعرة</strong> &#128293;<br><br>
                      اضغط الأزرار أو اكتب طلبك &#128071;
                  </div>
              </div>
              <!-- Saved chat history -->
              ${_savedHtml}
          </div>
          
          <!-- Quick Meal Buttons -->
          <div style="flex-shrink:0; display:flex; gap:6px; padding:4px 0 8px; direction:rtl;">
              <button onclick="document.getElementById('ai-msg-input').value='اقترح لي فطار لذيذ وواقعي، اختار أنت'; logic.sendAIMessage();" style="flex:1; background:linear-gradient(135deg,rgba(251,191,36,0.3),rgba(251,191,36,0.1)); border:1px solid rgba(251,191,36,0.6); color:#fbbf24; padding:9px 6px; border-radius:14px; font-size:12px; font-weight:900; cursor:pointer; font-family:Cairo,sans-serif; box-shadow:0 4px 12px rgba(251,191,36,0.15); transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.94)'" onmouseup="this.style.transform='scale(1)'">🌅 فطار</button>
              <button onclick="document.getElementById('ai-msg-input').value='اقترح لي غداء لذيذ وواقعي، اختار أنت'; logic.sendAIMessage();" style="flex:1; background:linear-gradient(135deg,rgba(124,58,237,0.3),rgba(124,58,237,0.1)); border:1px solid rgba(124,58,237,0.6); color:#a78bfa; padding:9px 6px; border-radius:14px; font-size:12px; font-weight:900; cursor:pointer; font-family:Cairo,sans-serif; box-shadow:0 4px 12px rgba(124,58,237,0.15); transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.94)'" onmouseup="this.style.transform='scale(1)'">🍖 غداء</button>
              <button onclick="document.getElementById('ai-msg-input').value='اقترح لي عشاء خفيف وواقعي، اختار أنت'; logic.sendAIMessage();" style="flex:1; background:linear-gradient(135deg,rgba(59,130,246,0.3),rgba(59,130,246,0.1)); border:1px solid rgba(59,130,246,0.6); color:#60a5fa; padding:9px 6px; border-radius:14px; font-size:12px; font-weight:900; cursor:pointer; font-family:Cairo,sans-serif; box-shadow:0 4px 12px rgba(59,130,246,0.15); transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.94)'" onmouseup="this.style.transform='scale(1)'">🌙 عشاء</button>
              <button onclick="document.getElementById('ai-msg-input').value='اقترح لي سناك صحي ولذيذ، اختار أنت'; logic.sendAIMessage();" style="flex:1; background:linear-gradient(135deg,rgba(52,211,153,0.3),rgba(52,211,153,0.1)); border:1px solid rgba(52,211,153,0.6); color:#34d399; padding:9px 6px; border-radius:14px; font-size:12px; font-weight:900; cursor:pointer; font-family:Cairo,sans-serif; box-shadow:0 4px 12px rgba(52,211,153,0.15); transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.94)'" onmouseup="this.style.transform='scale(1)'">🍎 سناك</button>
          </div>
          <!-- Smart Chips -->
          <div style="flex-shrink: 0; display: flex; gap: 7px; overflow-x: auto; padding: 0 0 12px 0; direction: rtl;" class="no-scrollbar">
              <button onclick="document.getElementById('ai-msg-input').value='وش أكلت اليوم؟ حلل ماكروزي وقولي إيه اللي ينقصني'; logic.sendAIMessage();" style="white-space:nowrap; background:rgba(167,139,250,0.15); border:1px solid rgba(167,139,250,0.4); color:#c4b5fd; padding:7px 14px; border-radius:20px; font-size:11px; font-weight:bold; cursor:pointer; font-family:Cairo,sans-serif; transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.93)'" onmouseup="this.style.transform='scale(1)'">📊 حلل يومي</button>
              <button onclick="document.getElementById('ai-msg-input').value='عندي مكونات في التلاجة وبدي تعملي وجبة منها. اسألني شو عندي'; logic.sendAIMessage();" style="white-space:nowrap; background:rgba(251,191,36,0.12); border:1px solid rgba(251,191,36,0.4); color:#fcd34d; padding:7px 14px; border-radius:20px; font-size:11px; font-weight:bold; cursor:pointer; font-family:Cairo,sans-serif; transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.93)'" onmouseup="this.style.transform='scale(1)'">💡 وجبة من التلاجة</button>
              <button onclick="document.getElementById('ai-msg-input').value='اقترح لي تمرين لعضلة اليوم مع إحماء وتبريد وأوقات راحة'; logic.sendAIMessage();" style="white-space:nowrap; background:rgba(59,130,246,0.12); border:1px solid rgba(59,130,246,0.4); color:#93c5fd; padding:7px 14px; border-radius:20px; font-size:11px; font-weight:bold; cursor:pointer; font-family:Cairo,sans-serif; transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.93)'" onmouseup="this.style.transform='scale(1)'">💪 تمرينة اليوم</button>
              <button onclick="document.getElementById('ai-msg-input').value='بدي وجبة عالية البروتين، اختار أنت'; logic.sendAIMessage();" style="white-space:nowrap; background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.4); color:#fca5a5; padding:7px 14px; border-radius:20px; font-size:11px; font-weight:bold; cursor:pointer; font-family:Cairo,sans-serif; transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.93)'" onmouseup="this.style.transform='scale(1)'">🥩 بروتين عالي</button>
              <button onclick="document.getElementById('ai-msg-input').value='لدي رصيد فائض في بنك السعرات. اقترح لي وجبة مكافأة من البنك فقط'; logic.sendAIMessage();" style="white-space:nowrap; background:rgba(234,179,8,0.12); border:1px solid rgba(234,179,8,0.4); color:#fde68a; padding:7px 14px; border-radius:20px; font-size:11px; font-weight:bold; cursor:pointer; font-family:Cairo,sans-serif; transition:transform 0.15s;" onmousedown="this.style.transform='scale(0.93)'" onmouseup="this.style.transform='scale(1)'">💰 وجبة مكافأة</button>
          </div>
          
          <div style="flex-shrink: 0; padding: 10px 0; position: relative;">
              <!-- Hidden file input for images -->
              <input type="file" id="ai-img-input" accept="image/*" capture="environment" style="display:none" onchange="logic.handleAIImageUpload(this)">
              
              <!-- Image preview (shown when image selected) -->
              <div id="ai-img-preview" style="display:none;margin-bottom:8px;position:relative;">
                <img id="ai-img-thumb" style="max-height:80px;border-radius:12px;border:2px solid rgba(124,58,237,0.5);display:block;">
                <button onclick="logic.clearAIImage()" style="position:absolute;top:-6px;right:-6px;background:#ef4444;border:none;color:white;width:20px;height:20px;border-radius:50%;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;font-family:sans-serif;">✕</button>
                <span style="font-size:10px;color:#a78bfa;display:block;margin-top:4px;">📷 صورة جاهزة — اضغط إرسال</span>
              </div>

              <div style="display: flex; align-items: flex-end; gap: 8px; background: rgba(0,0,0,0.6); padding: 8px 10px; border-radius: 25px; border: 1px solid rgba(124,58,237,0.4); box-shadow: 0 0 20px rgba(124,58,237,0.15); backdrop-filter: blur(10px);">
                  <!-- Camera Button -->
                  <button onclick="document.getElementById('ai-img-input').click()" title="أرسل صورة أكل أو جهاز" style="background:rgba(124,58,237,0.25);border:1px solid rgba(124,58,237,0.5);color:#a78bfa;width:44px;height:44px;flex-shrink:0;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all 0.2s;" onmousedown="this.style.background='rgba(124,58,237,0.5)'" onmouseup="this.style.background='rgba(124,58,237,0.25)'">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                  </button>
                  <textarea id="ai-msg-input" class="no-scrollbar" style="flex: 1; background: transparent; border: none; color: white; font-size: 15px; padding: 10px 5px; box-sizing: border-box; outline: none; min-height: 44px; max-height: 120px; resize: none; line-height: 1.4; direction: rtl;" placeholder="اسأل سفاح... (أو أرسل صورة أكل/جهاز 📷)" oninput="this.style.height='44px'; this.style.height=this.scrollHeight+'px'" onkeypress="if(event.key === 'Enter' && !event.shiftKey){ event.preventDefault(); logic.sendAIMessage(); }"></textarea>
                  <button onclick="logic.sendAIMessage()" style="background: linear-gradient(135deg, #7c3aed, #a78bfa); border: none; color: white; width: 44px; height: 44px; flex-shrink: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; margin-bottom: 2px; box-shadow: 0 0 15px rgba(124,58,237,0.4);">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="transform: translateX(-2px);"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                  </button>
              </div>
          </div>
      </div>
    `;
  },


  reports() {
    const logs = state.history.dailyLogs || [];
    const measurements = state.history.measurements || [];
    
    // Create a dictionary of measurements by date for quick lookup
    const measByDate = {};
    measurements.forEach(m => {
      if(m.date) measByDate[m.date] = m;
    });

    const grouped = {};
    logs.forEach(log => {
      if (!log.date) return;
      const parts = log.date.split("/");
      let month = "غير معروف", year = "";
      if (parts.length >= 2) {
        const d = new Date(log.date);
        if (!isNaN(d)) {
          const monthNames = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
          month = monthNames[d.getMonth()];
          year = d.getFullYear();
        }
      }
      const key = `${month} ${year}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(log);
    });

    const monthsHtml = Object.keys(grouped).length === 0 
      ? '<div class="text-center text-dim text-[12px] p-6 glass-card">لا توجد بيانات محفوظة للأشهر السابقة.</div>'
      : Object.keys(grouped).map(monthKey => {
        const monthLogs = grouped[monthKey];
        const avgWeight = (monthLogs.reduce((acc, l) => acc + parseFloat(l.weight || 0), 0) / monthLogs.length).toFixed(1);
        const avgCal = Math.round(monthLogs.reduce((acc, l) => acc + parseFloat(l.calories || 0), 0) / monthLogs.length);
        
        return `
          <div class="glass-card mb-4" style="border-right: 3px solid #fbbf24;">
            <div class="flex justify-between items-center mb-3 border-b pb-2" style="border-color: rgba(255,255,255,0.05);">
              <div class="font-bold text-white text-[15px]">📁 ملف شهر ${monthKey}</div>
              <button onclick="logic.deleteMonthReport('${monthKey}')" class="text-danger hover:bg-danger/20 transition-colors bg-danger/10 px-3 py-1 rounded text-[10px] font-bold">حذف التقرير</button>
            </div>
            
            <div class="grid grid-cols-2 gap-3 mb-3 text-center">
              <div class="p-3 rounded-lg border" style="background: rgba(0,0,0,0.3); border-color: rgba(255,255,255,0.05);">
                <div class="text-[11px] text-dim mb-1">متوسط الوزن</div>
                <div class="font-bold text-[16px] text-white">${avgWeight} كج</div>
              </div>
              <div class="p-3 rounded-lg border" style="background: rgba(0,0,0,0.3); border-color: rgba(255,255,255,0.05);">
                <div class="text-[11px] text-dim mb-1">متوسط السعرات</div>
                <div class="font-bold text-[16px]" style="color: #fbbf24;">${avgCal} سعرة</div>
              </div>
            </div>

            <details class="text-[11px] text-dim cursor-pointer outline-none group">
              <summary class="transition-colors p-2 rounded text-center font-bold outline-none select-none" style="background: rgba(255,255,255,0.05);">عرض سجل الأيام (${monthLogs.length} يوم) ▼</summary>
              <div class="mt-2 flex flex-col gap-1 overflow-y-auto no-scrollbar p-1" style="max-height: 350px;">
                ${monthLogs.map(l => {
                  const m = measByDate[l.date];
                  const measHtml = m && (m.waist || m.belly || m.arm) 
                    ? `<div class="grid grid-cols-3 gap-1 mt-2 pt-2 text-center text-[10px] text-white" style="border-top: 1px solid rgba(255,255,255,0.1);">
                         <div>خصر: <span class="font-bold" style="color: #a78bfa;">${m.waist||"--"}</span></div>
                         <div>بطن: <span class="font-bold" style="color: #a78bfa;">${m.belly||"--"}</span></div>
                         <div>ذراع: <span class="font-bold" style="color: #a78bfa;">${m.arm||"--"}</span></div>
                       </div>`
                    : '';
                    
                  const macrosHtml = l.p !== undefined ? 
                      `<div class="grid grid-cols-4 gap-1 mt-2 pt-2 text-center text-[10px] text-white" style="border-top: 1px solid rgba(255,255,255,0.1);">
                         <div>بروتين<br><span class="font-bold" style="color: #fbbf24;">${Math.round(l.p)}g</span></div>
                         <div>كارب<br><span class="font-bold" style="color: #fbbf24;">${Math.round(l.c)}g</span></div>
                         <div>دهون<br><span class="font-bold" style="color: #fbbf24;">${Math.round(l.f)}g</span></div>
                         <div>ألياف<br><span class="font-bold" style="color: #fbbf24;">${Math.round(l.fib||0)}g</span></div>
                       </div>` : '';
                  
                  return `
                  <div class="flex flex-col p-2 rounded mb-1" style="background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.05);">
                    <div class="flex justify-between items-center">
                      <span class="font-bold text-white">🗓️ ${l.date}</span>
                      <div class="flex gap-4">
                        <span class="font-bold" style="color: #fbbf24;">${Math.round(l.calories)} سعرة</span>
                        <span class="font-bold" style="color: #a78bfa;">${l.weight} كج</span>
                      </div>
                    </div>
                    ${macrosHtml}
                    ${measHtml}
                  </div>
                `}).join("")}
              </div>
            </details>
          </div>
        `;
      }).join("");

    return `
      <div class="p-4 pb-32">
        <div class="flex items-center gap-2 mb-4">
          <button onclick="router.navigate('dashboard')" class="bg-white/10 px-3 py-1 rounded text-white text-[12px]">◀ رجوع</button>
          <div class="text-xl font-bold" style="color:#fbbf24;">📈 التقارير الشهرية</div>
        </div>
        ${monthsHtml}
      </div>
    `;
  },

  medicine() {
    return `<div class="p-4 pb-32">
            <div class="text-xl font-bold mb-4">💊 سجل الدواء والمكملات</div>
            
            <div class="glass-card mb-4">
                <div class="flex justify-between items-center mb-3">
                    <div class="card-title mb-0 text-primary">إضافة دواء جديد</div>
                </div>
                <div class="flex flex-col gap-2 mb-2">
                    <div><label class="text-[9px] text-dim block mb-1">اسم الدواء</label><input type="text" id="med-name" placeholder="مثال: فيتامين سي"></div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="text-[9px] text-dim block mb-1">مرات باليوم</label>
                            <select id="med-doses" class="w-full p-2 bg-black/40 border border-white/10 rounded text-white" style="outline:none;">
                                <option value="1">مرة واحدة</option>
                                <option value="2">مرتين (كل 12 س)</option>
                                <option value="3">3 مرات (كل 8 س)</option>
                                <option value="4">4 مرات (كل 6 س)</option>
                            </select>
                        </div>
                        <div>
                            <label class="text-[9px] text-dim block mb-1">وقت الجرعة الأولى</label>
                            <!-- Scroll Drum Time Picker -->
                            <div id="med-time-display" onclick="logic.openTimePicker()" style="width:100%;padding:10px 12px;background:rgba(0,0,0,0.4);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:white;font-size:15px;font-weight:700;text-align:center;cursor:pointer;font-family:Cairo,sans-serif;display:flex;align-items:center;justify-content:center;">
                              <span id="med-time-val">&#9200; اختر الوقت</span>
                            </div>
                            <input type="hidden" id="med-time" value="">
                        </div>
                    </div>
                </div>
                <button onclick="logic.addMedicine()" class="btn-primary w-full mt-2">اضافة الدواء</button>
            </div>

            <div class="glass-card mb-4">
                <div class="card-title text-primary mb-3">قائمة الادوية</div>
                <div class="flex flex-col gap-2 no-scrollbar" style="max-height:320px; overflow-y:auto;">
                    ${(function(){ var grouped=(state.medicines||[]).reduce(function(acc,m,idx){var match=m.name.match(/^(.*?)(?:\s*\(جرعة\s*\d+\))?$/);var baseName=match?match[1].trim():m.name;if(!acc[baseName])acc[baseName]=[];acc[baseName].push(Object.assign({},m,{originalIdx:idx}));return acc;},{});if(Object.keys(grouped).length===0)return '<p class="text-center py-6 text-dim text-[11px]">لا توجد ادوية مضافة.</p>';return Object.keys(grouped).map(function(baseName){var items=grouped[baseName];return '<div class="mb-3 bg-black/40 rounded-xl border border-white/5 overflow-hidden"><div class="bg-primary/10 px-3 py-2 border-b border-primary/20"><span class="font-bold text-primary text-[13px]">'+baseName+'</span></div><div class="flex flex-col">'+items.map(function(m){return '<div class="p-3 border-b border-white/5 last:border-b-0 flex justify-between items-center bg-black/20"><div class="flex flex-col"><span class="text-[11px] font-bold text-white">جرعة</span><span class="text-[9px] text-[#fbbf24] mt-1 med-countdown font-mono font-bold" data-time="'+m.time+'">يتم الحساب...</span></div><div class="flex items-center gap-3"><span class="text-xs text-white" style="background:rgba(255,255,255,0.1);padding:3px 8px;border-radius:6px;font-weight:bold;">'+m.time+'</span><button onclick="logic.deleteMedicine('+m.originalIdx+')" style="background:none;border:none;color:var(--danger);font-size:0.95rem;cursor:pointer;padding:4px;">X</button></div></div>';}).join('')+'</div></div>';}).join('');})()}
                </div>
            </div>
        </div>`;
  },

  calculator() {
    const w = state.user.currentWeight || 70;
    const h = state.user.height || 170;
    const age = state.user.age || 25;
    const gender = state.user.gender || "male";
    
    // InBody Analysis
    const muscleMass = state.user.muscleMass || 0;
    const fatMass = state.user.fatMass || 0;
    
    let bodyFat = 0;
    if (fatMass > 0 && w > 0) bodyFat = (fatMass / w) * 100;
    let musclePct = 0;
    if (muscleMass > 0 && w > 0) musclePct = (muscleMass / w) * 100;
    
    const validFat = !isNaN(bodyFat) && bodyFat > 0;
    let fatMsg = "";
    let fatColor = "#38bdf8";
    if (validFat) {
      const bf = bodyFat;
      if (gender === 'male') {
         if (bf < 6) { fatMsg = "أساسي (خطر)"; fatColor = "#ef4444"; }
         else if (bf < 14) { fatMsg = "رياضي محترف"; fatColor = "#34d399"; }
         else if (bf < 18) { fatMsg = "لياقة بدنية"; fatColor = "#4ade80"; }
         else if (bf < 25) { fatMsg = "طبيعي / مقبول"; fatColor = "#fbbf24"; }
         else { fatMsg = "سمنة"; fatColor = "#ef4444"; }
      } else {
         if (bf < 14) { fatMsg = "أساسي (خطر)"; fatColor = "#ef4444"; }
         else if (bf < 21) { fatMsg = "رياضي محترف"; fatColor = "#34d399"; }
         else if (bf < 25) { fatMsg = "لياقة بدنية"; fatColor = "#4ade80"; }
         else if (bf < 32) { fatMsg = "طبيعي / مقبول"; fatColor = "#fbbf24"; }
         else { fatMsg = "سمنة"; fatColor = "#ef4444"; }
      }
    }

    const calData = getCaloriesDetails(w, h, age, state.user.activityLevel, gender);
    const target = state.user.goal === "cut" ? calData.cut : state.user.goal === "bulk" ? calData.bulk : calData.maintenance;
    const p = state.user.goal === "cut" ? 2.2 : state.user.goal === "bulk" ? 1.8 : 2.0;
    let prot = Math.round(w * p);
    if (prot * 4 > target * 0.40) prot = Math.round((target * 0.40) / 4);
    const fats = Math.round((target * 0.25) / 9);
    const carbs = Math.max(0, Math.round((target - prot * 4 - fats * 9) / 4));
    const fib = Math.round((target / 1000) * 14);

    return `
      <div class="p-4 pb-32">
        <div class="text-xl font-bold mb-4" style="color:var(--primary);text-shadow:0 0 10px rgba(167,139,250,0.5);">📊 تحليل مكونات الجسم (InBody)</div>
        
        <div class="glass-card mb-4">
          <div class="card-title text-[#fbbf24] mb-3">📌 إدخال بيانات InBody الشاملة</div>
          <div class="grid-2 gap-2 mb-2">
            <div><label class="text-[9px] text-dim block mb-1">كتلة العضلات (SMM) بالكيلو</label><input type="number" id="calc-muscle" placeholder="مثال: 35.5" step="0.1"></div>
            <div><label class="text-[9px] text-dim block mb-1">كتلة الدهون (BFM) بالكيلو</label><input type="number" id="calc-fat" placeholder="مثال: 15.2" step="0.1"></div>
            <div><label class="text-[9px] text-dim block mb-1">إجمالي المياه (TBW) بالكيلو</label><input type="number" id="calc-water" placeholder="مثال: 42.1" step="0.1"></div>
            <div><label class="text-[9px] text-dim block mb-1">مستوى الدهون الحشوية (Visceral)</label><input type="number" id="calc-visceral" placeholder="مثال: 6" step="1"></div>
            <div><label class="text-[9px] text-dim block mb-1">معدل الحرق الأساسي (BMR)</label><input type="number" id="calc-bmr" placeholder="مثال: 1650" step="1"></div>
          </div>
          <div class="flex items-center gap-2 mb-3 mt-2 px-2">
            <input type="checkbox" id="calc-use-bmr" ${state.user.useInbodyBmr ? 'checked' : ''}>
            <label for="calc-use-bmr" class="text-[10px] text-white">استخدام BMR الخاص بالـ InBody في حساب السعرات والماكروز بدلاً من الحساب التقليدي.</label>
          </div>
          <button onclick="logic.updateFatMeasurements()" class="btn-primary w-full shadow-[0_0_15px_rgba(167,139,250,0.4)]">تحديث ودمج بيانات InBody بالسعرات 🔄</button>
        </div>

        ${validFat ? `
        <div class="glass-card mb-4" style="border-right:3px solid ${fatColor}; background:linear-gradient(135deg, rgba(0,0,0,0.6), rgba(0,0,0,0.2));">
           <div class="flex justify-between items-center">
             <div>
               <div class="text-[12px] text-dim">نسبة الدهون (PBF)</div>
               <div class="text-3xl font-bold" style="color:${fatColor};">${bodyFat.toFixed(1)}%</div>
               <div class="text-[11px] font-bold mt-1" style="color:${fatColor};">${fatMsg}</div>
             </div>
             <div class="text-5xl opacity-80 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">⚖️</div>
           </div>
           <div class="mt-4 p-3 rounded-lg" style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);">
              <div class="flex justify-between items-center mb-2">
                <span class="text-[11px] text-dim">وزن الكتلة اللادهنية (عضلات، ماء، عظام):</span>
                <span class="font-bold text-white">${(w - fatMass).toFixed(1)} كجم</span>
              </div>
              <div class="flex justify-between items-center mb-2">
                <span class="text-[11px] text-dim">كتلة العضلات الهيكلية (SMM):</span>
                <span class="font-bold text-[#34d399]">${muscleMass.toFixed(1)} كجم (${musclePct.toFixed(1)}%)</span>
              </div>
              <div class="flex justify-between items-center mb-2">
                <span class="text-[11px] text-dim">إجمالي مياه الجسم (TBW):</span>
                <span class="font-bold text-[#60a5fa]">${state.user.tbw ? state.user.tbw + ' كجم' : 'غير مدخل'}</span>
              </div>
              <div class="flex justify-between items-center mb-2">
                <span class="text-[11px] text-dim">الدهون الحشوية (Visceral Fat):</span>
                <span class="font-bold ${state.user.visceralFat < 10 ? 'text-[#34d399]' : 'text-[#ef4444]'}">${state.user.visceralFat || 'غير مدخل'}</span>
              </div>
              <div class="flex justify-between items-center mb-3">
                <span class="text-[11px] text-dim">كتلة الدهون الصافية (BFM):</span>
                <span class="font-bold text-[#fbbf24]">${fatMass.toFixed(1)} كجم</span>
              </div>
              <button onclick="logic.clearFatMeasurements()" class="btn-secondary w-full" style="color:var(--danger); border-color:rgba(248,113,113,0.3);">🗑️ حذف بيانات InBody والرجوع للحسابات العادية</button>
           </div>
        </div>
        ` : `<div class="glass-card mb-4 text-center text-dim text-[11px]">يرجى إدخال قياسات العضل والدهون بالكيلو (من InBody) لمعرفة النتائج الدقيقة.</div>`}

        <div class="glass-card mb-4" style="border-right:3px solid var(--primary);">
           <div class="card-title text-primary mb-3">🔥 احتياجك اليومي المخصص (السعرات والماكروز)</div>
           <div class="flex justify-between items-center bg-black/40 p-3 rounded-lg mb-3">
             <span class="text-[13px] font-bold text-white">الهدف الحالي (${state.user.goal === 'cut' ? 'تنشيف' : state.user.goal === 'bulk' ? 'تضخيم' : 'ثبات'}):</span>
             <span class="text-[16px] font-black text-primary drop-shadow-[0_0_8px_rgba(167,139,250,0.5)]">${target} سعرة</span>
           </div>
           
           <div class="grid grid-cols-4 gap-2 text-center text-[11px]">
             <div class="p-2 bg-black/40 rounded-lg border border-white/5 shadow-inner">
                <div class="w-2 h-2 rounded-full mx-auto mb-1 bg-[#3b82f6] shadow-[0_0_5px_#3b82f6]"></div>
                <div class="text-dim mb-1">بروتين</div>
                <div class="font-bold text-white">${prot}g</div>
             </div>
             <div class="p-2 bg-black/40 rounded-lg border border-white/5 shadow-inner">
                <div class="w-2 h-2 rounded-full mx-auto mb-1 bg-[#eab308] shadow-[0_0_5px_#eab308]"></div>
                <div class="text-dim mb-1">كارب</div>
                <div class="font-bold text-white">${carbs}g</div>
             </div>
             <div class="p-2 bg-black/40 rounded-lg border border-white/5 shadow-inner">
                <div class="w-2 h-2 rounded-full mx-auto mb-1 bg-[#ef4444] shadow-[0_0_5px_#ef4444]"></div>
                <div class="text-dim mb-1">دهون</div>
                <div class="font-bold text-white">${fats}g</div>
             </div>
             <div class="p-2 bg-black/40 rounded-lg border border-white/5 shadow-inner">
                <div class="w-2 h-2 rounded-full mx-auto mb-1 bg-[#10b981] shadow-[0_0_5px_#10b981]"></div>
                <div class="text-dim mb-1">ألياف</div>
                <div class="font-bold text-white">${fib}g</div>
             </div>
           </div>
           
           <div class="mt-4 text-[10px] text-dim p-2 bg-black/30 rounded border border-white/5">
             💡 يتم حساب هذه القيم بناءً على أحدث التوصيات العلمية (ISSN و ACSM). هذه الأرقام تتحدث تلقائياً مع تغير وزنك أو هدفك.
           </div>
        </div>
      </div>
    `;
  },
};

// --- LOGIC ---
const logic = {
  updateFatMeasurements() {
    const muscle = document.getElementById("calc-muscle").value;
    const fat = document.getElementById("calc-fat").value;
    const water = document.getElementById("calc-water").value;
    const visceral = document.getElementById("calc-visceral").value;
    const bmr = document.getElementById("calc-bmr").value;
    const useBmr = document.getElementById("calc-use-bmr").checked;

    if (muscle !== "") state.user.muscleMass = parseFloat(muscle);
    if (fat !== "") state.user.fatMass = parseFloat(fat);
    if (water !== "") state.user.tbw = parseFloat(water);
    if (visceral !== "") state.user.visceralFat = parseFloat(visceral);
    if (bmr !== "") state.user.inbodyBmr = parseFloat(bmr);
    
    state.user.useInbodyBmr = useBmr;

    saveState();
    render();
    alert("تم دمج بيانات InBody وحساب السعرات والماكروز بناءً على التحديثات الجديدة بنجاح! 🚀");
  },

  clearFatMeasurements() {
    if (!confirm("هل أنت متأكد من حذف بيانات InBody والرجوع للحسابات العادية؟")) return;
    delete state.user.muscleMass;
    delete state.user.fatMass;
    delete state.user.tbw;
    delete state.user.visceralFat;
    delete state.user.inbodyBmr;
    state.user.useInbodyBmr = false;
    saveState();
    render();
  },

  openTimePicker() {
    document.getElementById('time-picker-overlay')?.remove();
    const now=new Date(), nowH=now.getHours();
    const initAP=nowH>=12?'PM':'AM';
    const init12=nowH%12===0?12:nowH%12;
    const initM=now.getMinutes(); // كل دقيقة — مش كل 5
    const hours=Array.from({length:12},(_,i)=>(i+1).toString().padStart(2,'0'));
    const mins=Array.from({length:60},(_,i)=>i.toString().padStart(2,'0')); // 0-59
    const aps=['AM','PM'], apAr={AM:'ص',PM:'م'};
    function drum(items,id,sm){
      return `<div style="position:relative;height:180px;overflow:hidden;flex:${sm?'0 0 60px':'1'};">
        <div style="position:absolute;top:50%;left:0;right:0;height:44px;margin-top:-22px;border-top:2px solid var(--primary);border-bottom:2px solid var(--primary);pointer-events:none;z-index:2;background:rgba(167,139,250,0.08);"></div>
        <div id="${id}" style="height:180px;overflow-y:scroll;scroll-snap-type:y mandatory;scrollbar-width:none;">
          <div style="height:68px;"></div>
          ${items.map(v=>`<div data-val="${v}" style="height:44px;display:flex;align-items:center;justify-content:center;font-size:${sm?19:26}px;font-weight:900;color:rgba(255,255,255,0.25);scroll-snap-align:center;font-family:Cairo,sans-serif;transition:all 0.15s;">${sm?(apAr[v]||v):v}</div>`).join('')}
          <div style="height:68px;"></div>
        </div>
      </div>`;
    }
    const ov=document.createElement('div');
    ov.id='time-picker-overlay';
    ov.style.cssText='position:fixed;inset:0;z-index:9999999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-end;justify-content:center;';
    ov.innerHTML=`<div style="width:100%;max-width:420px;background:linear-gradient(160deg,#1e293b,#0f172a);border-radius:28px 28px 0 0;padding:24px 20px 36px;border-top:2px solid rgba(167,139,250,0.35);box-shadow:0 -24px 80px rgba(0,0,0,0.6);">
      <div style="width:40px;height:4px;background:rgba(255,255,255,0.15);border-radius:99px;margin:0 auto 18px;"></div>
      <div style="text-align:center;font-size:14px;font-weight:900;color:rgba(255,255,255,0.6);margin-bottom:18px;">⏰ اختر وقت الدواء</div>
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:24px;direction:ltr;">
        ${drum(aps,'drum-ap',true)}
        <div style="font-size:26px;font-weight:900;color:var(--primary);flex-shrink:0;">:</div>
        ${drum(mins,'drum-mn',false)}
        <div style="width:6px;flex-shrink:0;"></div>
        ${drum(hours,'drum-hr',false)}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button onclick="document.getElementById('time-picker-overlay').remove()" style="padding:15px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.1);border-radius:16px;color:rgba(255,255,255,0.7);font-size:15px;font-weight:700;cursor:pointer;font-family:Cairo,sans-serif;">إلغاء</button>
        <button id="tp-ok" style="padding:15px;background:var(--primary);border:none;border-radius:16px;color:white;font-size:15px;font-weight:900;cursor:pointer;font-family:Cairo,sans-serif;box-shadow:0 4px 20px rgba(124,58,237,0.4);">✓ تأكيد</button>
      </div>
    </div>`;
    document.body.appendChild(ov);
    function hi(d){const c=d.scrollTop+90;d.querySelectorAll('[data-val]').forEach(el=>{const n=Math.abs(el.offsetTop-c+22)<28;el.style.color=n?'#fff':'rgba(255,255,255,0.2)';el.style.transform=n?'scale(1.12)':'scale(0.92)';});}
    setTimeout(()=>{
      const set=(id,i)=>{const d=document.getElementById(id);if(d){d.scrollTop=Math.max(0,i)*44;hi(d);}};
      set('drum-hr',init12-1);
      set('drum-mn',initM); // كل دقيقة
      set('drum-ap',initAP==='AM'?0:1);
      ['drum-hr','drum-mn','drum-ap'].forEach(id=>{const d=document.getElementById(id);if(d)d.addEventListener('scroll',()=>hi(d),{passive:true});});
      document.getElementById('tp-ok').addEventListener('click',()=>{
        const hD=document.getElementById('drum-hr');
        const mD=document.getElementById('drum-mn');
        const aD=document.getElementById('drum-ap');
        const hi2=Math.max(0,Math.min(Math.round(hD.scrollTop/44),11));
        const mi2=Math.max(0,Math.min(Math.round(mD.scrollTop/44),59)); // 0-59
        const ai2=Math.max(0,Math.min(Math.round(aD.scrollTop/44),1));
        const h12=hi2+1, mVal=mi2, isPM=ai2===1; // mVal الآن هو رقم الدقيقة مباشرة
        let h24=h12%12; if(isPM)h24+=12;
        const tv=`${h24.toString().padStart(2,'0')}:${mVal.toString().padStart(2,'0')}`;
        const dv=`${h12.toString().padStart(2,'0')}:${mVal.toString().padStart(2,'0')} ${isPM?'م':'ص'}`;
        document.getElementById('med-time').value=tv;
        const sp=document.getElementById('med-time-val');
        if(sp)sp.textContent=`⏰ ${dv}`;
        ov.remove();
      });
    },60);
  },

  startFasting(h, mode) {
    const endTime = mode === 'countdown' && h > 0 ? new Date(Date.now() + h * 3600000).toISOString() : null;
    state.fasting = {
      ...state.fasting,
      isFasting: true,
      startTime: Date.now(),
      targetHours: h || 0,
      mode: mode || 'open',
      notified: false,
      endTime: endTime
    };
    document.body.classList.add("fasting-mode-active");
    // Request notification permission if countdown
    if (mode === 'countdown' && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().then(() => syncAlarmsToSW());
    }
    saveState();
    syncAlarmsToSW(); // Sync fasting alarm to Service Worker
    render();
    this.startTimerInterval();
  },
  stopFasting() {
    if (state.fasting.isFasting) {
      const diff = Date.now() - state.fasting.startTime;
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      state.fasting.lastDuration = `${h} ساعة و ${m} دقيقة`;
    }
    state.fasting.isFasting = false;
    document.body.classList.remove("fasting-mode-active");
    saveState();
    if (window.fInt) clearInterval(window.fInt);
    render();
  },
  startTimerInterval() {
    if (window.fInt) clearInterval(window.fInt);
    
    // Run once immediately to avoid 1-second delay in UI
    const tick = () => {
      const el = document.getElementById("fast-timer");
      const pg = document.getElementById("fast-progress");
      if (el && state.fasting.isFasting) {
        const mode = state.fasting.mode || 'open';
        let displayDiff = 0;
        let progressPercent = 0;

        if (mode === 'open') {
            displayDiff = Date.now() - state.fasting.startTime;
        } else {
            const targetMs = state.fasting.startTime + (state.fasting.targetHours * 3600000);
            displayDiff = targetMs - Date.now();
            
            if (displayDiff <= 0) {
                displayDiff = 0;
                progressPercent = 100;
                
                if (!state.fasting.notified) {
                    state.fasting.notified = true;
                    saveState();
                    
                    // Play Fasting Alarm (Chime)
                    try {
                        const ctx = new (window.AudioContext || window.webkitAudioContext)();
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.connect(gain); gain.connect(ctx.destination);
                        osc.type = 'sine'; // Smooth tone
                        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
                        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.2); // E5
                        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.4); // G5
                        osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.6); // C6
                        gain.gain.setValueAtTime(0, ctx.currentTime);
                        gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.1);
                        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
                        osc.start(ctx.currentTime);
                        osc.stop(ctx.currentTime + 1.5);
                    } catch(e) {}
                    
                    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
                        new Notification("🎉 هدف الصيام اكتمل!", { body: "عاش يا بطل! لقد حققت هدف الصيام المتقطع بنجاح.", icon: "icons/icon-192.png" });
                    }
                    setTimeout(() => alert("🎉 عاش يا بطل! لقد أكملت هدف الصيام الخاص بك بنجاح! وقت الأكل!"), 100);
                }
            } else {
                const totalTargetMs = state.fasting.targetHours * 3600000;
                const elapsedMs = Date.now() - state.fasting.startTime;
                progressPercent = Math.min(100, (elapsedMs / totalTargetMs) * 100);
            }
            if (pg) pg.style.width = progressPercent + "%";
        }

        const hh = Math.floor(displayDiff / 3600000);
        const mm = Math.floor((displayDiff % 3600000) / 60000);
        const ss = Math.floor((displayDiff % 60000) / 1000);
        el.innerText = `${hh.toString().padStart(2, "0")}:${mm.toString().padStart(2, "0")}:${ss.toString().padStart(2, "0")}`;
      }
    };
    
    tick(); // fire immediately
    window.fInt = setInterval(tick, 1000);
  },
  addFoodLog(n, g, c, p, cb, f, fb, m, pi) {
    if (!g || g <= 0) return;
    const cal = Math.round((g * c) / 100);
    state.daily.foodLogs.push({
      name: n,
      calories: cal,
      weight: g,
      p: (g * p) / 100,
      c: (g * cb) / 100,
      f: (g * f) / 100,
      fib: (g * fb) / 100,
      mealType: state.currentMealType,
    });

    if (!state.recentFoods) state.recentFoods = [];
    state.recentFoods = state.recentFoods.filter(r => r.name !== n);
    state.recentFoods.unshift({ name: n, c100: c, p100: p, cb100: cb, f100: f, fib100: fb, m: m, pi: pi, mealType: state.currentMealType });
    if (state.recentFoods.length > 50) state.recentFoods.pop();

    state.daily.caloriesConsumed += cal;
    state.daily.protein += (g * p) / 100;
    state.daily.carbs += (g * cb) / 100;
    state.daily.fats += (g * f) / 100;
    state.daily.fiber += (g * fb) / 100;
    saveState();
    render();
  },
  addMedicine() {
    const n = document.getElementById("med-name").value.trim();
    const t = document.getElementById("med-time").value;
    const dElem = document.getElementById("med-doses");
    const doses = dElem ? parseInt(dElem.value) : 1;

    if (!n || !t) {
      alert('يرجى إدخال اسم الدواء والوقت');
      return;
    }

    state.medicines = state.medicines || [];
    let [h, m] = t.split(":").map(Number);
    const intervalHrs = 24 / doses;

    for (let i = 0; i < doses; i++) {
      let curH = Math.floor(h + (i * intervalHrs)) % 24;
      let timeStr = `${curH.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
      let doseSuffix = doses > 1 ? ` (جرعة ${i + 1})` : "";

      // حساب التوقيت UTC (للإشعارات عبر السيرفر)
      const utcOffsetMin = new Date().getTimezoneOffset();
      const localMin = curH * 60 + m;
      const utcMin = (localMin + utcOffsetMin + 1440) % 1440;
      const utcTimeStr = `${Math.floor(utcMin / 60).toString().padStart(2, '0')}:${(utcMin % 60).toString().padStart(2, '0')}`;

      state.medicines.push({ name: n + doseSuffix, time: timeStr, utcTime: utcTimeStr, notified: false });
    }

    // طلب إذن الإشعارات بشكل منفصل (لا يوقف الحفظ)
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().then(p => {
        if (p === 'granted') registerPushAndSync();
      });
    } else if (Notification.permission === 'granted') {
      registerPushAndSync();
    }

    saveState();
    syncAlarmsToSW(); // Sync new alarms to Service Worker
    render();
  },
  deleteMedicine(idx) {
    if (confirm("حذف هذا الدواء؟")) {
      state.medicines.splice(idx, 1);
      saveState();
      syncAlarmsToSW(); // Update SW alarms
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        registerPushAndSync();
      }
      render();
    }
  },
  downloadWorkoutReport(period) {
    if (!window.GMEngine?.getPeriodWorkoutSummary) return;
    const days = period === "monthly" ? 30 : 7;
    const summary = window.GMEngine.getPeriodWorkoutSummary(state, days);
    const payload = {
      generatedAt: new Date().toISOString(),
      period,
      days,
      user: {
        goal: state.user.goal || "cut",
        weight: state.user.currentWeight || null,
        activityLevel: state.user.activityLevel || "moderate",
      },
      summary,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `gm-workout-${period}-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  saveFoodLog(n, cal, p, c, f, fib) {
    // Fast swipe add
    state.daily.foodLogs.push({
      name: n,
      calories: cal,
      weight: 100,
      p,
      c,
      f,
      fib,
      mealType: state.currentMealType,
    });
    state.daily.caloriesConsumed += cal;
    state.daily.protein += p;
    state.daily.carbs += c;
    state.daily.fats += f;
    state.daily.fiber += fib;
    saveState();
    render();
  },
  deleteFoodLog(idx) {
    const item = state.daily.foodLogs[idx];
    if (!item) return;
    state.daily.caloriesConsumed = Math.max(0, state.daily.caloriesConsumed - (item.calories || 0));
    state.daily.protein = Math.max(0, state.daily.protein - (item.p || 0));
    state.daily.carbs = Math.max(0, state.daily.carbs - (item.c || 0));
    state.daily.fats = Math.max(0, state.daily.fats - (item.f || item.fats || 0));
    state.daily.fiber = Math.max(0, state.daily.fiber - (item.fib || 0));
    state.daily.foodLogs.splice(idx, 1);
    saveState();
    render();
  },
  startSmartRestTimer() {
    if (window.rInt) clearInterval(window.rInt);
    let time = 90; // Default 1:30
    let floatBox = document.getElementById("smartTimerFloat");
    if (!floatBox) {
      floatBox = document.createElement("div");
      floatBox.id = "smartTimerFloat";
      floatBox.className = "smart-timer-float";
      floatBox.innerHTML = `
                <div class="text-xs font-bold whitespace-nowrap text-primary">⏳ راحة: <span id="rTime">01:30</span></div>
                <button onclick="this.parentElement.classList.remove('active'); clearInterval(window.rInt);" class="text-danger text-[9px] border border-danger/20 rounded px-2">إلغاء</button>
            `;
      document.body.appendChild(floatBox);
    }
    floatBox.classList.add("active");
    const updateText = () => {
      const m = Math.floor(time / 60);
      const s = time % 60;
      document.getElementById("rTime").innerText =
        `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    };
    updateText();
    window.rInt = setInterval(() => {
      time--;
      updateText();
      if (time <= 0) {
        clearInterval(window.rInt);
        floatBox.classList.remove("active");
        alert("انتهى وقت الراحة، استعد للجولة القادمة!");
      }
    }, 1000);
  },
  // ══ 🌅 MORNING BRIEF — ملخص صباحي ذكي ══
  async generateMorningBrief() {
    router.navigate('ai');
    await new Promise(r => setTimeout(r, 300));
    const calData = getCaloriesDetails(state.user.currentWeight, state.user.height, state.user.age, state.user.activityLevel, state.user.gender);
    const target = state.user.goal === 'cut' ? calData.cut : state.user.goal === 'bulk' ? calData.bulk : calData.maintenance;
    const bank = Math.round(state.history.weeklyBank || 0);
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'صباح الخير' : hour < 17 ? 'مساء الخير' : 'مساء النور';
    const msg = `${greeting} يا بطل! 🌅 اعطني ملخص يومي شامل:
1️⃣ خطة وجبات اليوم الثلاث (فطار غداء عشاء) بسعرات ${Math.round(target)} مع تنويع حقيقي
2️⃣ تمرين اليوم المقترح لعضلة ${state.workoutTodayMuscle || 'صدر'} (3-4 تمارين مع أوزان مقترحة)
3️⃣ هدف الماء ${state.user.waterTarget || 3}L موزع على ساعات اليوم
4️⃣ نصيحة تغذية واحدة مميزة اليوم
البنك: ${bank > 0 ? '+' : ''}${bank} سعرة. اختار الوجبات من قاعدة بيانات التطبيق وكن سفاحاً!`;
    const input = document.getElementById('ai-msg-input');
    if (input) { input.value = msg; logic.sendAIMessage(); }
    state.morningBrief = { date: new Date().toLocaleDateString(), shown: true };
    saveState();
  },

  // ══ 📅 WEEK PLAN — خطة وجبات أسبوعية بالـ AI ══
  async generateWeekPlan() {
    router.navigate('ai');
    await new Promise(r => setTimeout(r, 300));
    const calData = getCaloriesDetails(state.user.currentWeight, state.user.height, state.user.age, state.user.activityLevel, state.user.gender);
    const target = state.user.goal === 'cut' ? calData.cut : state.user.goal === 'bulk' ? calData.bulk : calData.maintenance;
    const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const msg = `أريد خطة وجبات أسبوعية كاملة (7 أيام) بـ ${Math.round(target)} سعرة يومياً.
هدف: ${state.user.goal === 'cut' ? 'تنشيف وخسارة دهون' : state.user.goal === 'bulk' ? 'تضخيم وبناء عضل' : 'ثبات وصحة'}
الأيام: ${days.join(' — ')}
المطلوب لكل يوم: فطار + غداء + عشاء + سناك (اختياري)
شروط: تنوع حقيقي — لا تكرر نفس الوجبة في أسبوع واحد. استخدم كل أنواع البروتين والكارب المتاحة.
رتب الجدول في جدول واضح وسفاحي! 🔥`;
    const input = document.getElementById('ai-msg-input');
    if (input) { input.value = msg; logic.sendAIMessage(); }
  },

  addExerciseToPlan(exerciseId) {

    if (!window.GMEngine) return;
    window.GMEngine.addExerciseToPlan(state, exerciseId);
    saveState();
    render();
  },
  toggleWorkoutFavorite(exerciseId) {
    if (!window.GMEngine) return;
    const isFav = window.GMEngine.toggleFavorite(state, exerciseId);
    saveState();
    render();
    if (isFav) {
      alert("تمت إضافة التمرين للمفضلة ⭐");
    }
  },
  setWorkoutTab(tabId) {
    state.currentWorkoutTab = tabId;
    saveState();
    render();
  },
  setWorkoutTodayMuscle(muscle) {
    state.workoutTodayMuscle = muscle;
    saveState();
    render();
  },
  setWorkoutTodayLevel(level) {
    state.workoutTodayLevel = level;
    saveState();
    render();
  },
  setWorkoutTodayPlace(place) {
    state.workoutTodayPlace = place;
    saveState();
    render();
  },
  clearWorkoutPlan() {
    if (!confirm("تفريغ كل التمارين من خطتك الحالية؟")) return;
    state.workouts.myPlan = [];
    saveState();
    render();
  },
  autoFillPlanForTodayMuscle() {
    const m = state.workoutTodayMuscle || "chest";
    if (!window.GMEngine) return;
    const place = state.workoutTodayPlace || "all";
    const picks = window.GMEngine.buildSmartPlan(state, { muscle: m, place, difficulty: "all" });
    saveState();
    render();
    alert(`تم تجهيز ${picks.length} تمرين لعضلة ${window.GMEngine.MUSCLE_LABELS[m] || m} ✅`);
  },
  applySuggestedPlan() {
    if (!window.GMEngine) return;
    const muscle = state.workoutTodayMuscle || "chest";
    const place = state.workoutTodayPlace || "all";
    const level = state.workoutTodayLevel || "beginner";
    const out = window.GMEngine.buildLevelSuggestion(state, { muscle, place, level });
    saveState();
    render();
    alert(`تم تطبيق المقترح: ${out.picked.length}/${out.count} تمارين لعضلة ${window.GMEngine.MUSCLE_LABELS[muscle] || muscle}`);
  },
  applySuggestedForMuscle(muscle) {
    if (!window.GMEngine) return;
    const place = state.workoutTodayPlace || "all";
    const level = state.workoutTodayLevel || "beginner";
    state.workoutTodayMuscle = muscle;
    const out = window.GMEngine.buildLevelSuggestion(state, { muscle, place, level });
    saveState();
    render();
    alert(`تم تطبيق المقترح لعضلة ${window.GMEngine.MUSCLE_LABELS[muscle] || muscle}: ${out.picked.length} تمارين`);
  },
  askGymAI(promptText) {
    router.navigate("ai_coach");
    setTimeout(() => {
      const input = document.getElementById("ai-msg-input");
      if (!input) return;
      input.value = promptText;
      logic.sendAIMessage();
    }, 120);
  },
  startWorkoutSession() {
    if (!window.GMEngine) return;
    const m = state.workoutTodayMuscle || "chest";
    const muscleLabel = window.GMEngine.MUSCLE_LABELS[m] || m;
    const label = prompt("اسم الجلسة", `جلسة ${muscleLabel}`) || `جلسة ${muscleLabel}`;
    window.GMEngine.startSession(state, label);
    saveState();
    render();
  },
  finishWorkoutSession() {
    if (!window.GMEngine) return;
    const out = window.GMEngine.finishSession(state);
    saveState();
    render();
    if (out) alert(`تم إنهاء الجلسة ✅\nالمدة: ${out.durationMin} دقيقة\nالحجم: ${Math.round(out.tonnage)} كجم`);
  },
  saveWorkoutSet(exerciseId, setIndex) {
    if (!window.GMEngine) return;
    const weight = Number(document.getElementById(`w_${exerciseId}_${setIndex}_w`)?.value || 0);
    const reps = 1;
    const rpe = 0;
    const restSec = 90;
    window.GMEngine.saveSetInSession(state, exerciseId, setIndex, { weight, reps, rpe, restSec });
    logic.startSmartRestTimer();
    saveState();
  },
  saveWeight(ex, i, v) {
    if (!state.workouts[ex]) state.workouts[ex] = ["", "", ""];
    state.workouts[ex][i] = v;

    // Update muscle fatigue
    const catName = WORKOUT_DATA[state.currentWorkoutCat]?.category || "";
    if (
      catName.includes("بوش") ||
      catName.includes("صدر") ||
      catName.includes("أكتاف")
    ) {
      state.workouts.heatmap["صدر"] = Math.min(
        100,
        (state.workouts.heatmap["صدر"] || 0) + 3,
      );
      state.workouts.heatmap["أكتاف"] = Math.min(
        100,
        (state.workouts.heatmap["أكتاف"] || 0) + 2,
      );
      state.workouts.heatmap["ترايسبس"] = Math.min(
        100,
        (state.workouts.heatmap["ترايسبس"] || 0) + 1.5,
      );
    } else if (catName.includes("بول") || catName.includes("ظهر")) {
      state.workouts.heatmap["ظهر"] = Math.min(
        100,
        (state.workouts.heatmap["ظهر"] || 0) + 3,
      );
      state.workouts.heatmap["بايسبس"] = Math.min(
        100,
        (state.workouts.heatmap["بايسبس"] || 0) + 2,
      );
    } else if (catName.includes("أرجل") || catName.includes("رجل")) {
      state.workouts.heatmap["أرجل"] = Math.min(
        100,
        (state.workouts.heatmap["أرجل"] || 0) + 4,
      );
      state.workouts.heatmap["سمانة"] = Math.min(
        100,
        (state.workouts.heatmap["سمانة"] || 0) + 2,
      );
    }

    // Start rest timer automatically
    logic.startSmartRestTimer();

    saveState();
    render();
  },
  // ══ AI IMAGE UPLOAD — صورة للذكاء الاصطناعي ══
  _aiImageBase64: null,
  _aiImageMime: null,

  handleAIImageUpload(input) {
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      alert('الصورة كبيرة جداً! الحد الأقصى 4MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      const [header, b64] = dataUrl.split(',');
      const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
      logic._aiImageBase64 = b64;
      logic._aiImageMime   = mime;
      // Show preview
      const preview = document.getElementById('ai-img-preview');
      const thumb   = document.getElementById('ai-img-thumb');
      if (preview && thumb) {
        thumb.src = dataUrl;
        preview.style.display = 'block';
      }
    };
    reader.readAsDataURL(file);
  },

  clearAIImage() {
    logic._aiImageBase64 = null;
    logic._aiImageMime   = null;
    const preview = document.getElementById('ai-img-preview');
    const input   = document.getElementById('ai-img-input');
    if (preview) preview.style.display = 'none';
    if (input)   input.value = '';
  },

  async sendAIMessage() {

    const input = document.getElementById("ai-msg-input");
    if(!input) return;
    const msg = input.value.trim();
    const hasImg = !!(logic._aiImageBase64);
    if (!msg && !hasImg) return; // يسمح بإرسال صورة بدون نص
    const displayMsg = msg || '📸 صورة مرسلة';

    if (!state.aiChat) state.aiChat = [];
    state.aiChat.push({ role: 'user', text: displayMsg.replace(/</g, '&lt;').replace(/>/g, '&gt;') });
    saveState();
    
    const chatBox = document.getElementById("ai-chat-box");
    // User message bubble — with optional image preview
    const imgHtml = hasImg && document.getElementById('ai-img-thumb')?.src
      ? `<img src="${document.getElementById('ai-img-thumb').src}" style="max-width:180px;border-radius:12px;margin-bottom:6px;display:block;">` : '';
    chatBox.innerHTML += `<div style="background:rgba(255,255,255,0.08);backdrop-filter:blur(5px);color:white;padding:14px;border-radius:20px;border-top-left-radius:0;align-self:flex-end;max-width:85%;font-size:14px;line-height:1.6;border:1px solid rgba(255,255,255,0.1);box-shadow:0 4px 10px rgba(0,0,0,0.2);">${imgHtml}${displayMsg.replace(/</g, "&lt;")}</div>`;
    input.value = "";
    input.style.height = '44px';
    // Clear image after showing preview in bubble
    const imgB64 = logic._aiImageBase64;
    const imgMime = logic._aiImageMime;
    logic.clearAIImage();
    setTimeout(() => chatBox.scrollTop = chatBox.scrollHeight, 50);

    const typingId = "typing-" + Date.now();
    // Typing indicator
    chatBox.innerHTML += `<div id="${typingId}" style="display:flex; gap: 10px; align-self: flex-start; max-width: 95%;">
        <div style="width: 30px; height: 30px; border-radius: 50%; background: linear-gradient(135deg, #7c3aed, #a78bfa); display: flex; flex-shrink:0; align-items: center; justify-content: center; font-size: 14px; margin-top: 5px; opacity: 0.7;">🤖</div>
        <div style="background: rgba(0,0,0,0.3); padding: 15px; border-radius: 20px; border-top-right-radius: 0; border: 1px solid rgba(124,58,237,0.2); display: flex; align-items: center; gap: 5px;">
            <span style="width: 6px; height: 6px; background: #a78bfa; border-radius: 50%; animation: pulse 1.5s infinite;"></span>
            <span style="width: 6px; height: 6px; background: #a78bfa; border-radius: 50%; animation: pulse 1.5s infinite; animation-delay: 0.2s"></span>
            <span style="width: 6px; height: 6px; background: #a78bfa; border-radius: 50%; animation: pulse 1.5s infinite; animation-delay: 0.4s"></span>
        </div>
    </div>`;
    setTimeout(() => chatBox.scrollTop = chatBox.scrollHeight, 50);

    try {
      // Calculate target calories using same logic as rest of app
      const _cD  = getCaloriesDetails(state.user.currentWeight, state.user.height, state.user.age, state.user.activityLevel, state.user.gender);
      const _gl  = state.user.goal || 'cut';
      const _tgt = _gl === 'cut' ? _cD.cut : _gl === 'bulk' ? _cD.bulk : _cD.maintenance;
      const _rem = Math.round(_tgt - state.daily.caloriesConsumed);

      const _bank = Math.round(state.history.weeklyBank || 0);
      const _actualRem = _rem + _bank;

      // Full system prompt (runs directly in browser — no server needed)
      const _prompt = `أنت (GM Coach) - مدرب لياقة بدنية محترف وخبير تغذية وطبيب رياضي متميز.
أسلوبك: محفز جداً، علمي دقيق، وتتحدث بلهجة مفهومة مع إيموجيهات 🚀🔥💪.

بيانات البطل:
- الوزن: ${state.user.currentWeight} كجم | الطول: ${state.user.height} سم | العمر: ${state.user.age} سنة
- الهدف: ${_gl} | السعرات المستهدفة اليومية: ${Math.round(_tgt)} | المتناولة اليوم: ${Math.round(state.daily.caloriesConsumed)}
- المتبقي الأساسي لليوم: ${_rem} سعرة
- بنك السعرات (من الأيام السابقة): ${_bank} سعرة (لو موجب=مسموح إضافي، لو سالب=تجاوز سابق يجب تعويضه)
- **المتبقي الفعلي (بعد حساب البنك): ${_actualRem} سعرة**
- الماكروز المستهلكة: بروتين ${Math.round(state.daily.protein)}g | كارب ${Math.round(state.daily.carbs)}g | دهون ${Math.round(state.daily.fats)}g

قواعد الرد الصارمة جداً (مهمة للغاية لعدم الخطأ الحسابي):
1. **دقة السعرات والماكروز**: 
   - السعرات الإجمالية للوجبة يجب أن تساوي رياضياً: (البروتين × 4) + (الكارب × 4) + (الدهون × 9). يمنع منعاً باتاً كتابة سعرات عشوائية.
   - استخدم القيم الغذائية الحقيقية (مثال: بيضة 50g=70س، صدر دجاج 100g=165س، زيت 10g=90س).
2. **توزيع الوجبات بناءً على المتبقي الفعلي**: 
   - لا تستخدم نسباً مئوية ثابتة عمياء. اقترح وجبة تتناسب منطقياً مع المتبقي الفعلي (${_actualRem} سعرة).
   - إذا كان المتبقي بالسالب أو قليل جداً، اقترح وجبات خفيفة أو ذكّره بأنه تجاوز هدفه.
   - إذا طلب استخدام "بنك السعرات"، اقتطع الوجبة من رصيد البنك الموجب، دون تخريب أساس اليوم.
   - لا تقترح كميات أكل ضخمة غير منطقية للبشر.
3. **أوزان دقيقة بالجرام فقط**:
   - يجب قياس كل شيء بالجرام (g) حصراً، حتى السوائل (كالزيت واللبن) يجب أن تكون بالجرام (يمنع استخدام مل).
4. **الإجابة المباشرة وزر التسجيل السحري**:
   - أعطِ الوجبة باختصار (الأوزان بالجرام) ثم ضع زر التسجيل.
   - [سجل: اسم الوجبة بالتفصيل والمكونات بالجرام | السعرات | البروتين | الكارب | الدهون | نوع الوجبة]
   - الأنواع المسموحة فقط: فطار، غداء، عشاء، سناكس.
5. **التفاصيل الإضافية**:
   - ضع الحسابات التفصيلية لكل مكون تحت سطر:
   ▼ تفاصيل إضافية
6. **انضباط غذائي صارم**:
   - يجب أن تكون السعرات المقترحة قريبة جداً من المتبقي الفعلي (فارق لا يتجاوز 20 سعرة صعوداً أو نزولاً ما لم يطلب المستخدم غير ذلك).
   - امنع الأرقام العشوائية: كل قيمة ماكروز يجب أن تكون منطقية وتنتج السعرات المذكورة بالحساب.
   - إذا كانت البيانات غير كافية (تفضيلات، حساسية، مكونات متاحة) اسأل سؤال توضيحي واحد قبل اقتراح الوجبة.
   - اقترح وجبات حقيقية سفاحة (مثلاً في الفطار: شوفان مع حليب ومكسرات، أو بيض مع توست أسمر) مرتبطة بمصادر أكل نظيفة وصحيحة من قاعدة بيانات التطبيق.

سؤال البطل: "${msg}"`;

      const workoutCtx = window.GMEngine ? window.GMEngine.getAIWorkoutContext(state) : null;
      const todayMuscle = state.workoutTodayMuscle || "chest";
      const todayPlace = state.workoutTodayPlace || "all";
      const candidates = window.GMEngine
        ? window.GMEngine
            .getExerciseLibrary()
            .filter((ex) => ex.primaryMuscle === todayMuscle && (todayPlace === "all" || ex.place === todayPlace))
            .slice(0, 24)
            .map((ex) => ex.name)
        : [];

      // حساب ما أُكل من كل وجبة
      const mealTypes = ['breakfast', 'lunch', 'dinner', 'snacks'];
      const mealKeyAr = { breakfast: 'فطار', lunch: 'غداء', dinner: 'عشاء', snacks: 'سناكس' };
      const eatenByMeal = {};
      mealTypes.forEach(mt => {
        const items = (state.daily.foodLogs || []).filter(l => (l.mealType || 'snacks') === mt);
        eatenByMeal[mealKeyAr[mt]] = {
          cal:   Math.round(items.reduce((s, l) => s + (l.calories || 0), 0)),
          prot:  Math.round(items.reduce((s, l) => s + (l.p || 0), 0)),
          carbs: Math.round(items.reduce((s, l) => s + (l.c || 0), 0)),
          fats:  Math.round(items.reduce((s, l) => s + (l.f || 0), 0)),
          fiber: Math.round(items.reduce((s, l) => s + (l.fib || 0), 0)),
        };
      });

      const _body2 = JSON.stringify({
        message: msg || 'حلل هذه الصورة',
        history: state.aiChat.slice(-6).map(h => ({ role: h.role, text: h.text })),
        imageBase64: imgB64 || null,
        imageMime:   imgMime || null,
        userData: {
          weight: state.user.currentWeight,
          height: state.user.height,
          age: state.user.age,
          gender: state.user.gender || 'male',
          goal: _gl,
          activityLevel: state.user.activityLevel || 'moderate',
          targetCalories: Math.round(_tgt),
          calories: Math.round(state.daily.caloriesConsumed),
          macros: { p: Math.round(state.daily.protein), c: Math.round(state.daily.carbs), f: Math.round(state.daily.fats) },
          bank: _bank,
          bmi: Math.round((state.user.currentWeight / Math.pow(state.user.height / 100, 2)) * 10) / 10,
          inbody: { 
            muscle: state.user.muscleMass || 0, 
            fat: state.user.fatMass || 0,
            water: state.user.tbw || 0,
            visceral: state.user.visceralFat || 0,
            bmr: state.user.inbodyBmr || 0
          },
          fasting: {
            isActive: state.user.isFasting ? true : false,
            allowsFish: state.user.fastingAllowsFish ? true : false
          },
          eatenByMeal,
          workoutContext: workoutCtx,
          todayMuscle,
          todayPlace,
          todayLevel: state.workoutTodayLevel || "beginner",
          availableExercises: candidates,
          foodDatabase: (() => {
            const lines = [];
            const data = typeof INITIAL_FOOD_DATA !== 'undefined' ? INITIAL_FOOD_DATA : {};
            for (const catKey in data) {
              for (const subCat in data[catKey]) {
                const items = data[catKey][subCat];
                if (!Array.isArray(items)) continue;
                items.forEach(item => {
                  const n = item.name.replace(/^[^\s]+\s/, '');
                  lines.push(`${n}: ${item.caloriesPer100g} (P${item.p} C${item.c} F${item.f} Fib${item.fib || 0})`);
                });
              }
            }
            if (state.customFoods && state.customFoods.length > 0) {
              state.customFoods.forEach(cf => {
                lines.push(`${cf.name}: ${cf.caloriesPer100g} (P${cf.p} C${cf.c} F${cf.f} Fib${cf.fib || 0})`);
              });
            }
            return lines.join(' | ');
          })()
        }
      });

      let reply = null;

      // BULLETPROOF AI CALL — 3 محاولات تلقائية مع زيادة المهلة
      const TIMEOUTS = [20000, 25000, 28000];
      let lastFetchError = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        // تحديث مؤشر الكتابة ليعكس رقم المحاولة
        const typingEl = document.getElementById(typingId);
        if (typingEl && attempt > 0) {
          const inner = typingEl.querySelector('div:last-child');
          if (inner) inner.innerHTML = `<span style="font-size:11px;color:rgba(255,255,255,0.5);">&#x1F504; محاولة ${attempt + 1}/3...</span><span style="width:6px;height:6px;background:#a78bfa;border-radius:50%;animation:pulse 1.5s infinite;"></span><span style="width:6px;height:6px;background:#a78bfa;border-radius:50%;animation:pulse 1.5s infinite;animation-delay:0.3s"></span>`;
        }
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), TIMEOUTS[attempt]);
          const nr = await fetch('/.netlify/functions/ai-coach', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: _body2,
            signal: controller.signal,
          });
          clearTimeout(timer);
          if (!nr.ok) throw new Error(`HTTP ${nr.status}`);
          const nd = await nr.json();
          if (nd.reply) { reply = nd.reply; break; }
          throw new Error(nd.error || 'رد فارغ');
        } catch (fetchErr) {
          lastFetchError = fetchErr;
          console.warn(`[AI] Attempt ${attempt + 1} failed: ${fetchErr.message}`);
          if (attempt < 2) await new Promise(r => setTimeout(r, 900 * (attempt + 1)));
        }
      }

      // إذا فشلت كل المحاولات — رد احتياطي حتى لا يتجمد التطبيق
      if (!reply) {
        const isTimeout = lastFetchError?.name === 'AbortError';
        reply = isTimeout
          ? `⚔️ سفاح هنا! السيرفر بطيء الحين.\n\n💡 وجبات جاهزة:\n• فطار: بيضتان + توست أسمر 30g + جبنة 30g ≈ 320 سعرة 🔥\n• غداء: صدر دجاج 150g + أرز 200g + سلطة ≈ 500 سعرة 🔥\n• عشاء: تونة 100g + بطاطس 150g ≈ 300 سعرة 🔥\n\n🔄 اضغط إرسال مرة ثانية وسفاح يرد خلال ثواني 💪`
          : `⚠️ مشكلة شبكة مؤقتة. سفاح دائماً هنا!\n• تأكد من الإنترنت 📶\n• اضغط إرسال مرة ثانية 🔄`;
      }




      // Use shared formatAIText helper (includes log buttons)
      const formattedReply = formatAIText(reply);

      const tEl = document.getElementById(typingId);
      if(tEl) tEl.remove();

      // AI message bubble
      chatBox.innerHTML += `<div style="display:flex;gap:10px;align-self:flex-start;max-width:95%;"><div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#7c3aed,#a78bfa);display:flex;flex-shrink:0;align-items:center;justify-content:center;font-size:14px;margin-top:5px;box-shadow:0 0 10px rgba(124,58,237,0.3);">&#129302;</div><div style="background:linear-gradient(135deg,rgba(124,58,237,0.15),rgba(0,0,0,0.6));padding:15px;border-radius:20px;border-top-right-radius:0;color:white;font-size:14px;line-height:1.6;border:1px solid rgba(124,58,237,0.3);box-shadow:0 5px 15px rgba(0,0,0,0.3);backdrop-filter:blur(5px);">${formattedReply}</div></div>`;
      
      // Save AI reply to persistent state (raw text, re-formatted on load)
      state.aiChat.push({ role: 'ai', text: reply });
      // Limit history to last 30 messages to avoid localStorage overflow
      if (state.aiChat.length > 30) state.aiChat = state.aiChat.slice(-30);
      saveState();

      setTimeout(() => chatBox.scrollTop = chatBox.scrollHeight, 50);
    } catch (e) {
      console.error(e);
      const tEl = document.getElementById(typingId);
      if(tEl) tEl.remove();
      
      let errMsg = e.message || "خطأ غير معروف";
      const retryMatch = errMsg.match(/retry in ([\d\.]+)s/i);
      let cdId = "cd-" + Date.now();
      let hasCountdown = false;
      let secs = 0;
      
      if (retryMatch) {
        secs = Math.ceil(parseFloat(retryMatch[1]));
        hasCountdown = true;
        errMsg = `⏳ البوت تلقى العديد من الرسائل.. برجاء الانتظار <span id="${cdId}" style="font-weight:900;color:#fbbf24;font-size:14px;padding:0 4px;">${secs}</span> ثانية ليعود للعمل.`;
      } else if (errMsg.includes('Quota exceeded') || errMsg.includes('429')) {
        secs = 60;
        hasCountdown = true;
        errMsg = `⏳ البوت تلقى العديد من الرسائل.. برجاء الانتظار <span id="${cdId}" style="font-weight:900;color:#fbbf24;font-size:14px;padding:0 4px;">${secs}</span> ثانية ليعود للعمل.`;
      } else {
        errMsg = `خطأ: ${errMsg}`;
      }

      chatBox.innerHTML += `<div style="background: rgba(239,68,68,0.2); color: #ef4444; padding: 15px; border-radius: 20px; border-top-right-radius: 0; align-self: flex-start; max-width: 85%; font-size: 12px; border: 1px solid rgba(239,68,68,0.3); line-height: 1.6;">${errMsg}</div>`;
      setTimeout(() => chatBox.scrollTop = chatBox.scrollHeight, 50);

      if (hasCountdown) {
        setTimeout(() => {
          const el = document.getElementById(cdId);
          if (!el) return;
          let s = secs;
          const intv = setInterval(() => {
            s--;
            const currentEl = document.getElementById(cdId);
            if (!currentEl) {
              clearInterval(intv);
              return;
            }
            if (s <= 0) {
              currentEl.innerHTML = "جاهز الآن! اضغط إرسال مجدداً ✅";
              currentEl.style.color = "#4ade80";
              clearInterval(intv);
            } else {
              currentEl.innerHTML = s;
            }
          }, 1000);
        }, 100);
      }
    }
  },
  
  logAIMeal(name, cal, p, c, f, fib, type, evt) {
    // Map Arabic meal names → mealType IDs
    const typeMap = { 'فطار': 'breakfast', 'غداء': 'lunch', 'عشاء': 'dinner', 'سناكس': 'snacks' };
    const mealType = typeMap[type.trim()] || 'snacks';
    const calN = parseFloat(cal) || 0;
    const pN   = parseFloat(p)   || 0;
    const cN   = parseFloat(c)   || 0;
    const fN   = parseFloat(f)   || 0;
    const fibN = parseFloat(fib) || 0;

    state.daily.foodLogs.push({ name: `🤖 ${name}`, calories: calN, weight: 100, p: pN, c: cN, f: fN, fib: fibN, mealType });
    state.daily.caloriesConsumed += calN;
    state.daily.protein  += pN;
    state.daily.carbs    += cN;
    state.daily.fats     += fN;
    state.daily.fiber    += fibN;
    
    // حفظ الوجبة في قاعدة البيانات الخاصة بالمستخدم لتسهيل إضافتها مستقبلاً
    if (!state.customFoods) state.customFoods = [];
    const mealName = `🤖 ${name}`;
    if (!state.customFoods.some(cf => cf.name === mealName)) {
      state.customFoods.push({
        name: mealName,
        caloriesPer100g: calN,
        p: pN,
        c: cN,
        f: fN,
        fib: fibN,
        category: "وجبات_الذكاء_الاصطناعي"
      });
    }

    saveState();

    // Visual feedback on the button (don't re-render full page — keeps chat)
    const btn = evt && evt.target ? evt.target.closest('button') : null;
    if (btn) {
      btn.innerHTML = '✅ تم التسجيل بنجاح!';
      btn.style.background = 'linear-gradient(135deg,rgba(52,211,153,0.3),rgba(16,185,129,0.2))';
      btn.style.borderColor = 'rgba(52,211,153,0.7)';
      btn.disabled = true;
    }
    // Update header calories widget only
    const hEl = document.getElementById('app-header');
    if (hEl) hEl.innerHTML = ui.header();
  },

  deleteMonthReport(monthKey) {
    if (!confirm(`هل أنت متأكد من حذف بيانات شهر ${monthKey}؟ لا يمكن التراجع عن هذا.`)) return;
    
    state.history.dailyLogs = (state.history.dailyLogs || []).filter(log => {
      const d = new Date(log.date);
      if (isNaN(d)) return true;
      const monthNames = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      return key !== monthKey;
    });
    
    saveState();
    render();
  },

  updateTrackWeight() {
    const w = document.getElementById("track-w").value;
    const waist = document.getElementById("track-waist").value;
    const belly = document.getElementById("track-belly").value;
    const arm = document.getElementById("track-arm").value;

    const rec = { date: new Date().toLocaleDateString() };
    if (w !== "") {
      state.user.currentWeight = parseFloat(w);
      rec.weight = state.user.currentWeight;
    }
    if (waist !== "") {
      state.user.waist = parseFloat(waist);
      rec.waist = state.user.waist;
    }
    if (belly !== "") {
      state.user.belly = parseFloat(belly);
      rec.belly = state.user.belly;
    }
    if (arm !== "") {
      state.user.arm = parseFloat(arm);
      rec.arm = state.user.arm;
    }

    state.history.measurements.push(rec);
    if (state.history.measurements.length > 30)
      state.history.measurements.shift();

    saveState();
    render();
  },
  searchFood(q) {
    const fl = document.getElementById("food-items-list");
    if (!q) {
      ui.renderFoodCategory(state.currentFoodCat);
      return;
    }
    const all = [];
    Object.values(INITIAL_FOOD_DATA).forEach((c) =>
      Array.isArray(c)
        ? all.push(...c)
        : Object.values(c).forEach((sc) => all.push(...sc)),
    );
    const res = [...all, ...state.customFoods].filter((f) =>
      f.name.includes(q),
    );
    ui.renderFoodItems(res, fl);
  },
  deleteMeasurement(idx) {
    if (confirm("حذف هذا السجل؟")) {
      state.history.measurements.splice(idx, 1);
      saveState();
      render();
    }
  },
  clearMeasurements() {
    if (confirm("حذف جميع سجلات القياسات؟")) {
      state.history.measurements = [];
      saveState();
      render();
    }
  },
  deleteCustomDrink(key) {
    if (!state.customDrinks) return;
    state.customDrinks = state.customDrinks.filter((d) => d.key !== key);
    saveState();
    render();
  },
  hideFood(name) {
    if (confirm(`هل أنت متأكد من إخفاء "${name}" في سلة المهملات؟`)) {
      state.deletedFoods = state.deletedFoods || [];
      if (!state.deletedFoods.includes(name)) {
        state.deletedFoods.push(name);
        saveState();
        if (router.current === "food") ui.renderFoodCategory(state.currentFoodCat);
      }
    }
  },
  restoreHiddenFood(name) {
    if (!state.deletedFoods) return;
    state.deletedFoods = state.deletedFoods.filter(f => f !== name);
    saveState();
    if (router.current === "food") ui.renderFoodCategory(state.currentFoodCat);
  },
  deleteCustomFood(name) {
    if (confirm("هل أنت متأكد من حذف هذا الصنف المخصص؟")) {
      state.customFoods = state.customFoods.filter((f) => f.name !== name);
      saveState();
      if (router.current === "food")
        ui.renderFoodCategory(state.currentFoodCat);
    }
  },
};

function render() {
  const main = document.getElementById("main-content");
  const h = document.getElementById("app-header");
  if (!main) return;

  if (h) h.innerHTML = ui.header(); // re-render header to update the calories widget

  if (router.current === "dashboard") main.innerHTML = ui.dashboard();
  else if (router.current === "food") {
    main.innerHTML = ui.food();
    ui.renderFoodCategory(state.currentFoodCat);
  } else if (router.current === "plan") main.innerHTML = ui.dailyPlan();
  else if (router.current === "workout") main.innerHTML = ui.workout();
  else if (router.current === "drinks") main.innerHTML = ui.drinks();
  else if (router.current === "medicine") {
    if (!ui.medicine) {
      main.innerHTML = ui.tracking();
    } else {
      main.innerHTML = ui.medicine();
    }
  }
  else if (router.current === "tracking") main.innerHTML = ui.tracking();
  else if (router.current === "calculator") main.innerHTML = ui.calculator();
  else if (router.current === "ai_coach") {
    main.innerHTML = ui.ai_coach();
    setTimeout(() => { const cb = document.getElementById('ai-chat-box'); if(cb) cb.scrollTop = cb.scrollHeight; }, 80);
  }
  else if (router.current === "reports") main.innerHTML = ui.reports();
  else if (router.current === "test") main.innerHTML = ui.testUpdate();

  // Resume Timer UI link if active
  if (state.fasting.isFasting) logic.startTimerInterval();

  // Init Chart
  if (router.current === "tracking" && window.Chart) {
    const logs = state.history.dailyLogs || [];
    try {
      // Weight Chart
      const ctx = document.getElementById("weightChart");
      if (ctx && logs.length > 0) {
        if (window.myChart) window.myChart.destroy();
        window.myChart = new Chart(ctx, {
          type: "line",
          data: {
            labels: logs.map((l) => { const p = l.date.split("/"); return p.length > 1 ? p[0] + "/" + p[1] : l.date; }),
            datasets: [{
              label: "الوزن (كجم)",
              data: logs.map((l) => l.weight || null),
              borderColor: "#38bdf8",
              backgroundColor: "rgba(56,189,248,0.1)",
              borderWidth: 2, fill: true, tension: 0.4,
              pointRadius: 3, pointBackgroundColor: "#fff",
              spanGaps: true,
            }],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { color: "#94a3b8", font: { size: 9 } } },
              y: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { color: "#94a3b8", font: { size: 9 } } },
            },
          },
        });
      }
      // Calories Chart
      const cCtx = document.getElementById("caloriesChart");
      if (cCtx && logs.length > 0) {
        if (window.myCalChart) window.myCalChart.destroy();
        window.myCalChart = new Chart(cCtx, {
          type: "line",
          data: {
            labels: logs.map((l) => { const p = l.date.split("/"); return p.length > 1 ? p[0] + "/" + p[1] : l.date; }),
            datasets: [{
              label: "السعرات المكتسبة",
              data: logs.map((l) => l.missed ? null : (l.calories || 0)),
              borderColor: "#fbbf24",
              backgroundColor: "rgba(251,191,36,0.1)",
              borderWidth: 2, fill: true, tension: 0.4,
              pointRadius: 3, pointBackgroundColor: "#fff",
              spanGaps: true,
            }],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { color: "#94a3b8", font: { size: 9 } } },
              y: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { color: "#94a3b8", font: { size: 9 } } },
            },
          },
        });
      }
    } catch(e) { console.warn("Tracking charts failed:", e?.message || e); }
  }

  if (router.current === "plan" && window.Chart) {
    try {
      const macroCtx = document.getElementById("macroSplitChart");
      if (macroCtx) {
        if (window.macroSplitChartRef) window.macroSplitChartRef.destroy();
        window.macroSplitChartRef = new Chart(macroCtx, {
          type: "doughnut",
          data: {
            labels: ["Protein", "Carbs", "Fats"],
            datasets: [{
              data: [Math.round(state.daily.protein || 0), Math.round(state.daily.carbs || 0), Math.round(state.daily.fats || 0)],
              backgroundColor: ["#3b82f6", "#eab308", "#ef4444"],
              borderWidth: 1,
            }],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { labels: { color: "#cbd5e1", font: { size: 10 } } } },
          },
        });
      }

      const mealCtx = document.getElementById("mealCaloriesChart");
      if (mealCtx) {
        if (window.mealCaloriesChartRef) window.mealCaloriesChartRef.destroy();
        const mealDefs = [
          { key: "breakfast", label: "فطور" },
          { key: "lunch", label: "غداء" },
          { key: "dinner", label: "عشاء" },
          { key: "snacks", label: "سناك" },
        ];
        const values = mealDefs.map((m) => Math.round((state.daily.foodLogs || []).filter((l) => (l.mealType || "snacks") === m.key).reduce((s, l) => s + (l.calories || 0), 0)));
        window.mealCaloriesChartRef = new Chart(mealCtx, {
          type: "bar",
          data: {
            labels: mealDefs.map((m) => m.label),
            datasets: [{
              data: values,
              backgroundColor: "rgba(167,139,250,0.55)",
              borderColor: "#a78bfa",
              borderWidth: 1.2,
              borderRadius: 8,
            }],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: "#cbd5e1", font: { size: 10 } }, grid: { color: "rgba(255,255,255,0.03)" } },
              y: { ticks: { color: "#cbd5e1", font: { size: 10 } }, grid: { color: "rgba(255,255,255,0.06)" } },
            },
          },
        });
      }
    } catch (e) {
      console.warn("Nutrition charts failed:", e?.message || e);
    }
  }

  if (router.current === "workout" && state.currentWorkoutTab === "progress" && window.Chart) {
    try {
      const weeklyMuscleVolume = window.GMEngine ? window.GMEngine.getWeeklyMuscleVolume(state).slice(0, 8) : [];
      const monthlySummary = window.GMEngine?.getPeriodWorkoutSummary ? window.GMEngine.getPeriodWorkoutSummary(state, 30) : { byMuscle: [] };
      const recentSessions = (state.workouts?.sessions || []).slice(0, 8).reverse();

      const mvCtx = document.getElementById("muscleVolumeChart");
      if (mvCtx) {
        if (window.muscleVolumeChartRef) window.muscleVolumeChartRef.destroy();
        window.muscleVolumeChartRef = new Chart(mvCtx, {
          type: "bar",
          data: {
            labels: weeklyMuscleVolume.map(([m]) => m),
            datasets: [{
              label: "الحجم الأسبوعي",
              data: weeklyMuscleVolume.map(([, v]) => Math.round(v)),
              backgroundColor: "rgba(124,58,237,0.45)",
              borderColor: "rgba(167,139,250,1)",
              borderWidth: 1.5,
              borderRadius: 8,
            }],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: 1000, easing: "easeOutQuart" },
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: "#cbd5e1", font: { size: 10 } }, grid: { color: "rgba(255,255,255,0.03)" } },
              y: { ticks: { color: "#cbd5e1", font: { size: 10 } }, grid: { color: "rgba(255,255,255,0.06)" } },
            },
          },
        });
      }

      const monthCtx = document.getElementById("monthlyVolumeChart");
      if (monthCtx) {
        if (window.monthlyVolumeChartRef) window.monthlyVolumeChartRef.destroy();
        window.monthlyVolumeChartRef = new Chart(monthCtx, {
          type: "bar",
          data: {
            labels: (monthlySummary.byMuscle || []).slice(0, 8).map(([m]) => m),
            datasets: [{
              label: "الحجم الشهري",
              data: (monthlySummary.byMuscle || []).slice(0, 8).map(([, v]) => Math.round(v)),
              backgroundColor: "rgba(251,191,36,0.45)",
              borderColor: "rgba(251,191,36,1)",
              borderWidth: 1.4,
              borderRadius: 8,
            }],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: 1200, easing: "easeOutQuart" },
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: "#cbd5e1", font: { size: 10 } }, grid: { color: "rgba(255,255,255,0.03)" } },
              y: { ticks: { color: "#cbd5e1", font: { size: 10 } }, grid: { color: "rgba(255,255,255,0.06)" } },
            },
          },
        });
      }

      const sdCtx = document.getElementById("sessionDurationChart");
      if (sdCtx) {
        if (window.sessionDurationChartRef) window.sessionDurationChartRef.destroy();
        window.sessionDurationChartRef = new Chart(sdCtx, {
          type: "line",
          data: {
            labels: recentSessions.map((s, i) => `جلسة ${i + 1}`),
            datasets: [{
              label: "مدة الجلسة",
              data: recentSessions.map((s) => s.durationMin || 0),
              borderColor: "#34d399",
              backgroundColor: "rgba(52,211,153,0.12)",
              fill: true,
              tension: 0.3,
              pointRadius: 3,
            }],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: 1100, easing: "easeOutQuart" },
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: "#cbd5e1", font: { size: 10 } }, grid: { color: "rgba(255,255,255,0.03)" } },
              y: { ticks: { color: "#cbd5e1", font: { size: 10 } }, grid: { color: "rgba(255,255,255,0.06)" } },
            },
          },
        });
      }
    } catch (e) {
      console.warn("Workout charts failed:", e?.message || e);
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const h = document.getElementById("app-header");
  if (h) h.innerHTML = ui.header();
  render();
  document
    .querySelectorAll(".nav-item")
    .forEach(
      (el) =>
        (el.onclick = () => router.navigate(el.getAttribute("data-page"))),
    );

  // Medicine Live Countdown Timer & Alarm
  setInterval(() => {
    const now = new Date();
    let hr = now.getHours().toString().padStart(2, "0");
    let min = now.getMinutes().toString().padStart(2, "0");
    const timeStr = `${hr}:${min}`;

    // CHECK ALARM
    if (state.medicines && state.medicines.length > 0) {
      let changed = false;
      state.medicines.forEach((m) => {
        if (m.time === timeStr && !m.notified) {
          m.notified = true;
          changed = true;
          try {
            // صوت منبه قوي ومتكرر
            function playMedChime() {
              const ctx = new (window.AudioContext || window.webkitAudioContext)();
              function playLoudBeep(freq, startT, duration) {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain); gain.connect(ctx.destination);
                osc.type = 'square'; // صوت مزعج وقوي (Square) بدلاً من الناعم
                osc.frequency.setValueAtTime(freq, startT);
                gain.gain.setValueAtTime(0, startT);
                gain.gain.linearRampToValueAtTime(1, startT + 0.05); // أعلى صوت
                gain.gain.setValueAtTime(1, startT + duration - 0.05);
                gain.gain.linearRampToValueAtTime(0, startT + duration);
                osc.start(startT); osc.stop(startT + duration);
              }
              // نمط منبه طوارئ قوي
              const notes = [1000, 1000, 1000, 1000];
              const t0 = ctx.currentTime;
              notes.forEach((f, i) => playLoudBeep(f, t0 + i * 0.25, 0.15));
              // تكرار قوي كل ثانية واحدة
              window._medChimeInterval = setInterval(() => {
                if (!window._medAlarmPlaying) { clearInterval(window._medChimeInterval); return; }
                const tn = ctx.currentTime;
                notes.forEach((f, i) => playLoudBeep(f, tn + i * 0.25, 0.15));
              }, 1000);
            }
            window._medAlarmPlaying = true;
            playMedChime();
            window.stopMedAlarm = function () {
              window._medAlarmPlaying = false;
              clearInterval(window._medChimeInterval);
            };

            let alarmModal = document.getElementById("med-alarm-modal");
            if (!alarmModal) {
              alarmModal = document.createElement("div");
              alarmModal.id = "med-alarm-modal";
              document.body.appendChild(alarmModal);
            }
            // تصميم وسط الشاشة بالكامل
            alarmModal.style.cssText = [
              "position:fixed", "inset:0", "z-index:2147483647",
              "display:flex", "align-items:center", "justify-content:center",
              "background:rgba(0,0,0,0.85)", "backdrop-filter:blur(8px)",
              "-webkit-backdrop-filter:blur(8px)", "padding:24px"
            ].join(";");
            alarmModal.innerHTML = `
              <div style="
                background:linear-gradient(135deg,#1e293b,#0f172a);
                border:2px solid #fbbf24;
                border-radius:24px;
                padding:32px 24px;
                text-align:center;
                width:100%;
                max-width:340px;
                box-shadow:0 0 60px rgba(251,191,36,0.4), 0 20px 60px rgba(0,0,0,0.5);
                animation: alarmPulse 1.5s ease-in-out infinite;
              ">
                <div style="font-size:56px; margin-bottom:12px; display:block;">⏰</div>
                <div style="font-size:16px; font-weight:900; color:#fbbf24; letter-spacing:1px; margin-bottom:6px;">حان وقت الدواء!</div>
                <div style="font-size:22px; font-weight:900; color:#fff; margin-bottom:4px;">💊 ${m.name}</div>
                <div style="font-size:11px; color:rgba(255,255,255,0.4); margin-bottom:28px;">${m.dose || ''} ${m.notes || ''}</div>
                <button onclick="
                  if(window.stopMedAlarm) window.stopMedAlarm();
                  document.getElementById('med-alarm-modal').style.display='none';
                " style="
                  width:100%; padding:16px;
                  background:linear-gradient(135deg,#dc2626,#b91c1c);
                  border:none; border-radius:14px;
                  color:white; font-size:16px; font-weight:900;
                  cursor:pointer; font-family:Cairo,sans-serif;
                  box-shadow:0 4px 20px rgba(220,38,38,0.4);
                ">✖ إيقاف التنبيه</button>
              </div>
              <style>
                @keyframes alarmPulse {
                  0%,100%{box-shadow:0 0 60px rgba(251,191,36,0.4),0 20px 60px rgba(0,0,0,0.5);}
                  50%{box-shadow:0 0 100px rgba(251,191,36,0.7),0 20px 60px rgba(0,0,0,0.5);}
                }
              </style>
            `;
            alarmModal.style.display = "flex";
          } catch (e) { }
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            if (navigator.serviceWorker && navigator.serviceWorker.ready) {
              navigator.serviceWorker.ready.then(function (registration) {
                registration.showNotification("⏰ وقت الدواء!", {
                  body: `حان وقت تناول: ${m.name}`,
                  icon: "icons/icon-192.png",
                  vibrate: [200, 100, 200, 100, 200, 100, 200],
                  requireInteraction: true,
                  tag: "med-alarm"
                });
              });
            } else {
              new Notification("⏰ وقت الدواء!", { body: `حان وقت تناول: ${m.name}` });
            }
          }
        } else if (m.time !== timeStr && m.notified) {
          m.notified = false; // reset for next day
          changed = true;
        }
      });
      if (changed) saveState();
    }

    // UPDATE UI COUNTDOWNS
    const els = document.querySelectorAll(".med-countdown");
    els.forEach((el) => {
      const t = el.getAttribute("data-time");
      if (!t) return;
      const [h, m] = t.split(":").map(Number);
      const target = new Date();
      target.setHours(h, m, 0, 0);
      let diff = target - now;
      if (diff < 0) {
        target.setDate(target.getDate() + 1); // Next day
        diff = target - now;
      }
      const hrs = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);

      let out = "متبقي: ";
      if (hrs > 0) out += `${hrs}س و `;
      out += `${mins}د و ${secs}ث`;
      el.innerHTML = `⏳ ${out}`;
    });
  }, 1000);
});

// ===================================================
// Service Worker Auto-Update: show banner to user
// ===================================================
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SW_UPDATED') {
      // تحديث تلقائي فوري عند وصول إصدار جديد
      window.location.reload();
    }
  });

  // كذلك عند تغيير الـ controller (SW جديد استلم)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    window.location.reload();
  });
}

function showUpdateBanner() {
  if (document.getElementById('sw-update-banner')) return;
  const banner = document.createElement('div');
  banner.id = 'sw-update-banner';
  banner.style.cssText = `
    position: fixed; top: 0; left: 0; right: 0; z-index: 999999;
    background: linear-gradient(135deg, #7c3aed, #4f46e5);
    color: white; text-align: center; padding: 14px 16px;
    font-family: Cairo, sans-serif; font-size: 14px; font-weight: 700;
    box-shadow: 0 4px 24px rgba(124,58,237,0.5);
    display: flex; align-items: center; justify-content: center; gap: 12px;
  `;
  banner.innerHTML = `
    <span>🚀 يوجد تحديث جديد للتطبيق!</span>
    <button onclick="window.location.reload(true)" style="
      background: white; color: #7c3aed; border: none; border-radius: 8px;
      padding: 6px 18px; font-weight: 900; font-family: Cairo,sans-serif;
      cursor: pointer; font-size: 13px;
    ">تحديث الآن ↻</button>
    <button onclick="document.getElementById('sw-update-banner').remove()" style="
      background: rgba(255,255,255,0.15); color: white; border: 1px solid rgba(255,255,255,0.3);
      border-radius: 8px; padding: 6px 12px; cursor: pointer; font-family: Cairo,sans-serif;
    ">لاحقاً</button>
  `;
  document.body.prepend(banner);
}

// ===================================================
// Web Push Registration — إشعارات حتى حين التطبيق مغلق
// ===================================================
const VAPID_PUBLIC_KEY = window.__GM_VAPID_PUBLIC_KEY__ || 'BAgREyERqeNx8Kks1jHaG50Vw8md-SbFlJoBkLP64nOJ4gx_M0l46FOlwmxeK3EdSJKnKbzIm8X5KZ7VJbHs2_0';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return new Uint8Array([...rawData].map(c => c.charCodeAt(0)));
}

async function registerPushAndSync() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.log('[Push] Not supported in this browser');
      return;
    }
    if (Notification.permission !== 'granted') return;

    const registration = await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription && VAPID_PUBLIC_KEY) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
      });
    }
    if (!subscription) return;

    if (!state.pushUserId) {
      state.pushUserId = 'user_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
      saveState();
    }

    const medicines = (state.medicines || []).map(m => ({
      name: m.name,
      utcTimes: [m.utcTime || m.time]
    }));

    await fetch('/.netlify/functions/save-push-subscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription, medicines, userId: state.pushUserId })
    });

    console.log('[Push] ✅ Subscription synced with server');
  } catch (err) {
    console.error('[Push] Error:', err);
  }
}

// ===================================================
// Service Worker Alarm Sync — منبهات الخلفية المحلية
// ===================================================
function syncAlarmsToSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready.then(registration => {
    // Sync medicine alarms
    const alarms = (state.medicines || []).map(m => ({
      id: m.name + '_' + m.time,
      time: m.time,
      title: m.name
    }));
    registration.active?.postMessage({ type: 'SYNC_ALARMS', alarms });

    // Sync fasting alarm (if countdown mode is active)
    if (state.fasting?.isFasting && state.fasting?.mode === 'countdown' && state.fasting?.endTime) {
      registration.active?.postMessage({
        type: 'SET_FASTING_ALARM',
        endTime: state.fasting.endTime
      });
    } else {
      registration.active?.postMessage({ type: 'CLEAR_FASTING_ALARM' });
    }

    console.log('[SW Sync] ✅ Alarms synced to Service Worker:', alarms.length, 'medicines');
  }).catch(e => console.error('[SW Sync] Error:', e));
}

// Listen for alarm triggers from Service Worker (background)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg) return;

    if (msg.type === 'MEDICINE_ALARM') {
      // SW triggered a medicine alarm while app was open — show in-app modal
      const med = (state.medicines || []).find(m => m.name === msg.name);
      if (med && !med.notified) {
        med.notified = true;
        saveState();
        // The existing setInterval check will handle the in-app UI alarm
      }
    }

    if (msg.type === 'FASTING_COMPLETE') {
      // Fasting timer completed in background
      if (state.fasting) {
        state.fasting.notified = true;
        saveState();
        render();
      }
    }

    if (msg.type === 'SW_UPDATED') {
      console.log('[SW] Updated to:', msg.version);
    }
  });
}

// Keep the Service Worker alive with periodic pings
setInterval(() => {
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ type: 'PING' });
  }
}, 25000); // every 25 seconds

// Sync alarms on load and whenever medicines change
window.addEventListener('load', () => {
  // Request notification permission if there are medicines
  if (state.medicines && state.medicines.length > 0) {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().then(p => {
        if (p === 'granted') {
          registerPushAndSync();
          syncAlarmsToSW();
        }
      });
    } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      setTimeout(() => {
        registerPushAndSync();
        syncAlarmsToSW();
      }, 2000);
    }
  }

  // Also sync fasting alarm
  if (state.fasting?.isFasting) {
    setTimeout(syncAlarmsToSW, 2500);
  }
});
