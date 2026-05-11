const INITIAL_FOOD_DATA = {
  vegetables: {
    "🥦 خضار عامة": [
      { name: "🥒 خيار", caloriesPer100g: 15, p: 0.7, c: 3.1, f: 0.1, fib: 0.5 },
      { name: "🍅 طماطم ", caloriesPer100g: 18, p: 0.9, c: 3.9, f: 0.2, fib: 1.2 },
      { name: "🥦 بروكلي", caloriesPer100g: 41, p: 2.8, c: 6.6, f: 0.4, fib: 2.6 },
      { name: "🥦 قرنبيط", caloriesPer100g: 25, p: 1.9, c: 5, f: 0.3, fib: 2 },
      { name: "🥕 جزر ", caloriesPer100g: 41, p: 0.9, c: 9.6, f: 0.2, fib: 2.8 },
      { name: "🍆 باذنجان ", caloriesPer100g: 25, p: 1, c: 5.9, f: 0.2, fib: 3 },
      { name: "🍆 باذنجان (مشوي)", caloriesPer100g: 35, p: 1.2, c: 8, f: 0.3, fib: 3.5 },
      { name: "🍄 فطر/مشروم", caloriesPer100g: 28, p: 3.1, c: 3.3, f: 0.3, fib: 1 },
      { name: "🥦 فجل", caloriesPer100g: 16, p: 0.7, c: 3.4, f: 0.1, fib: 1.6 },
      { name: "🥒 كوسة", caloriesPer100g: 16, p: 0.9, c: 3.1, f: 0.1, fib: 1.2 },
      { name: "🫘 فاصوليا خضراء (مسلوقة)", caloriesPer100g: 35, p: 1.8, c: 7, f: 0.2, fib: 3.4 },
      { name: "🫘 فاصوليا بيضاء (مسلوقة)", caloriesPer100g: 139, p: 9.7, c: 25, f: 0.5, fib: 6.3 },
      { name: "🫘 لوبيا (مسلوقة)", caloriesPer100g: 116, p: 7.7, c: 21, f: 0.5, fib: 6.5 },
      { name: "🌽 ذرة مسلوقة (بدون كوز)", caloriesPer100g: 111, p: 3.4, c: 21, f: 1.5, fib: 2.4 },
      { name: "🌽 ذرة مشوية (بدون كوز)", caloriesPer100g: 122, p: 3.5, c: 23, f: 1.8, fib: 2.6 },
    ],
    "🫑 فلفل": [
      { name: "🫑 فلفل أخضر", caloriesPer100g: 20, p: 0.9, c: 4.6, f: 0.2, fib: 1.7 },
      { name: "🫑 فلفل أصفر", caloriesPer100g: 27, p: 1, c: 6.3, f: 0.2, fib: 0.9 },
      { name: "🫑 فلفل أحمر", caloriesPer100g: 31, p: 1, c: 6, f: 0.3, fib: 2.1 },
      { name: "🌶️ فلفل حار", caloriesPer100g: 46, p: 1.9, c: 8.8, f: 0.4, fib: 1.5 },
    ],
    "🥗 ورقيات": [
      { name: "🥬 خس او خش الكابوتشا", caloriesPer100g: 16, p: 1.2, c: 3.2, f: 0.2, fib: 1.5 },
      { name: "🌿 جرجير", caloriesPer100g: 32, p: 2.6, c: 3.7, f: 0.7, fib: 1.6 },
      { name: "🌿 بقدونس", caloriesPer100g: 44, p: 3, c: 6.3, f: 0.8, fib: 3.3 },
      { name: "🌿 كزبرة", caloriesPer100g: 23, p: 2.1, c: 3.7, f: 0.5, fib: 2.8 },
      { name: "🌿 شبت", caloriesPer100g: 52, p: 3.5, c: 7, f: 1.1, fib: 2.1 },
    ],
    "🧅 بصليات": [
      { name: "🧅 بصل", caloriesPer100g: 40, p: 1.1, c: 9.3, f: 0.1, fib: 1.7 },
      { name: "🧅 بصل أخضر", caloriesPer100g: 38, p: 1.8, c: 7.3, f: 0.2, fib: 2.6 },
      { name: "🧄 ثوم", caloriesPer100g: 162, p: 6.4, c: 33, f: 0.5, fib: 2.1 },
    ],
    "🍳 طبيخ وتسبيكة": [
      { name: "🧂 مرقة دجاج", caloriesPer100g: 276, p: 15, c: 18, f: 16, fib: 0 },
      { name: "🥫 صلصة طماطم (معلبة)", caloriesPer100g: 29, p: 1.3, c: 5.5, f: 0.2, fib: 1.2 },
      { name: "🥘 صوص التسبيكة", caloriesPer100g: 90, p: 1.5, c: 8, f: 6, fib: 1.5 },
      { name: "🥘 بصارة", caloriesPer100g: 132, p: 6, c: 18, f: 4, fib: 5 },
      { name: "🍲 فاصوليا بالصلصة", caloriesPer100g: 96, p: 5.5, c: 14, f: 2, fib: 5 },
      { name: "🍲 لوبيا بالصلصة", caloriesPer100g: 95, p: 5.5, c: 14, f: 2, fib: 5 },
      { name: "🍲 بسلة وجزر بالصلصة", caloriesPer100g: 80, p: 3.5, c: 13, f: 2, fib: 3.5 },
      { name: "🍲 بامية بالتسبيكة", caloriesPer100g: 75, p: 2.5, c: 10, f: 3, fib: 3 },
      { name: "🍲 كوسة بالصلصة", caloriesPer100g: 55, p: 1.5, c: 8, f: 2, fib: 1.5 },
      { name: "🍲 سبانخ بالصلصة", caloriesPer100g: 70, p: 3, c: 6, f: 4, fib: 2.5 },
      { name: "🍲 بطاطس بالصلصة", caloriesPer100g: 95, p: 1.5, c: 18, f: 2, fib: 2 },
      { name: "🍲 صينية بطاطس بالفرن (طماطم وفلفل وزيت)", caloriesPer100g: 115, p: 2, c: 15, f: 5, fib: 2.5 },
      { name: "🍲 قلقاس بالخضرة", caloriesPer100g: 120, p: 2, c: 22, f: 3, fib: 3 },
      { name: "🍲 فول أخضر بالصلصة", caloriesPer100g: 110, p: 6, c: 16, f: 3, fib: 4 },
      { name: "🍲 ملوخية (بالماء)", caloriesPer100g: 46, p: 2.5, c: 5, f: 2, fib: 1.5 },
      { name: "🍲 ملوخية (بالشوربة)", caloriesPer100g: 65, p: 3.5, c: 5, f: 3.5, fib: 1.5 },
      { name: "🍲 كوارع بالصلصة", caloriesPer100g: 188, p: 15, c: 5, f: 12, fib: 1 },
      { name: "🍲 كرشة بالصلصة", caloriesPer100g: 120, p: 9, c: 5, f: 7, fib: 1 },
      { name: "🍳 قلاية بندورة", caloriesPer100g: 75, p: 1.5, c: 8, f: 4, fib: 2 },
      { name: "🍳 شكشوكة ", caloriesPer100g: 120, p: 7, c: 6, f: 8, fib: 1.5 },
      { name: "🍳 فطر بالخضار", caloriesPer100g: 65, p: 2.5, c: 5, f: 4, fib: 1.5 },
      { name: "🍲 مسقعة بالفرن", caloriesPer100g: 140, p: 3.5, c: 14, f: 8, fib: 3 },
      { name: "🥩 لحمة طاجن الملزوزة", caloriesPer100g: 245, p: 25, c: 2, f: 15, fib: 0 },
      { name: "🥘 صلصة طاجن الملزوزة", caloriesPer100g: 145, p: 3, c: 10, f: 10, fib: 2 },
    ],
    "🍲 شوربات": [
      { name: "🍲 شوربة دجاج", caloriesPer100g: 25, p: 2.5, c: 1, f: 1.5, fib: 0 },
      { name: "🍲 شوربة لحمة", caloriesPer100g: 40, p: 3.5, c: 1, f: 2.5, fib: 0 },
      { name: "🍲 شوربة بط", caloriesPer100g: 55, p: 3, c: 1, f: 4, fib: 0 },
      { name: "🍲 شوربة خضار", caloriesPer100g: 50, p: 2, c: 10, f: 0.5, fib: 2.5 },
      { name: "🍲 شوربة عدس أصفر", caloriesPer100g: 95, p: 5, c: 14, f: 2, fib: 4 },
      { name: "🍲 شوربة فريك", caloriesPer100g: 70, p: 3, c: 11, f: 1.5, fib: 2 },
    ],
  },
  main_meals: {
    "🍗 دجاج وطيور": [
      { name: "🍗 صدور دجاج (مسلوقة)", caloriesPer100g: 156, p: 31, c: 0, f: 3.6, fib: 0 },
      { name: "🍗 صدور دجاج (مشوية)", caloriesPer100g: 187, p: 30, c: 0, f: 7, fib: 0 },
      { name: "🍗 فخذ دجاج (مسلوق بدون جلد)", caloriesPer100g: 175, p: 24, c: 0, f: 8.5, fib: 0 },
      { name: "🍗 فخذ دجاج (مشوية بالفرن)", caloriesPer100g: 210, p: 25, c: 0, f: 12, fib: 0 },
      { name: "🍢 شيش طاووق (مشوي)", caloriesPer100g: 155, p: 26, c: 3, f: 4, fib: 0.5 },
      { name: "🍗 كبدة دجاج (مسلوقة)", caloriesPer100g: 167, p: 24, c: 1, f: 7, fib: 0 },
      { name: "🍗 قوانص دجاج (مسلوقة)", caloriesPer100g: 148, p: 28, c: 1, f: 3.5, fib: 0 },
      { name: "🍗 بانيه دجاج (بالفرن)", caloriesPer100g: 210, p: 20, c: 13, f: 9, fib: 1 },
      { name: "🍗 بانيه دجاج (مقلي)", caloriesPer100g: 270, p: 17, c: 15, f: 16, fib: 1 },
      { name: "🍗 بط (مسلوق)", caloriesPer100g: 190, p: 23.5, c: 0, f: 11, fib: 0 },
      { name: "🍗 بط (محمر بالفرن)", caloriesPer100g: 240, p: 20, c: 0, f: 18, fib: 0 },
      { name: "🦃 ديك رومي (مسلوق)", caloriesPer100g: 147, p: 30, c: 0, f: 3, fib: 0 },
      { name: "🦃 ديك رومي (محمر بالفرن)", caloriesPer100g: 170, p: 29, c: 0, f: 6, fib: 0 },
      { name: "🐇 أرنب (مسلوق)", caloriesPer100g: 150, p: 29, c: 0, f: 3.5, fib: 0 },
      { name: "🐇 أرنب (محمر بالفرن)", caloriesPer100g: 180, p: 28, c: 0, f: 7, fib: 0 },
    ],
    "🥩 لحوم وكفتة": [
      { name: "🥩 لحم بقري (مسلوق)", caloriesPer100g: 215, p: 26, c: 0, f: 12, fib: 0 },
      { name: "🥩 لحم بقري (مشوي)", caloriesPer100g: 250, p: 26, c: 0, f: 16, fib: 0 },
      { name: "🥩 لحم خروف (مسلوق)", caloriesPer100g: 235, p: 25, c: 0, f: 15, fib: 0 },
      { name: "🥩 لحم خروف (مشوي)", caloriesPer100g: 270, p: 25, c: 0, f: 19, fib: 0 },
      { name: "🥩 لحم جاموسي (مسلوق)", caloriesPer100g: 131, p: 27, c: 0, f: 2.5, fib: 0 },
      { name: "🥩 لحم جاموسي (مشوي)", caloriesPer100g: 150, p: 28, c: 0, f: 4, fib: 0 },
      { name: "🥩 لحمة مفرومة", caloriesPer100g: 230, p: 21, c: 3, f: 15, fib: 0.5 },
      { name: "🍢 كفتة (مشوية فحم)", caloriesPer100g: 226, p: 18, c: 3, f: 16, fib: 0 },
      { name: "🍢 كفتة (بالفرن)", caloriesPer100g: 215, p: 19, c: 3, f: 14, fib: 0 },
      { name: "🍢 كفتة (مقلية)", caloriesPer100g: 304, p: 17, c: 5, f: 24, fib: 0 },
      { name: "🌭 سجق (مشوي)", caloriesPer100g: 280, p: 14, c: 2, f: 24, fib: 0 },
      { name: "🌭 سجق (مقلي)", caloriesPer100g: 340, p: 13, c: 2, f: 31, fib: 0 },
      { name: "🥘 كبدة بقري (مسلوقة)", caloriesPer100g: 135, p: 20, c: 4, f: 4.5, fib: 0 },
      { name: "🥘 كبدة بقري مشوحة", caloriesPer100g: 200, p: 19, c: 5, f: 12, fib: 0 },
      { name: "🥘 كبدة إسكندراني", caloriesPer100g: 195, p: 18, c: 6, f: 11, fib: 1 },
      { name: "🥘 كوارع (مسلوقة)", caloriesPer100g: 150, p: 18, c: 0, f: 8.5, fib: 0 },
    ],
    "🐟 بحريات": [
      { name: "🐟 سمك بلطي (مشوي)", caloriesPer100g: 128, p: 26, c: 0, f: 2.5, fib: 0 },
      { name: "🐟 سمك بلطي (بالفرن)", caloriesPer100g: 135, p: 26, c: 0, f: 3.5, fib: 0 },
      { name: "🐟 سمك تونة (مشوي)", caloriesPer100g: 184, p: 30, c: 0, f: 7, fib: 0 },
      { name: "🐟 سمك تونة (بالفرن)", caloriesPer100g: 175, p: 30, c: 0, f: 6, fib: 0 },
      { name: "🐟 سمك فيليه (بالفرن)", caloriesPer100g: 140, p: 28, c: 0, f: 3, fib: 0 },
      { name: "🐟 سمك فيليه (مقلي)", caloriesPer100g: 245, p: 22, c: 7, f: 14, fib: 0 },
      { name: "🐟 سالمون (مشوي)", caloriesPer100g: 208, p: 22, c: 0, f: 13, fib: 0 },
      { name: "🐟 ماكريل (مشوي)", caloriesPer100g: 262, p: 24, c: 0, f: 18, fib: 0 },
      { name: "🍤 جمبري (مسلوق/مشوي)", caloriesPer100g: 99, p: 21, c: 0.2, f: 1.5, fib: 0 },
      { name: "🍤 جمبري (مشوح بالزيت)", caloriesPer100g: 140, p: 20, c: 2, f: 6, fib: 0 },
      { name: "🐟 سمك بالزيت", caloriesPer100g: 245, p: 20, c: 8, f: 15, fib: 0 },
      { name: "🥫 تونة معلبة (بالزيت)", caloriesPer100g: 197, p: 29, c: 0, f: 9, fib: 0 },
      { name: "🥫 تونة معلبة (بالماء)", caloriesPer100g: 116, p: 26, c: 0, f: 1, fib: 0 },
    ],
    "🍚 أرز وحبوب": [
      { name: "🍚 أرز أبيض بالماء", caloriesPer100g: 145, p: 2.7, c: 28, f: 2.5, fib: 0.4 },
      { name: "🍚 أرز بالشعرية بالماء", caloriesPer100g: 155, p: 3, c: 28, f: 3, fib: 0.5 },
      { name: "🍚 أرز بالشعرية بالشوربة", caloriesPer100g: 165, p: 4, c: 28, f: 3.5, fib: 0.5 },
      { name: "🍚 أرز بسمتي بالماء", caloriesPer100g: 140, p: 2.8, c: 27, f: 2.5, fib: 0.4 },
      { name: "🍚 أرز بسمتي بالشوربة", caloriesPer100g: 150, p: 4, c: 27, f: 3, fib: 0.4 },
      { name: "🍚 أرز معمر بالكبد والقوانص", caloriesPer100g: 217, p: 8, c: 26, f: 9, fib: 0.5 },
      { name: "🥣 فريك مطبوخ", caloriesPer100g: 128, p: 5, c: 22, f: 2, fib: 5 },
      { name: "🥣 برغل مطبوخ", caloriesPer100g: 90, p: 3, c: 19, f: 0.2, fib: 4.5 },
    ],
    "🍝 مكرونة وبطاطس": [
      { name: "🍝 مكرونة مسلوقة", caloriesPer100g: 137, p: 5, c: 27, f: 1, fib: 1.5 },
      { name: "🍝 مكرونة بالصلصة", caloriesPer100g: 155, p: 5, c: 29, f: 2, fib: 2 },
      { name: "🍝 مكرونة بالصلصة واللحمة المفرومة", caloriesPer100g: 190, p: 10, c: 25, f: 6, fib: 2 },
      { name: "🍝 مكرونة بشاميل", caloriesPer100g: 220, p: 9, c: 24, f: 10, fib: 1 },
      { name: "🥔 بطاطا مسلوقة/مهروسة", caloriesPer100g: 87, p: 1.9, c: 20, f: 0.1, fib: 1.8 },
      { name: "🥔 بطاطا مقلية", caloriesPer100g: 312, p: 3.4, c: 41, f: 15, fib: 3.8 },
      { name: "🍠 بطاطا حلوة (مسلوقة)", caloriesPer100g: 90, p: 2, c: 21, f: 0.1, fib: 3 },
      { name: "🍠 بطاطا حلوة (مشوية)", caloriesPer100g: 103, p: 2.1, c: 24, f: 0.2, fib: 3.3 },
    ],
    "🍞 خبز وشوفان ومخبوزات": [
      { name: "🍞 عيش بلدي", caloriesPer100g: 268, p: 9, c: 50, f: 3.5, fib: 7 },
      { name: "🍞 عيش شامي", caloriesPer100g: 275, p: 9, c: 55, f: 1.5, fib: 2.2 },
      { name: "🍞 عيش توست أسمر", caloriesPer100g: 260, p: 9, c: 48, f: 3.5, fib: 6 },
      { name: "🍞 عيش فينو", caloriesPer100g: 265, p: 8, c: 50, f: 3.5, fib: 2.5 },
      { name: "🍞 عيش برغر", caloriesPer100g: 278, p: 9, c: 50, f: 5, fib: 2 },
      { name: "🍞 عيش سجق/هوت دوغ", caloriesPer100g: 272, p: 8, c: 49, f: 5, fib: 2 },
      { name: "🥣 شوفان (نيء)", caloriesPer100g: 395, p: 17, c: 66, f: 7, fib: 11 },
      { name: "🍞 عيش شوفان منزلي", caloriesPer100g: 157, p: 6.7, c: 26.4, f: 2.7, fib: 4.2 },
      { name: "🧂 زعتر", caloriesPer100g: 350, p: 8, c: 30, f: 22, fib: 8 },
      { name: "🥐 كرواسون (سادة)", caloriesPer100g: 406, p: 8, c: 46, f: 21, fib: 2 },
      { name: "🥞 بانكيك", caloriesPer100g: 227, p: 6, c: 28, f: 10, fib: 1 },
      { name: "🍕 بيتزا مارجريتا", caloriesPer100g: 266, p: 11, c: 33, f: 10, fib: 2 },
      { name: "🍕 بيتزا بيبروني", caloriesPer100g: 294, p: 12, c: 30, f: 14, fib: 2 },
      { name: "🥟 سمبوسة لحم (مقلية)", caloriesPer100g: 305, p: 10, c: 28, f: 17, fib: 1 },
      { name: "🥟 سمبوسة لحم (بالفرن)", caloriesPer100g: 220, p: 9, c: 28, f: 8, fib: 1 },
      { name: "🥟 سمبوسة جبنة (مقلية)", caloriesPer100g: 314, p: 8, c: 30, f: 18, fib: 1 },
      { name: "🥟 سمبوسة جبنة (بالفرن)", caloriesPer100g: 230, p: 8, c: 30, f: 9, fib: 1 },
      { name: "🫓 فطيرة مشلتت", caloriesPer100g: 346, p: 6, c: 40, f: 18, fib: 2 },
      { name: "🫓 جلاش/قلاش بالجبنة", caloriesPer100g: 308, p: 9, c: 32, f: 16, fib: 1 },
      { name: "🫓 جلاش/قلاش باللحمة", caloriesPer100g: 277, p: 12, c: 28, f: 13, fib: 1 },
    ],
    "🥣 بقوليات": [
      { name: "🥣 فول مدمس بيتي", caloriesPer100g: 122, p: 8, c: 19, f: 1.5, fib: 5.5 },
      { name: "🥣 فول مدمس مطعم", caloriesPer100g: 85, p: 5, c: 14, f: 1.5, fib: 4 },
      { name: "🥣 عدس أحمر (مسلوق)", caloriesPer100g: 116, p: 9, c: 20, f: 0.4, fib: 4 },
      { name: "🥣 عدس بني (مسلوق)", caloriesPer100g: 116, p: 9, c: 20, f: 0.4, fib: 8 },
      { name: "🥣 حمص مسلوق", caloriesPer100g: 164, p: 9, c: 27, f: 2.6, fib: 7.6 },
      { name: "🧆 فلافل (بالفرن)", caloriesPer100g: 212, p: 10, c: 25, f: 8, fib: 6 },
      { name: "🧆 فلافل (مقلية)", caloriesPer100g: 333, p: 13, c: 32, f: 17, fib: 8 },
    ],
    "🥘 محاشي": [
      { name: "🥘 محشي ورق عنب", caloriesPer100g: 155, p: 3, c: 24, f: 5, fib: 3 },
      { name: "🥘 محشي كوسة", caloriesPer100g: 105, p: 2, c: 17, f: 3, fib: 2.5 },
      { name: "🥘 محشي باذنجان", caloriesPer100g: 110, p: 2, c: 17, f: 3.5, fib: 3 },
      { name: "🥘 محشي فلفل", caloriesPer100g: 108, p: 2, c: 17, f: 3, fib: 2.5 },
      { name: "🥘 محشي كرنب", caloriesPer100g: 128, p: 2.5, c: 20, f: 4, fib: 2 },
      { name: "🍲 ممبار (مسلوق)", caloriesPer100g: 186, p: 8, c: 25, f: 6, fib: 1 },
      { name: "🍲 ممبار (تحمير بالفرن)", caloriesPer100g: 210, p: 8, c: 26, f: 8, fib: 1 },
      { name: "🍲 ممبار (تحمير بالزيت)", caloriesPer100g: 260, p: 8, c: 27, f: 13, fib: 1 },
    ],
    "🥛 ألبان وأجبان": [
      { name: "🥚 بيض مسلوق", caloriesPer100g: 155, p: 13, c: 1.1, f: 11, fib: 0 },
      { name: "🥚 بيض مقلي", caloriesPer100g: 196, p: 14, c: 1, f: 15, fib: 0 },
      { name: "🧀 جبنة قريش", caloriesPer100g: 98, p: 11, c: 3.5, f: 4.3, fib: 0 },
      { name: "🧀 جبنة بيضاء معلبة", caloriesPer100g: 264, p: 14, c: 4, f: 21, fib: 0 },
      { name: "🧀 جبنة صفراء معلبة", caloriesPer100g: 393, p: 23, c: 2, f: 33, fib: 0 },
      { name: "🧀 جبنة موتزاريلا", caloriesPer100g: 280, p: 22, c: 2, f: 21, fib: 0 },
      { name: "🧀 جبنة مثلثات", caloriesPer100g: 274, p: 11, c: 8, f: 22, fib: 0 },
      { name: "🥛 لبن بقري", caloriesPer100g: 61, p: 3.2, c: 4.8, f: 3.3, fib: 0 },
      { name: "🥛 لبن جاموسي", caloriesPer100g: 100, p: 4, c: 5, f: 7, fib: 0 },
      { name: "🥛 لبن معلب كامل الدسم", caloriesPer100g: 60, p: 3, c: 4.7, f: 3.2, fib: 0 },
      { name: "🥛 لبن معلب خالي الدسم", caloriesPer100g: 34, p: 3.4, c: 5, f: 0.1, fib: 0 },
      { name: "🥛 لبن رايب", caloriesPer100g: 56, p: 3, c: 4.8, f: 2.8, fib: 0 },
      { name: "🥛 زبادي", caloriesPer100g: 61, p: 3.5, c: 4.7, f: 3.3, fib: 0 },
    ],
    "🧈 دهون وزيوت": [
      { name: "🌻 زيت عباد شمس/ذرة", caloriesPer100g: 900, p: 0, c: 0, f: 100, fib: 0 },
      { name: "🫒 زيت زيتون", caloriesPer100g: 900, p: 0, c: 0, f: 100, fib: 0 },
      { name: "🧈 سمن", caloriesPer100g: 891, p: 0, c: 0, f: 99, fib: 0 },
      { name: "🧈 زبدة", caloriesPer100g: 733, p: 0.9, c: 0.1, f: 81, fib: 0 },
      { name: "🥜 زبدة فول سوداني", caloriesPer100g: 630, p: 25, c: 20, f: 50, fib: 6 },
      { name: "🥣 طحينة خام", caloriesPer100g: 638, p: 17, c: 21, f: 54, fib: 9 },
      { name: "🥣 طحينة مخففه ", caloriesPer100g: 270, p: 8, c: 10, f: 22, fib: 4 },
    ],
    "🥙 أكلات شعبية": [
      { name: "🥙 كشري مصري", caloriesPer100g: 147, p: 5, c: 27, f: 2.5, fib: 3 },
      { name: "🌯 شاورما دجاج (لفة)", caloriesPer100g: 220, p: 20, c: 20, f: 7, fib: 1 },
      { name: "🌯 شاورما لحم (لفة)", caloriesPer100g: 255, p: 17, c: 20, f: 12, fib: 1 },
      { name: "🥙 حواوشي لحم", caloriesPer100g: 275, p: 14, c: 22, f: 15, fib: 2 },
      { name: "🥘 فتة بالخل والثوم", caloriesPer100g: 182, p: 7, c: 25, f: 6, fib: 1 },
      { name: "🥘 طاجن ملزوزة باللحمة بالصلصة", caloriesPer100g: 185, p: 11, c: 9, f: 12, fib: 2 },
      { name: "🍔 برغر لحم", caloriesPer100g: 260, p: 14, c: 24, f: 12, fib: 1 },
      { name: "🍔 برغر دجاج", caloriesPer100g: 232, p: 14, c: 26, f: 8, fib: 1 },
      { name: "🍗 ستربس دجاج (مقلي)", caloriesPer100g: 280, p: 18, c: 16, f: 16, fib: 1 },
      { name: "🥙 كريب فراخ", caloriesPer100g: 245, p: 15, c: 22, f: 11, fib: 1 },
      { name: "🥙 كريب بطاطا", caloriesPer100g: 210, p: 5, c: 30, f: 8, fib: 2 },
    ],
    "🌭 لانشون ومصنعات": [
      { name: "🌭 لانشون/مرتديلا", caloriesPer100g: 260, p: 11, c: 3.5, f: 23, fib: 0 },
      { name: "🥩 بيف", caloriesPer100g: 267, p: 17, c: 1, f: 22, fib: 0 },
    ],
    "🧴 صوصات وإضافات": [
      { name: "🧴 كاتشب", caloriesPer100g: 112, p: 1.7, c: 26, f: 0.4, fib: 0.3 },
      { name: "🧴 مايونيز", caloriesPer100g: 680, p: 1, c: 0.6, f: 75, fib: 0 },
      { name: "🧴 مسطردة", caloriesPer100g: 66, p: 4, c: 6, f: 3, fib: 3 },
      { name: "🧴 صوص باربكيو", caloriesPer100g: 172, p: 1, c: 40, f: 0.6, fib: 0.5 },
      { name: "🧴 صوص رانش", caloriesPer100g: 455, p: 2, c: 6, f: 47, fib: 0 },
      { name: "🧴 مثومة", caloriesPer100g: 480, p: 2, c: 5, f: 50, fib: 0 },
      { name: "🧴 صوص تيستي برغر", caloriesPer100g: 430, p: 1, c: 10, f: 43, fib: 0 },
    ],
  },
  fruits: {
    "🍎 فواكه عامة": [
      { name: "🍎 تفاح", caloriesPer100g: 59, p: 0.3, c: 14, f: 0.2, fib: 2.4 },
      { name: "🍌 موز", caloriesPer100g: 99, p: 1.1, c: 23, f: 0.3, fib: 2.6 },
      { name: "🍐 كمثرى", caloriesPer100g: 63, p: 0.4, c: 15, f: 0.1, fib: 3.1 },
      { name: "🍈 جوافة", caloriesPer100g: 75, p: 2.6, c: 14, f: 1, fib: 5.4 },
      { name: "🍎 رمان", caloriesPer100g: 94, p: 1.7, c: 19, f: 1.2, fib: 4 },
    ],
    "🥭 صيفية": [
      { name: "🥭 مانجو", caloriesPer100g: 67, p: 0.8, c: 15, f: 0.4, fib: 1.6 },
      { name: "🍉 بطيخ", caloriesPer100g: 30, p: 0.6, c: 7.6, f: 0.2, fib: 0.4 },
      { name: "🍈 كانتالوب", caloriesPer100g: 34, p: 0.8, c: 8.2, f: 0.2, fib: 0.9 },
      { name: "🍇 عنب", caloriesPer100g: 77, p: 0.7, c: 18, f: 0.2, fib: 0.9 },
      { name: "🥑 أفوكادو", caloriesPer100g: 177, p: 2, c: 8.5, f: 15, fib: 6.7 },
      { name: "🌵 تين شوكي", caloriesPer100g: 41, p: 0.7, c: 9.6, f: 0.5, fib: 3.6 },
    ],
    "🍊 حمضيات": [
      { name: "🍊 برتقال", caloriesPer100g: 53, p: 0.9, c: 12, f: 0.1, fib: 2.4 },
      { name: "🍊 يوسفي", caloriesPer100g: 53, p: 0.8, c: 13, f: 0.3, fib: 1.8 },
      { name: "🍓 فراولة", caloriesPer100g: 32, p: 0.7, c: 7.7, f: 0.3, fib: 2 },
      { name: "🥝 كيوي", caloriesPer100g: 69, p: 1.1, c: 15, f: 0.5, fib: 3 },
    ],
    "🍒 أخرى": [
      { name: "🍑 خوخ", caloriesPer100g: 46, p: 0.9, c: 10, f: 0.3, fib: 1.5 },
      { name: "🍑 مشمش", caloriesPer100g: 48, p: 1.4, c: 11, f: 0.4, fib: 2 },
      { name: "🍅 كاكا", caloriesPer100g: 76, p: 0.6, c: 18, f: 0.2, fib: 3.6 },
      { name: "🍍 أناناس", caloriesPer100g: 50, p: 0.5, c: 13, f: 0.1, fib: 1.4 },
      { name: "🍇 توت", caloriesPer100g: 57, p: 0.7, c: 14, f: 0.3, fib: 2.4 },
      { name: "🥥 جوز هند طازج", caloriesPer100g: 370, p: 3.3, c: 15, f: 33, fib: 9 },
    ],
  },
  juices: {
    "🥤 عصائر طازجة دون سكر مضاف ": [
      { name: "🥤 عصير قصب", caloriesPer100g: 73, p: 0.2, c: 18, f: 0, fib: 0 },
      { name: "🥤 عصير برتقال", caloriesPer100g: 45, p: 0.7, c: 10, f: 0.2, fib: 0.2 },
      { name: "🥤 عصير مانجو", caloriesPer100g: 51, p: 0.5, c: 13, f: 0.1, fib: 0.3 },
      { name: "🥤 عصير فراولة", caloriesPer100g: 36, p: 0.7, c: 8, f: 0.3, fib: 0.5 },
      { name: "🥤 عصير جوافة", caloriesPer100g: 49, p: 0.6, c: 11, f: 0.3, fib: 3 },
      { name: "🥤 عصير ليمون", caloriesPer100g: 25, p: 0.4, c: 6, f: 0.1, fib: 0.2 },
      { name: "🥤 عصير ليمون بالنعناع", caloriesPer100g: 30, p: 0.4, c: 7, f: 0.1, fib: 0.3 },
      { name: "🥤 عصير تفاح", caloriesPer100g: 46, p: 0.1, c: 11, f: 0.1, fib: 0.2 },
      { name: "🥤 عصير رمان", caloriesPer100g: 54, p: 0.2, c: 13, f: 0.3, fib: 0.1 },
    ],
    "🥤 مشروبات رمضانية وشعبية جاهزة": [
      { name: "🥤 كركديه", caloriesPer100g: 48, p: 0, c: 12, f: 0, fib: 0 },
      { name: "🥤 سوبيا", caloriesPer100g: 77, p: 1, c: 16, f: 1, fib: 0 },
      { name: "🥤 تمر هندي", caloriesPer100g: 56, p: 0, c: 14, f: 0, fib: 0 },
      { name: "🥤 قمر الدين ", caloriesPer100g: 80, p: 1, c: 19, f: 0, fib: 1 },
      { name: "🥤 بليلة ", caloriesPer100g: 131, p: 4, c: 22, f: 3, fib: 2 },
    ],
    "🍚 إضافات (سكر)": [
      { name: "🍚 سكر أبيض", caloriesPer100g: 400, p: 0, c: 100, f: 0, fib: 0 },
      { name: "🍚 سكر بني", caloriesPer100g: 392, p: 0, c: 98, f: 0, fib: 0 },
      { name: "🍚 سكر دايت/ستيفيا", caloriesPer100g: 0, p: 0, c: 0, f: 0, fib: 0 },
    ],
  },
  snacks: {
    "🌻 تسالي ولب": [
      { name: "🌻 لب سوري (بالقشر)", caloriesPer100g: 319, p: 10, c: 9, f: 27, fib: 4.5 },
      { name: "🏮 لب سوبر (بالقشر)", caloriesPer100g: 413, p: 19, c: 10, f: 33, fib: 3.5 },
      { name: "🎃 لب أبيض (بالقشر)", caloriesPer100g: 423, p: 20, c: 7, f: 35, fib: 4 },
      { name: "🪵 لب خشب (بالقشر)", caloriesPer100g: 347, p: 15, c: 11, f: 27, fib: 3.5 },
      { name: "🌻 لب سوري (صافي)", caloriesPer100g: 623, p: 21, c: 20, f: 51, fib: 9 },
      { name: "🏮 لب سوبر (صافي)", caloriesPer100g: 582, p: 28, c: 15, f: 46, fib: 5 },
      { name: "🎃 لب أبيض (صافي)", caloriesPer100g: 605, p: 30, c: 11, f: 49, fib: 6 },
      { name: "🪵 لب خشب (صافي)", caloriesPer100g: 577, p: 25, c: 18, f: 45, fib: 6 },
      { name: "🍿 فشار (بالزيت)", caloriesPer100g: 520, p: 9, c: 58, f: 28, fib: 10 },
      { name: "🥨 شيبسي/مقرمشات", caloriesPer100g: 555, p: 7, c: 53, f: 35, fib: 4 },
    ],
    "🥜 مكسرات": [
      { name: "🥜 مكسرات مشكلة", caloriesPer100g: 650, p: 20, c: 21, f: 54, fib: 7 },
      { name: "🥜 كاجو", caloriesPer100g: 588, p: 18, c: 30, f: 44, fib: 3 },
      { name: "🥜 لوز", caloriesPer100g: 622, p: 21, c: 22, f: 50, fib: 13 },
      { name: "🥜 عين جمل", caloriesPer100g: 701, p: 15, c: 14, f: 65, fib: 7 },
      { name: "🥜 بندق", caloriesPer100g: 677, p: 15, c: 17, f: 61, fib: 10 },
      { name: "🥜 فستق (صافي)", caloriesPer100g: 597, p: 20, c: 28, f: 45, fib: 10 },
      { name: "🥜 سوداني محمص", caloriesPer100g: 605, p: 25, c: 16, f: 49, fib: 9 },
      { name: "🥜 فستق (بالقشر)", caloriesPer100g: 334, p: 10, c: 15, f: 26, fib: 5 },
      { name: "🐚 ترمس مسلوق", caloriesPer100g: 131, p: 16, c: 10, f: 3, fib: 5 },
    ],
    "🍫 حلويات": [
      { name: "🍫 شوكولاتة", caloriesPer100g: 560, p: 8, c: 50, f: 36, fib: 3 },
      { name: "🍫 شوكولاتة داكنة", caloriesPer100g: 546, p: 5, c: 60, f: 32, fib: 7 },
      { name: "🍫 شوكولاتة بيضاء", caloriesPer100g: 548, p: 6, c: 59, f: 32, fib: 0 },
      { name: "🍫 شوكولاتة دايت", caloriesPer100g: 479, p: 6, c: 35, f: 35, fib: 8 },
      { name: "🍯 عسل نحل", caloriesPer100g: 329, p: 0.3, c: 82, f: 0, fib: 0 },
      { name: "🌴 تمر (بدون نوى)", caloriesPer100g: 310, p: 2, c: 75, f: 0.2, fib: 7 },
      { name: "🍇 زبيب", caloriesPer100g: 333, p: 3, c: 79, f: 0.5, fib: 4 },
      { name: "🍓 مربى فراولة", caloriesPer100g: 263, p: 0.4, c: 65, f: 0.1, fib: 1 },
      { name: "🍰 حلاوة طحينية", caloriesPer100g: 520, p: 12, c: 55, f: 28, fib: 3 },
      { name: "🥯 بسبوسة", caloriesPer100g: 380, p: 4, c: 55, f: 16, fib: 1 },
      { name: "🥯 كنافة بالقشطة", caloriesPer100g: 410, p: 5, c: 50, f: 21, fib: 1 },
      { name: "🥯 بسكويت سادة", caloriesPer100g: 430, p: 7, c: 70, f: 14, fib: 2 },
      { name: "🥯 كحك بالعجوة", caloriesPer100g: 450, p: 6, c: 55, f: 23, fib: 2 },
      { name: "🥯 كحك سميد بالعجوة", caloriesPer100g: 420, p: 5, c: 58, f: 19, fib: 2 },
      { name: "🍬 ملبن", caloriesPer100g: 364, p: 2, c: 80, f: 4, fib: 1 },
      { name: "🥮 قطايف بالقشطة (مقلية)", caloriesPer100g: 372, p: 6, c: 42, f: 20, fib: 1 },
      { name: "🥮 قطايف بجوز الهند والزبيب", caloriesPer100g: 395, p: 5, c: 50, f: 19, fib: 3 },
      { name: "🥮 قطايف بالشوكولاتة", caloriesPer100g: 421, p: 6, c: 52, f: 21, fib: 2 },
      { name: "🧇 وافل بالشوكولاتة", caloriesPer100g: 380, p: 7, c: 52, f: 16, fib: 1 },
      { name: "🧇 وافل باللوتس", caloriesPer100g: 420, p: 6, c: 55, f: 20, fib: 1 },
      { name: "🧇 وافل بالفراولة", caloriesPer100g: 330, p: 6, c: 48, f: 13, fib: 1.5 },
      { name: "🧇 وافل وايت شوكليت", caloriesPer100g: 407, p: 6, c: 53, f: 19, fib: 0.5 },
      { name: "🍩 دونات شوكولاتة", caloriesPer100g: 403, p: 5, c: 51, f: 20, fib: 2 },
      { name: "🍰 كيكة فانيليا", caloriesPer100g: 340, p: 5, c: 52, f: 13, fib: 1 },
      { name: "🍰 كيكة شوكولاتة", caloriesPer100g: 370, p: 5, c: 50, f: 17, fib: 2 },
      { name: "🍮 كريم كراميل", caloriesPer100g: 122, p: 3, c: 20, f: 3, fib: 0 },
      { name: "🍮 أم علي", caloriesPer100g: 310, p: 7, c: 40, f: 14, fib: 1 },
      { name: "🥧 أرز بلبن", caloriesPer100g: 120, p: 3, c: 22, f: 2.5, fib: 0 },
    ],
  },
};

const WORKOUT_DB = {
  shoulders: {
    name: "أكتاف",
    exercises: [
      { id: "db_press", name: "Dumbbell Shoulder Press", muscles: ["shoulders", "triceps"], equipment: "dumbbells", video: "https://youtube.com/shorts/k6tzKisR3NY", desc: "اضغط الدمبل للأعلى مع الحفاظ على استقامة الظهر." },
      { id: "lat_raise", name: "Lateral Raise", muscles: ["shoulders"], equipment: "dumbbells", video: "https://youtube.com/shorts/Kl3LEzQ5Zqs", desc: "ارفع الدمبل جانباً حتى مستوى الكتف." },
      { id: "front_raise", name: "Front Raise", muscles: ["shoulders"], equipment: "dumbbells", video: "https://youtube.com/shorts/h9xfpTrAvkE", desc: "رفرفة أمامية لاستهداف العضلة الأمامية للكتف." },
      { id: "face_pull", name: "Face Pull", muscles: ["shoulders", "back"], equipment: "cable", video: "https://youtube.com/shorts/IeOqdw9WI90", desc: "سحب الحبل للوجه لاستهداف الكتف الخلفي." },
      { id: "db_shrugs", name: "Dumbbell Shrugs", muscles: ["traps"], equipment: "dumbbells", video: "https://youtube.com/shorts/rFsSeClGnNA", desc: "هز الأكتاف لتقوية الترابيس." }
    ]
  },
  chest: {
    name: "صدر",
    exercises: [
      { id: "inc_bb_press", name: "Incline Barbell Press", muscles: ["chest", "shoulders", "triceps"], equipment: "barbell", video: "https://youtube.com/shorts/8fXfwG4ftaQ", desc: "بنش عالي بالبار للصدر العلوي." },
      { id: "flat_db_press", name: "Flat Dumbbell Press", muscles: ["chest", "triceps"], equipment: "dumbbells", video: "https://youtube.com/shorts/WbCEvFA0NJs", desc: "بنش فلات بالدمبل للحجم والتوازن." },
      { id: "dec_db_press", name: "Decline Dumbbell Press", muscles: ["chest", "triceps"], equipment: "dumbbells", video: "https://youtube.com/shorts/1OdTFeN90W4", desc: "بنش مائل للأسفل للصدر السفلي." },
      { id: "cable_fly", name: "High to Low Cable Fly", muscles: ["chest"], equipment: "cable", video: "https://youtube.com/shorts/y4RJDSOBEl8", desc: "تفتيح كابل من أعلى لأسفل لتحديد الصدر." },
      { id: "fly_machine", name: "Fly Machine", muscles: ["chest"], equipment: "machine", video: "https://youtube.com/shorts/a9vQ_hwIksU", desc: "تفتيح جهاز للصدر." },
      { id: "pushups", name: "Push-ups", muscles: ["chest", "triceps"], equipment: "bodyweight", video: "https://youtube.com/shorts/F5WChEen7Ew", desc: "تمرين الضغط الكلاسيكي." }
    ]
  },
  back: {
    name: "ظهر",
    exercises: [
      { id: "lat_pulldown", name: "Lat Pull-down", muscles: ["back", "biceps"], equipment: "machine", video: "https://youtube.com/shorts/bNmvKpJSWKM", desc: "سحب عالي لعرض الظهر." },
      { id: "tbar_row", name: "Chest-Supported T-Bar Row", muscles: ["back", "biceps"], equipment: "barbell", video: "https://youtube.com/shorts/0pGiyBXvA2c", desc: "سحب T-Bar لسماكة الظهر." },
      { id: "one_arm_row", name: "One Arm Row", muscles: ["back", "biceps"], equipment: "dumbbells", video: "https://youtube.com/shorts/WkFX6_GxAs8", desc: "منشار بالدمبل لعزل كل جهة." },
      { id: "cable_row", name: "Seated Cable Row", muscles: ["back", "biceps"], equipment: "cable", video: "https://youtube.com/shorts/phVtqawIgbk", desc: "سحب أرضي لمنتصف الظهر." },
      { id: "back_ext", name: "Back Extension", muscles: ["lower_back"], equipment: "bodyweight", video: "https://youtube.com/shorts/Wpreb69h2fE", desc: "تقوية القطنية." }
    ]
  },
  legs: {
    name: "أرجل",
    exercises: [
      { id: "leg_press", name: "Leg Press Machine", muscles: ["quads", "glutes"], equipment: "machine", video: "https://youtube.com/shorts/EotSw18oR9w", desc: "ضغط رجل للأوزان الثقيلة." },
      { id: "hack_squat", name: "Hack Squat Machine", muscles: ["quads"], equipment: "machine", video: "https://youtube.com/shorts/dJcCdRH_2i8", desc: "هاك سكوات للأماميات." },
      { id: "leg_ext", name: "Leg Extension", muscles: ["quads"], equipment: "machine", video: "https://youtube.com/shorts/iQ92TuvBqRo", desc: "تفتيح أماميات للتحديد." },
      { id: "ham_curl", name: "Lying Hamstring Curl", muscles: ["hamstrings"], equipment: "machine", video: "https://youtube.com/shorts/lGNeJsdqJwg", desc: "خلفيات أرجل." },
      { id: "glute_bridge", name: "Dumbbell Glute Bridge", muscles: ["glutes"], equipment: "dumbbells", video: "https://youtube.com/shorts/hiFEDOmklBA", desc: "دفع حوض للأرداف." },
      { id: "calf_raise", name: "Seated Calf Raises", muscles: ["calves"], equipment: "machine", video: "https://youtube.com/shorts/S2yhz3klwdU", desc: "تمرين السمانة." }
    ]
  },
  arms: {
    name: "ذراع",
    exercises: [
      { id: "bb_curl", name: "Barbell Curl", muscles: ["biceps"], equipment: "barbell", video: "https://youtube.com/shorts/ez3YoWf62Eg", desc: "مرجحة بار للبايسبس." },
      { id: "preacher_curl", name: "Preacher Curl", muscles: ["biceps"], equipment: "machine", video: "https://youtube.com/shorts/0y4tdUNPdlE", desc: "بنش تبشير للباي." },
      { id: "oh_ext", name: "Overhead Extension", muscles: ["triceps"], equipment: "dumbbells", video: "https://youtube.com/shorts/b_r_LW4HEcM", desc: "ترايسبس خلف الرأس." },
      { id: "cable_pushdown", name: "Cable Pushdown", muscles: ["triceps"], equipment: "cable", video: "https://youtube.com/shorts/1FjkhpZsaxc", desc: "سحب كابل للتراي." },
      { id: "hammer_curl", name: "Hammer Curl", muscles: ["biceps", "forearms"], equipment: "dumbbells", video: "https://youtube.com/shorts/vm0zV_WQerE", desc: "مرجحة هامر للسواعد والباي." }
    ]
  },
  abs: {
    name: "بطن",
    exercises: [
      { id: "leg_raise", name: "Leg Raises", muscles: ["abs"], equipment: "bodyweight", video: "https://youtube.com/shorts/PpZxg66ftYc", desc: "رفع أرجل للبطن السفلي." },
      { id: "crunches", name: "Crunches", muscles: ["abs"], equipment: "bodyweight", video: "https://youtube.com/shorts/D_6tXVmq_nM", desc: "طحن بطن للعلوي." },
      { id: "plank", name: "Plank", muscles: ["abs", "core"], equipment: "bodyweight", video: "https://youtube.com/shorts/xe2MXatLTUw", desc: "بلانك للثبات." }
    ]
  }
};

const WORKOUT_DATA = [
  {
    category: "أكتاف (Shoulders)",
    groups: [
      {
        name: "1. Single Sets (التمارين المنفردة)",
        note: "تخلص المجموعة، تريح دقيقة، وتكمل",
        exercises: [
          {
            name: "Dumbbell Shoulder Press",
            video: "https://youtube.com/shorts/k6tzKisR3NY?si=CcIGG0u3U62SD8M4",
            desc: "اضغط الدمبل للأعلى مع الحفاظ على استقامة الظهر.",
          },
          {
            name: "Lateral Raise",
            video: "https://youtube.com/shorts/Kl3LEzQ5Zqs?si=pg7DZne75QsIzlhV",
            desc: "ارفع الدمبل جانباً حتى مستوى الكتف.",
          },
        ],
      },
      {
        name: "2. Super Sets (التمارين المدمجة)",
        note: "تمرينين وراء بعض بدون راحة",
        isSuperSet: true,
        exercises: [
          {
            name: "Front Raise (Super Set A)",
            video: "https://youtube.com/shorts/h9xfpTrAvkE?si=4_O03yJPH4ZYBsoV",
            desc: "مباشرة بعد الـ Front Raise يتم لعب Dumbbell Shrugs.",
          },
          {
            name: "Dumbbell Shrugs (Super Set A)",
            video: "https://youtube.com/shorts/rFsSeClGnNA?si=iRfSLqO4ztiaDis2",
            desc: "تكملة الـ Front Raise (رفرفة أمامية).",
          },
          {
            name: "Reverse Fly (Super Set B)",
            video: "https://youtube.com/shorts/7tgx6QHB0-A?si=0pNTjYPniqsaXcPb",
            desc: "مباشرة بعد الـ Reverse Fly يتم لعب Face Pull.",
          },
          {
            name: "Face Pull (Super Set B)",
            video: "https://youtube.com/shorts/IeOqdw9WI90?si=U3tyJHgIBRLMIaKu",
            desc: "تكملة الـ Reverse Fly.",
          },
        ],
      },
    ],
  },
  {
    category: "صدر (Chest)",
    groups: [
      {
        name: "1. تمارين منفردة (Single Sets)",
        note: "راحة دقيقة بين المجموعات (3 مجموعات × 10-12 عدة)",
        exercises: [
          {
            name: "Incline Barbell Press",
            video: "https://youtube.com/shorts/8fXfwG4ftaQ",
            desc: "بتبدأ بيه وأنت في كامل طاقتك عشان تبني الصدر العلوي.",
          },
          {
            name: "Flat Dumbbell Press",
            video: "https://youtube.com/shorts/WbCEvFA0NJs",
            desc: "عشان الحجم العضلي وتوازن الدراعات.",
          },
          {
            name: "Decline Dumbbell Press",
            video: "https://youtube.com/shorts/1OdTFeN90W4",
            desc: "أول استهداف مباشر للجزء السفلي.",
          },
          {
            name: "High to Low Cable Fly",
            video: "https://youtube.com/shorts/y4RJDSOBEl8",
            desc: "أفضل تمرين لـ رسم وتحديد الجزء السفلي للصدر.",
          },
        ],
      },
      {
        name: "2. الخاتمة التفجيرية (Super Set)",
        note: "تخلص الجهاز وانزل ضغط فوراً، ثم ريح دقيقة",
        isSuperSet: true,
        exercises: [
          {
            name: "Fly Machine",
            video: "https://youtube.com/shorts/a9vQ_hwIksU",
            desc: "تمرين A: تفتيح الصدر باستخدام الجهاز.",
          },
          {
            name: "Push-ups",
            video: "https://youtube.com/shorts/F5WChEen7Ew?si=xB3qhMcNn7Ifd3zf",
            desc: "تمرين B: انزل اضغط على الأرض لحد ما تتعب.",
          },
        ],
      },
    ],
  },
  {
    category: "ترايسبس (Triceps)",
    groups: [
      {
        name: "1. التمارين المنفردة (Single Sets)",
        note: "راحة دقيقة بين المجموعات",
        exercises: [
          {
            name: "Overhead Dumbbell Extension",
            video: "https://youtube.com/shorts/b_r_LW4HEcM",
            desc: "لبناء حجم الذراع (الرأس الطويلة). العبه وأنت قاعد للتركيز. (3 مجموعات × 10-12)",
          },
          {
            name: "Single Arm Cable Pushdown",
            video: "https://youtube.com/shorts/w5a5sErWIEw?si=gwd0ZLyW5DjLIgZf",
            desc: "لرسم حدوة الحصان وتساوي القوة. اعصر ثانية تحت. (3 مجموعات × 12-15)",
          },
        ],
      },
      {
        name: "2. التمارين المدمجة (Super Set)",
        note: "تمرينين ورا بعض بدون راحة لضخ دم وانفجار عضلي",
        isSuperSet: true,
        exercises: [
          {
            name: "Cable Pushdown",
            video: "https://youtube.com/shorts/1FjkhpZsaxc",
            desc: "تمرين A: عصر الرأس الجانبية والوسطى بأوزان متوسطة.",
          },
          {
            name: "Cable Overhead Extension (Rope)",
            video: "https://youtube.com/shorts/oZ1MbUl-_-w?si=Uxt5IjM6BjFASUIC",
            desc: "تمرين B: اسحب الحبل من ورا راسك لقدام لعناية بالـ Stretch.",
          },
        ],
      },
    ],
  },
  {
    category: "بطن (Abs)",
    groups: [
      {
        name: "التمارين المنفردة (Single Sets)",
        note: "3 مجموعات، راحة 30 ثانية بين المجموعات",
        exercises: [
          {
            name: "Leg Raises",
            video: "https://youtube.com/shorts/PpZxg66ftYc",
            desc: "للبطن السفلي - أصعب حركة ومحتاجة طاقة في الأول.",
          },
          {
            name: "Crunches",
            video: "https://youtube.com/shorts/D_6tXVmq_nM",
            desc: "للتركيز على العضلات العلوية.",
          },
          {
            name: "Russian Twist",
            video: "https://youtube.com/shorts/-cPtvFdT8dc",
            desc: "عشان تجيب الجوانب وأنت لسه مركز.",
          },
          {
            name: "Plank",
            video: "https://youtube.com/shorts/xe2MXatLTUw",
            desc: "تمرين ثبات بعد ما نهكت العضلات بالحركة.",
          },
          {
            name: "Scissor Kicks",
            video: "https://youtube.com/shorts/8HEbZhJYFHA",
            desc: "تمرين حرق أخير لتقفيل البطن.",
          },
        ],
      },
    ],
  },
  {
    category: "بايسبس (Biceps)",
    groups: [
      {
        name: "التمارين المنفردة (Single Sets)",
        note: "راحة دقيقة بين المجموعات",
        exercises: [
          {
            name: "Barbell Curl In and Out",
            video: "https://youtube.com/shorts/ez3YoWf62Eg",
            desc: "مرجحة الباي بالدمبل أو البار.",
          },
          {
            name: "Place Your Elbow On Your Knee",
            video: "https://youtube.com/shorts/8H5oWMNWWeQ",
            desc: "مرجحة هامر (المطرقة) بتركيز عالي.",
          },
          {
            name: "Preacher Curl",
            video: "https://youtube.com/shorts/0y4tdUNPdlE?si=vwm00xLxRn9rFseQ",
            desc: "مرجحة الباي على بنش التبشير.",
          },
        ],
      },
    ],
  },
  {
    category: "ظهر (Back)",
    groups: [
      {
        name: "1. التمارين المنفردة (Single Sets)",
        note: "ركز على عرض وسماكة الظهر",
        exercises: [
          {
            name: "Lat Pull-down (سحب عالي)",
            video: "https://youtube.com/shorts/bNmvKpJSWKM",
            desc: "الهدف: عرض الظهر (V-Shape). اسحب المسطرة لصدرك وركز إن كوعك هو اللي بيقود الحركة.",
          },
          {
            name: "Chest-Supported T-Bar Row",
            video: "https://youtube.com/shorts/0pGiyBXvA2c?si=WKm8qB0jddQoDBLY",
            desc: "الهدف: سماكة الظهر (Thickness). اسند صدرك على البنش وافتح البار الطويل من النص.",
          },
          {
            name: "One Arm Row (منشار)",
            video: "https://youtube.com/shorts/WkFX6_GxAs8",
            desc: "الهدف: عزل كل جهة وعلاج فرق القوة، وبناء المجنص من الأسفل.",
          },
          {
            name: "Seated Cable Row",
            video: "https://youtube.com/shorts/phVtqawIgbk",
            desc: "الهدف: تفاصيل منتصف الظهر. اسحب القبضة الـ V لبطنك بتركيز عالي.",
          },
        ],
      },
      {
        name: "2. السوبر ست الختامي (عصر وتفاصيل)",
        note: "تمرينين ورا بعض بدون راحة",
        isSuperSet: true,
        exercises: [
          {
            name: "Reverse Grip Pull-down",
            video: "https://youtube.com/shorts/bcVzEYmu7YA",
            desc: "تمرين A: لقبضة الظهر السفلية.",
          },
          {
            name: "Face Pull",
            video: "https://youtube.com/shorts/bcaNXuEKPCI",
            desc: "تمرين B: للأكتاف الخلفية.",
          },
        ],
      },
      {
        name: "3. القطنية (Lower Back)",
        note: "تقوية أسفل الظهر في ختام التمرين",
        exercises: [
          {
            name: "Back Extension",
            video: "https://youtube.com/shorts/Wpreb69h2fE",
            desc: "الهدف: تقوية أسفل الظهر بتركيز وتحكم.",
          },
        ],
      },
    ],
  },
  {
    category: "سواعد (Forearms)",
    groups: [
      {
        name: "1. التمرين المنفرد (قوة وحجم)",
        note: "3 مجموعات (10-12 عدة) - راحة دقيقة",
        exercises: [
          {
            name: "Dumbbell Hammer Curl",
            video: "https://youtube.com/shorts/vm0zV_WQerE",
            desc: "لبناء العضلة الجانبية اللي بتربط بين الساعد والباي، وبيخلي الساعد عريض.",
          },
        ],
      },
      {
        name: "2. السوبر ست الختامي (عصر ورسم)",
        note: "تمرينين ورا بعض بدون راحة لتفجير الساعد",
        isSuperSet: true,
        exercises: [
          {
            name: "Wrist Curl",
            video: "https://youtube.com/shorts/y-x14sVi12o",
            desc: "تمرين A: استهداف العضلات الداخلية للساعد.",
          },
          {
            name: "Reverse Wrist Curl",
            video: "https://youtube.com/shorts/cRLJ86m00cU",
            desc: "تمرين B: استهداف العضلات الخارجية والعلوية للساعد.",
          },
        ],
      },
    ],
  },
  {
    category: "أرجل (Legs)",
    groups: [
      {
        name: "1. التمارين المنفردة (Single Sets)",
        note: "ابدأ بأوزان ثقيلة ثم انتقل للعزل",
        exercises: [
          {
            name: "Leg Press Machine",
            video: "https://youtube.com/shorts/EotSw18oR9w",
            desc: "جهاز الضغط: ابدأ بيه بأوزان تقيلة لتفجير عضلات الرجل.",
          },
          {
            name: "Hack Squat Machine",
            video: "https://youtube.com/shorts/dJcCdRH_2i8",
            desc: "هاك سكوات: لتركيز جبار على العضلات الأمامية.",
          },
          {
            name: "Leg Extension",
            video: "https://youtube.com/shorts/iQ92TuvBqRo",
            desc: "أماميات: عشان تفصل وتحدد العضلة.",
          },
          {
            name: "Lying Hamstring Curl",
            video: "https://youtube.com/shorts/lGNeJsdqJwg",
            desc: "خلفيات: عزل تام للعضلة الخلفية وأنت نايم.",
          },
          {
            name: "Dumbbell Glute Bridge",
            video: "https://youtube.com/shorts/hiFEDOmklBA",
            desc: "دفع حوض: لضخامة وقوة الأرداف.",
          },
        ],
      },
      {
        name: "2. التمارين المدمجة (Super Set)",
        note: "تمرينين ورا بعض بدون راحة للانفجار العضلي",
        isSuperSet: true,
        exercises: [
          {
            name: "Goblet Squat",
            video: "https://youtube.com/shorts/cuUPtfanAFQ",
            desc: "تمرين A: سكوات واسع بالدمبل لاستهداف الحوض.",
          },
          {
            name: "Cable Hip Abduction",
            video: "https://youtube.com/shorts/q8Ox8roH72M",
            desc: "تمرين B: كابل جانبي لنحت الفخذ الخارجي.",
          },
        ],
      },
      {
        name: "3. تمارين التقفيل (The Finishers)",
        note: "تقوية الظهر والسمانة في نهاية اليوم",
        exercises: [
          {
            name: "Back Extension (Legs)",
            video: "https://youtube.com/shorts/Wpreb69h2fE",
            desc: "القطنية: يقوي أسفل الظهر ويشد الخلفيات تماماً بعد ما كل الرجل خلصت.",
          },
          {
            name: "Seated Calf Raises",
            video: "https://youtube.com/shorts/S2yhz3klwdU",
            desc: "السمانة: آخر حاجة عشان تضخ الدم وتقفل اليوم.",
          },
        ],
      },
    ],
  },
];

const FAT_BURNING_DRINKS = [
  { name: "كمون", key: "cumin" },
  { name: "زنجبيل", key: "ginger" },
  { name: "ليمون دافئ", key: "warm_lemon" },
  { name: "قرفة", key: "cinnamon" },
  { name: "يانسون", key: "anise" },
  { name: "حلبة", key: "fenugreek" },
  { name: "شاي", key: "tea" },
  { name: "قهوة", key: "coffee" },
];

// Massive structured library: Gym + Home for each main muscle group.
const WORKOUT_LIBRARY_500 = (() => {
  const CATALOG = {
    chest: {
      secondary: ["triceps", "shoulders"],
      gym: ["Barbell Bench Press","Incline Barbell Bench Press","Decline Barbell Bench Press","Dumbbell Bench Press","Incline Dumbbell Press","Decline Dumbbell Press","Machine Chest Press","Smith Machine Bench Press","Cable Chest Fly","Low Cable Fly","Pec Deck Fly","Dips Chest Lean","Hammer Strength Press","Landmine Chest Press","Single Arm Cable Press","Guillotine Press"],
      home: ["Push Up","Wide Push Up","Diamond Push Up","Decline Push Up","Feet Elevated Push Up","Archer Push Up","Pause Push Up","Tempo Push Up","Pseudo Planche Push Up","Resistance Band Chest Press","Resistance Band Fly","Svend Press","Floor Dumbbell Press","Floor Fly Dumbbell","Chest Squeeze Push Up","Explosive Push Up"]
    },
    back: {
      secondary: ["biceps", "forearms"],
      gym: ["Lat Pulldown Wide","Close Grip Lat Pulldown","Chest Supported Row","Barbell Bent Over Row","Pendlay Row","T Bar Row","Seated Cable Row","One Arm Dumbbell Row","Straight Arm Pulldown","Machine High Row","Machine Low Row","Rack Pull","Conventional Deadlift","Romanian Deadlift","Meadows Row","Reverse Grip Row"],
      home: ["Pull Up","Chin Up","Inverted Row","Band Lat Pulldown","Band Seated Row","Door Towel Row","Back Widow","Superman Hold","Superman Raise","Prone Y Raise","Prone T Raise","Bird Dog Row","Backpack Bent Row","Single Arm Backpack Row","Hip Hinge Good Morning","Resistance Band Face Pull"]
    },
    biceps: {
      secondary: ["forearms"],
      gym: ["Barbell Curl","EZ Bar Curl","Preacher Curl","Incline Dumbbell Curl","Hammer Curl","Cable Curl","Rope Hammer Curl","Bayesian Curl","Concentration Curl","Machine Biceps Curl","Spider Curl","Drag Curl","Reverse Grip Curl","Cross Body Hammer Curl","High Cable Curl","Seated Alternating Curl"],
      home: ["Band Biceps Curl","Band Hammer Curl","Backpack Curl","Towel Curl Isometric","Doorway Curl","Concentration Curl Seated","Alternating Dumbbell Curl","Zottman Curl","Resistance Band Bayesian Curl","Band Reverse Curl","Bodyweight Towel Curl","Isometric 90 Degree Hold Curl","Tempo Curl Slow Eccentric","Single Arm Backpack Curl","Reverse Curl Light DB","Wrist Supination Curl"]
    },
    triceps: {
      secondary: ["shoulders"],
      gym: ["Cable Rope Pushdown","Straight Bar Pushdown","V Bar Pushdown","Overhead Rope Extension","Skull Crusher","Close Grip Bench Press","Dips Triceps","Machine Dip","Single Arm Cable Pushdown","Kickback Cable","Kickback Dumbbell","Lying EZ Extension","Reverse Grip Pushdown","JM Press","Bench Dip Weighted","PJR Pullover"],
      home: ["Bench Dip","Close Push Up","Diamond Push Up","Chair Dip","Band Pushdown","Band Overhead Extension","Single Arm Band Extension","Bodyweight Triceps Extension","Tate Press Light DB","Overhead Dumbbell Extension","Floor Skull Crusher Dumbbell","Wall Triceps Extension","Tempo Diamond Push Up","Kickback Dumbbell Home","Pause Bench Dip","Isometric Triceps Hold"]
    },
    forearms: {
      secondary: ["biceps"],
      gym: ["Wrist Curl Barbell","Reverse Wrist Curl","Farmer Walk","Plate Pinch Hold","Hammer Curl Heavy","Cable Wrist Curl","Cable Reverse Curl","Reverse EZ Curl","Behind Back Wrist Curl","Wrist Roller","Fat Grip Hold","Dead Hang Grip","Towel Grip Pull Up","Pronated DB Curl","Supinated DB Curl","Finger Extension Band"],
      home: ["Wrist Curl Dumbbell","Reverse Wrist Curl Dumbbell","Farmer Walk Home","Towel Squeeze Hold","Rice Bucket Grip","Dead Hang Door Bar","Towel Pull Hold","Plate Pinch Home","Hammer Hold Isometric","Finger Push Up Lean","Band Wrist Flexion","Band Wrist Extension","Grip Trainer Crush","Wrist Pronation Drill","Wrist Supination Drill","Reverse Curl Backpack"]
    },
    legs: {
      secondary: ["abs"],
      gym: ["Back Squat","Front Squat","Leg Press","Hack Squat","Leg Extension","Lying Leg Curl","Seated Leg Curl","Romanian Deadlift","Bulgarian Split Squat","Walking Lunge","Hip Thrust","Glute Bridge Barbell","Calf Raise Standing","Calf Raise Seated","Smith Squat","Cable Pull Through"],
      home: ["Bodyweight Squat","Jump Squat","Goblet Squat","Split Squat","Reverse Lunge","Walking Lunge Home","Step Up","Wall Sit","Single Leg RDL","Hip Thrust Home","Glute Bridge Home","Single Leg Glute Bridge","Nordic Curl Assisted","Calf Raise Single Leg","Pistol Squat Assisted","Cossack Squat"]
    },
    abs: {
      secondary: ["legs"],
      gym: ["Cable Crunch","Hanging Leg Raise","Ab Wheel Rollout","Machine Crunch","Decline Sit Up","Roman Chair Leg Raise","Weighted Plank","Cable Woodchopper","Pallof Press","Knee Raise Captain Chair","Swiss Ball Crunch","Toes To Bar","Dragon Flag Progression","Landmine Rotation","Reverse Crunch Bench","Oblique Cable Crunch"],
      home: ["Crunch","Reverse Crunch","Leg Raise","Flutter Kick","Scissor Kick","Plank","Side Plank","Mountain Climber","V Up","Dead Bug","Bicycle Crunch","Russian Twist","Hollow Hold","Toe Touch Crunch","Sit Up","Plank Shoulder Tap"]
    },
    shoulders: {
      secondary: ["triceps"],
      gym: ["Overhead Press Barbell","Seated Dumbbell Press","Arnold Press","Lateral Raise Dumbbell","Cable Lateral Raise","Machine Shoulder Press","Rear Delt Fly Machine","Face Pull","Front Raise Plate","Upright Row EZ","Smith Shoulder Press","Single Arm Cable Raise","Y Raise Incline","Reverse Pec Deck","Landmine Press","Dumbbell Shrug"],
      home: ["Pike Push Up","Handstand Push Up Progression","Shoulder Tap Push Up","Band Overhead Press","Band Lateral Raise","Band Front Raise","Band Rear Delt Pull","Dumbbell Lateral Raise Home","Dumbbell Front Raise Home","Bent Over Rear Delt Raise","Wall Walk","Wall Handstand Hold","Scaption Raise","Plate Front Raise Home","Towel Face Pull Home","Shrug Backpack"]
    },
  };

  const inferEquipment = (name, place) => {
    if (place === "home") return "bodyweight";
    if (/Cable|Band/i.test(name)) return "cable";
    if (/Machine|Smith/i.test(name)) return "machine";
    if (/Barbell|EZ|Landmine/i.test(name)) return "barbell";
    if (/Dumbbell|DB/i.test(name)) return "dumbbells";
    return "mixed";
  };
  const inferDifficulty = (idx) => (idx < 5 ? "beginner" : idx < 11 ? "intermediate" : "advanced");
  const placeLabel = { gym: "Gym", home: "Home" };
  const list = [];
  let index = 1;

  Object.entries(CATALOG).forEach(([muscle, spec]) => {
    ["gym", "home"].forEach((place) => {
      (spec[place] || []).forEach((name, i) => {
        const equipment = inferEquipment(name, place);
        const q = `${name} exercise tutorial`;
        list.push({
          id: `ext_${muscle}_${place}_${i + 1}`,
          name: `${name} (${placeLabel[place]})`,
          primaryMuscle: muscle,
          secondaryMuscles: spec.secondary || [],
          equipment,
          place,
          difficulty: inferDifficulty(i),
          cues: ["ثبّت الجذع وتحكم بالمدى الحركي الكامل.", "التنفس: زفير وقت الدفع/السحب وشهيق وقت النزول."],
          commonMistakes: ["وزن أعلى من التحكم الفني.", "سرعة عالية بدون ثبات مفصل."],
          animation: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
          video: `https://www.youtube.com/results?search_query=${encodeURIComponent(q + " " + place)}`,
          source: "extended",
          index: index++,
        });
      });
    });
  });

  // Expand to 1000+ entries with meaningful variants (tempo, unilateral, paused).
  const variants = ["Tempo", "Paused", "Unilateral"];
  const expanded = [...list];
  for (const ex of list) {
    for (const tag of variants) {
      expanded.push({
        ...ex,
        id: `${ex.id}_${tag.toLowerCase()}`,
        name: `${ex.name} - ${tag}`,
        difficulty: tag === "Unilateral" ? "advanced" : ex.difficulty,
        cues: [...(ex.cues || []), `نسخة ${tag}: حافظ على ثبات الحركة طوال التمرين.`],
        index: index++,
      });
    }
  }
  return expanded;
})();

// Expose for other scripts that read from window namespace.
window.WORKOUT_LIBRARY_500 = WORKOUT_LIBRARY_500;
