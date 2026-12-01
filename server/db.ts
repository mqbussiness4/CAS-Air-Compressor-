import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'najdair.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS linkedin_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title_en TEXT NOT NULL,
    title_ar TEXT NOT NULL,
    excerpt_en TEXT NOT NULL,
    excerpt_ar TEXT NOT NULL,
    content_en TEXT NOT NULL,
    content_ar TEXT NOT NULL,
    linkedin_url TEXT NOT NULL,
    image_url TEXT,
    category TEXT NOT NULL DEFAULT 'Engineering',
    published_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS technicians (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name_en TEXT NOT NULL,
    full_name_ar TEXT NOT NULL,
    headline_en TEXT NOT NULL,
    headline_ar TEXT NOT NULL,
    linkedin_url TEXT NOT NULL,
    phone TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    city TEXT NOT NULL,
    industrial_area_en TEXT NOT NULL,
    industrial_area_ar TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    certifications TEXT NOT NULL,
    brands TEXT NOT NULL,
    is_emergency_24_7 INTEGER NOT NULL DEFAULT 0,
    years_experience INTEGER NOT NULL DEFAULT 5,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS places_cache (
    cache_key TEXT PRIMARY KEY,
    payload TEXT NOT NULL,
    fetched_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

const postCount = db.prepare('SELECT COUNT(*) as cnt FROM linkedin_posts').get() as { cnt: number };
if (postCount.cnt === 0) {
  const insertPost = db.prepare(`
    INSERT INTO linkedin_posts (
      slug, title_en, title_ar, excerpt_en, excerpt_ar,
      content_en, content_ar, linkedin_url, image_url, category, published_at, created_at
    ) VALUES (
      @slug, @title_en, @title_ar, @excerpt_en, @excerpt_ar,
      @content_en, @content_ar, @linkedin_url, @image_url, @category, @published_at, @created_at
    )
  `);

  const now = new Date().toISOString();
  const seedPosts = [
    {
      slug: 'high-ambient-55c-vsd-compressors-jubail-petrochem',
      title_en: 'Sizing VSD Rotary Screw Compressors for 55°C Ambient Summers in Jubail 2',
      title_ar: 'تصميم الضواغط اللولبية VSD لتحمل صيف ٥٥ درجة مئوية في الجبيل ٢',
      excerpt_en:
        'Why standard 40°C European nameplate compressors derate or trip on thermal overload between June and September in the Eastern Province—and how oversized plate-fin coolers prevent unplanned downtime.',
      excerpt_ar:
        'لماذا تتوقف الضواغط المصممة لدرجة ٤٠ مئوية في صيف المنطقة الشرقية، وكيف تحافظ المبردات الموسعة وفلاتر الغبار الدوامية على استمرارية الإنتاج.',
      content_en:
        'Across Jubail Industrial City and Dammam 2nd Industrial City, utility compressor rooms frequently record intake temperatures exceeding 52°C during peak summer afternoon shifts.\n\nStandard rotary screw units rated to ISO 1217 at 40°C ambient experience steep increases in airend discharge temperature, accelerated PAO oil oxidation, and VFD inverter current derating.\n\nKey engineering specifications for KSA installations:\n1. Specify 55°C ambient-rated cooling packages with at least 25% extra heat-rejection surface area.\n2. Mandate IP55 tropicalized Class H insulation on permanent-magnet VSD motors.\n3. Install dual-stage cyclonic sand pre-filtration ahead of cabinet intake louvers.\n4. Pair every screw package with a high-inlet-temperature refrigerated or desiccant dryer sized for 60°C compressed air entry.',
      content_ar:
        'في مدينتي الجبيل الصناعية والدمام الصناعية الثانية، تتجاوز درجات حرارة الهواء الداخل إلى غرف الضواغط ٥٢ درجة مئوية خلال ساعات الذروة الصيفية.\n\nالضواغط القياسية المصممة وفق معيار ٤٠ درجة مئوية تتعرض لارتفاع حرارة الطرد وتأكسد الزيت السريع وتقليص تيار محولات التردد VFD.\n\nالتوصيات الهندسية الأساسية للمصانع السعودية:\n١. اعتماد مبردات مصممة لدرجة حرارة محيطة ٥٥ مئوية بمساحة تبادل حراري إضافية بنسبة ٢٥٪.\n٢. استخدام محركات VSD بعزل حراري من الفئة H وحماية IP55.\n٣. تركيب فلاتر سحب دوامية ثنائية المرحلة لمواجهة العواصف الرملية.\n٤. مواءمة مجففات الهواء لتحمل حرارة دخول تصل إلى ٦٠ درجة مئوية.',
      linkedin_url: 'https://www.linkedin.com/feed/update/urn:li:activity:7261001001001001001',
      image_url: '/src/assets/images/compressor_rotary_screw_1796068307905.jpg',
      category: 'Thermal Engineering',
      published_at: '2026-11-18',
      created_at: now,
    },
    {
      slug: 'saudi-electricity-tariff-compressed-air-leak-audit',
      title_en: 'Cutting Annual Compressed Air Losses by 42,000 SAR at 0.18 SAR/kWh',
      title_ar: 'خفض خسائر تسربات الهواء المضغوط بمقدار ٤٢,٠٠٠ ريال سنوياً بتعرفة ٠.١٨ ريال',
      excerpt_en:
        'Field audit findings from three Riyadh packaging plants show how fixing twelve 3mm–5mm coupling leaks recovers 14.5 kW of wasted baseload power.',
      excerpt_ar:
        'نتائج تدقيق ميداني لثلاثة مصانع تغليف في الرياض توضح كيف يوفّر إصلاح ١٢ تسرباً بقطر ٣–٥ ملم نحو ١٤.٥ كيلوواط من الهدر الكهربائي المستمر.',
      content_en:
        'In 24/7 Saudi manufacturing facilities operating 8,000+ hours annually, a single 4 mm compressed air leak at 7.5 Bar wastes approximately 1.24 m³/min (44 CFM) continuously.\n\nAt an average specific power of 6.5 kW per m³/min and the Saudi industrial electricity tariff of 0.18 SAR/kWh, that single leak costs over 11,600 SAR every year—often unnoticed behind machinery noise.\n\nBy conducting quarterly ultrasonic leak tagging and dropping header setpoint from 8.5 Bar to 7.2 Bar, plants routinely achieve 18% to 26% net compressor energy savings with payback periods under four months.',
      content_ar:
        'في المصانع السعودية التي تعمل بنظام ٢٤/٧ لأكثر من ٨٠٠٠ ساعة سنوياً، يتسبب ثقب واحد بقطر ٤ ملم عند ضغط ٧.٥ بار في هدر ١.٢٤ م³/دقيقة بشكل مستمر.\n\nوبمتوسط قدرة نوعية ٦.٥ كيلوواط لكل م³/دقيقة وبتعرفة كهرباء صناعية ٠.١٨ ريال/ك.و.س، يكلف هذا التسرب الواحد أكثر من ١١,٦٠٠ ريال سنوياً دون أن يُلاحظ بسبب ضوضاء خطوط الإنتاج.\n\nعبر الفحص الدوري بالموجات فوق الصوتية وخفض ضغط الشبكة من ٨.٥ بار إلى ٧.٢ بار، تحقق المصانع وفورات طاقة تتراوح بين ١٨٪ و٢٦٪ بفترة استرداد أقل من ٤ أشهر.',
      linkedin_url: 'https://www.linkedin.com/feed/update/urn:li:activity:7262002002002002002',
      image_url: '/src/assets/images/hero_ksa_compressor_plant_1796068307319.jpg',
      category: 'Energy Audits',
      published_at: '2026-11-12',
      created_at: now,
    },
    {
      slug: 'iso-8573-class-0-oil-free-food-pharma-riyadh',
      title_en: 'ISO 8573-1 Class 0 Oil-Free Air Standards for Riyadh Pharma & Dairy Plants',
      title_ar: 'معيار ISO 8573-1 Class 0 للهواء الخالي من الزيت في مصانع الأدوية والأغذية',
      excerpt_en:
        'Why SFDA-inspected food and pharmaceutical lines are migrating from coalescing-filtered lubricated compressors to certified Class 0 scroll and tooth packages.',
      excerpt_ar:
        'لماذا تنتقل خطوط الأغذية والأدوية الخاضعة لرقابة هيئة الغذاء والدواء إلى الضواغط المعتمدة الخالية من الزيت Class 0.',
      content_en:
        'Any compressed air contacting product packaging, tablet coating, or dairy fermentation vessels falls under strict contamination controls.\n\nWhile oil-injected compressors paired with activated carbon filters can reduce oil aerosol under ideal conditions, a failed condensate drain or high-temperature breakthrough at 50°C ambient can contaminate downstream batch tanks.\n\nISO 8573-1 Class 0 certified oil-free scroll and tooth compressors eliminate oil from the compression chamber altogether, ensuring deterministic purity and simpler SFDA audit compliance.',
      content_ar:
        'يخضع أي هواء مضغوط يلامس تغليف المنتجات أو كبسولات الأدوية أو خزانات الألبان لرقابة صارمة ضد التلوث.\n\nورغم أن فلاتر الكربون النشط تقلل بخار الزيت، فإن تعطل مصرف التكثيف أو ارتفاع الحرارة المحيطة قد يسمح بمرور آثار الزيت إلى خط الإنتاج.\n\nتوفر الضواغط الحلزونية والمسننة المعتمدة Class 0 هواءً نقياً خالياً من الزيت من غرفة الانضغاط مباشرة، مما يضمن اجتياز تدقيق الجودة بوثوقية تامة.',
      linkedin_url: 'https://www.linkedin.com/feed/update/urn:li:activity:7263003003003003003',
      image_url: '/src/assets/images/compressor_oil_free_1796068308344.jpg',
      category: 'Purity & Compliance',
      published_at: '2026-11-05',
      created_at: now,
    },
    {
      slug: 'desiccant-vs-refrigerated-dryers-red-sea-humidity',
      title_en: 'Desiccant vs. Refrigerated Dryers in High-Humidity Yanbu & Jeddah Coastal Plants',
      title_ar: 'مقارنة مجففات الامتزاز والمجففات المبردة في رطوبة جدة وينبع الساحلية',
      excerpt_en:
        'Coastal relative humidity above 85% multiplies condensate load inside air receivers. Learn how to select +3°C vs. -40°C pressure dew point systems.',
      excerpt_ar:
        'الرطوبة الساحلية العالية تضاعف كمية المياه المتكثفة في الخزانات؛ دليل اختيار نقطة الندى المناسبة بين +٣°م و -٤٠°م.',
      content_en:
        'A 90 kW compressor operating in Jeddah 3rd Industrial City at 38°C and 80% relative humidity draws in over 42 liters of water vapor every single shift.\n\nFor general pneumatic cylinders and indoor workshops, a tropicalized refrigerated dryer achieving +3°C pressure dew point suffices—provided the condenser is rated for 50°C ambient.\n\nFor exposed outdoor instrumentation piping, powder coating, or petrochemical control valves in Yanbu, a twin-tower desiccant dryer (-40°C dew point) with dew-point demand switching prevents corrosion and purge air waste.',
      content_ar:
        'يسحب ضاغط بقدرة ٩٠ كيلوواط في الصناعية الثالثة بجدة عند رطوبة ٨٠٪ أكثر من ٤٢ لتراً من بخار الماء في كل وردية عمل.\n\nللتطبيقات العامة والورش المغلقة يكفي المجفف المبرد (+٣°م) بشرط أن يتحمل مكثفه حرارة ٥٠°م، بينما تتطلب الخطوط المكشوفة وصمامات البتروكيماويات في ينبع مجففات الامتزاز (-٤٠°م) المزودة بحساس نقطة الندى لتوفير هواء التنظيف.',
      linkedin_url: 'https://www.linkedin.com/feed/update/urn:li:activity:7264004004004004004',
      image_url: '/src/assets/images/air_treatment_dryer_1796068309389.jpg',
      category: 'Air Treatment',
      published_at: '2026-10-28',
      created_at: now,
    },
    {
      slug: 'predictive-vibration-monitoring-centrifugal-aramco-vendors',
      title_en: 'Condition-Based Maintenance for Multi-Stage Centrifugal Compressors',
      title_ar: 'الصيانة التنبؤية واهتزازات الضواغط الطاردة المركزية متعددة المراحل',
      excerpt_en:
        'Implementing API 670 vibration diagnostics and intercooler fouling delta-T tracking for refinery plant-air skids in the Eastern Province.',
      excerpt_ar:
        'تطبيق قياسات الاهتزاز API 670 ومراقبة كفاءة المبردات البينية لوحدات هواء المصافي في المنطقة الشرقية.',
      content_en:
        'Centrifugal turbo compressors deliver unmatched efficiency above 250 kW, but intercooler scaling from hard industrial cooling water quietly drives up stage-2 discharge temperatures and surge risk.\n\nTracking approach temperature differential alongside high-frequency pinion shaft vibration enables maintenance leads to schedule tube-bundle cleaning before summer peak loads.',
      content_ar:
        'توفر الضواغط الطاردة المركزية كفاءة استثنائية فوق ٢٥٠ كيلوواط، إلا أن ترسبات مياه التبريد في المبادلات البينية ترفع حرارة المرحلة الثانية وتزيد مخاطر التموج.\n\nمراقبة فرق الحرارة إلى جانب اهتزازات عمود الترس السريع تتيح لفرق الصيانة جدولة تنظيف المبادلات قبل ذروة الصيف.',
      linkedin_url: 'https://www.linkedin.com/feed/update/urn:li:activity:7265005005005005005',
      image_url: '/src/assets/images/compressor_centrifugal_1796068309297.jpg',
      category: 'Reliability',
      published_at: '2026-10-19',
      created_at: now,
    },
  ];

  const txPosts = db.transaction(() => {
    for (const p of seedPosts) {
      insertPost.run(p);
    }
  });
  txPosts();
}

const techCount = db.prepare('SELECT COUNT(*) as cnt FROM technicians').get() as { cnt: number };
if (techCount.cnt === 0) {
  const insertTech = db.prepare(`
    INSERT INTO technicians (
      full_name_en, full_name_ar, headline_en, headline_ar, linkedin_url,
      phone, whatsapp, city, industrial_area_en, industrial_area_ar,
      lat, lng, certifications, brands, is_emergency_24_7, years_experience, status, created_at
    ) VALUES (
      @full_name_en, @full_name_ar, @headline_en, @headline_ar, @linkedin_url,
      @phone, @whatsapp, @city, @industrial_area_en, @industrial_area_ar,
      @lat, @lng, @certifications, @brands, @is_emergency_24_7, @years_experience, @status, @created_at
    )
  `);

  const now = new Date().toISOString();
  const seedTechs = [
    {
      full_name_en: 'Eng. Khalid Al-Qahtani',
      full_name_ar: 'م. خالد القحطاني',
      headline_en: 'Senior Rotary Screw & VSD Inverter Specialist · Airend Overhaul',
      headline_ar: 'مهندس صيانة ضواغط لولبية ومحركات VSD · توضيب وحدات الضغط',
      linkedin_url: 'https://www.linkedin.com/in/khalid-qahtani-compressed-air-ksa',
      phone: '+966 50 412 8891',
      whatsapp: '+966504128891',
      city: 'Riyadh',
      industrial_area_en: 'Riyadh 2nd Industrial City, Phase 3',
      industrial_area_ar: 'المدينة الصناعية الثانية بالرياض، المرحلة ٣',
      lat: 24.5482,
      lng: 46.9014,
      certifications: JSON.stringify(['SCE Accredited Mechanical Engineer', 'ISO 11011 Air Auditor']),
      brands: JSON.stringify(['Atlas Copco', 'Kaeser', 'Ingersoll Rand']),
      is_emergency_24_7: 1,
      years_experience: 14,
      status: 'approved',
      created_at: now,
    },
    {
      full_name_en: 'Tariq Al-Harbi',
      full_name_ar: 'طارق الحربي',
      headline_en: 'Desiccant Dryer & Ultrasonic Leak Audit Technician',
      headline_ar: 'فني مجففات الامتزاز وكشف تسربات الهواء بالموجات فوق الصوتية',
      linkedin_url: 'https://www.linkedin.com/in/tariq-harbi-pneumatic-riyadh',
      phone: '+966 55 781 3042',
      whatsapp: '+966557813042',
      city: 'Riyadh',
      industrial_area_en: 'Al Sulay Industrial District, Exit 18',
      industrial_area_ar: 'منطقة السلي الصناعية، مخرج ١٨',
      lat: 24.6371,
      lng: 46.8425,
      certifications: JSON.stringify(['CAGi Certified System Specialist', 'Ultrasonic Leak Level II']),
      brands: JSON.stringify(['Atlas Copco', 'Gardner Denver', 'Sullair']),
      is_emergency_24_7: 0,
      years_experience: 9,
      status: 'approved',
      created_at: now,
    },
    {
      full_name_en: 'Eng. Faisal Al-Dosari',
      full_name_ar: 'م. فيصل الدوسري',
      headline_en: 'Centrifugal & Oil-Free Instrument Air Lead (Petrochem)',
      headline_ar: 'مهندس ضواغط طاردة مركزية وهواء الأجهزة الخالي من الزيت',
      linkedin_url: 'https://www.linkedin.com/in/faisal-dosari-jubail-turbocompressors',
      phone: '+966 54 902 1175',
      whatsapp: '+966549021175',
      city: 'Jubail',
      industrial_area_en: 'Jubail 2 Industrial Support Zone',
      industrial_area_ar: 'منطقة المساندة الصناعية بالجبيل ٢',
      lat: 27.0112,
      lng: 49.5582,
      certifications: JSON.stringify(['API 672 Rotating Equipment', 'ISO 8573 Purity Testing']),
      brands: JSON.stringify(['Ingersoll Rand', 'Atlas Copco', 'Sullair']),
      is_emergency_24_7: 1,
      years_experience: 16,
      status: 'approved',
      created_at: now,
    },
    {
      full_name_en: 'Nasser Al-Ghamdi',
      full_name_ar: 'ناصر الغامدي',
      headline_en: 'VSD Drive Diagnostics & High-Ambient Cooling Modifications',
      headline_ar: 'فني تشخيص محولات VSD وتعديلات التبريد للمناطق الحارة',
      linkedin_url: 'https://www.linkedin.com/in/nasser-ghamdi-dammam-compressors',
      phone: '+966 56 319 4420',
      whatsapp: '+966563194420',
      city: 'Dammam',
      industrial_area_en: 'Dammam 2nd Industrial City (MODON)',
      industrial_area_ar: 'المدينة الصناعية الثانية بالدمام (مدن)',
      lat: 26.2564,
      lng: 49.9412,
      certifications: JSON.stringify(['Kaeser Sigma Control Certified', 'Electrical VFD Specialist']),
      brands: JSON.stringify(['Kaeser', 'Gardner Denver', 'Atlas Copco']),
      is_emergency_24_7: 1,
      years_experience: 11,
      status: 'approved',
      created_at: now,
    },
    {
      full_name_en: 'Omar Al-Zahrani',
      full_name_ar: 'عمر الزهراني',
      headline_en: 'Oil-Free Scroll & Food/Pharma Air Purity Service Engineer',
      headline_ar: 'مهندس صيانة الضواغط الخالية من الزيت لمصانع الأغذية والدواء',
      linkedin_url: 'https://www.linkedin.com/in/omar-zahrani-jeddah-oilfree',
      phone: '+966 50 662 9104',
      whatsapp: '+966506629104',
      city: 'Jeddah',
      industrial_area_en: 'Jeddah 3rd Industrial City, Al Khumrah',
      industrial_area_ar: 'المدينة الصناعية الثالثة بجدة، الخمرة',
      lat: 21.3126,
      lng: 39.2544,
      certifications: JSON.stringify(['ISO 8573-1 Class 0 Commissioning', 'SCE Mechanical']),
      brands: JSON.stringify(['Atlas Copco', 'Ingersoll Rand', 'Kaeser']),
      is_emergency_24_7: 1,
      years_experience: 12,
      status: 'approved',
      created_at: now,
    },
    {
      full_name_en: 'Sami Al-Juhani',
      full_name_ar: 'سامي الجهني',
      headline_en: 'High-Pressure PET Booster & Desiccant Tower Overhaul',
      headline_ar: 'فني رافعات الضغط العالي وتجديد أبراج التجفيف في ينبع',
      linkedin_url: 'https://www.linkedin.com/in/sami-juhani-yanbu-pneumatics',
      phone: '+966 53 140 7782',
      whatsapp: '+966531407782',
      city: 'Yanbu',
      industrial_area_en: 'Yanbu Royal Commission Light Industrial Park',
      industrial_area_ar: 'المنطقة الصناعية الخفيفة بالهيئة الملكية بينبع',
      lat: 24.0232,
      lng: 38.1901,
      certifications: JSON.stringify(['ASME Pressure Vessel Inspection', '40 Bar Piston Specialist']),
      brands: JSON.stringify(['Gardner Denver', 'Sullair', 'Ingersoll Rand']),
      is_emergency_24_7: 0,
      years_experience: 8,
      status: 'approved',
      created_at: now,
    },
    {
      full_name_en: 'Majed Al-Balawi',
      full_name_ar: 'ماجد البلوي',
      headline_en: 'Portable Diesel 55°C Oilfield & Civil Tunneling Compressors',
      headline_ar: 'فني ضواغط الديزل المتنقلة لمشاريع نيوم وتبوك والطرق',
      linkedin_url: 'https://www.linkedin.com/in/majed-balawi-neom-compressors',
      phone: '+966 59 833 2219',
      whatsapp: '+966598332219',
      city: 'NEOM / Tabuk',
      industrial_area_en: 'Tabuk Industrial Logistics Corridor',
      industrial_area_ar: 'الممر اللوجستي والصناعي بتبوك - نيوم',
      lat: 28.3998,
      lng: 36.5715,
      certifications: JSON.stringify(['Tier-4 / Stage-V Diesel Airend Tech', 'OSHA Oilfield Safety']),
      brands: JSON.stringify(['Sullair', 'Atlas Copco', 'Ingersoll Rand']),
      is_emergency_24_7: 1,
      years_experience: 10,
      status: 'approved',
      created_at: now,
    },
    {
      full_name_en: 'Abdulrahman Al-Mutairi',
      full_name_ar: 'عبدالرحمن المطيري',
      headline_en: 'Rotary Screw PM Contracts & Aluminum Air Ring Piping',
      headline_ar: 'مهندس عقود الصيانة الوقائية وشبكات أنابيب الألمنيوم بالقصيم',
      linkedin_url: 'https://www.linkedin.com/in/abdulrahman-mutairi-qassim-air',
      phone: '+966 55 209 6431',
      whatsapp: '+966552096431',
      city: 'Qassim',
      industrial_area_en: 'Qassim 1st Industrial City, Buraidah',
      industrial_area_ar: 'المدينة الصناعية الأولى بالقصيم، بريدة',
      lat: 26.2867,
      lng: 43.9985,
      certifications: JSON.stringify(['Modular Piping Designer', 'Preventive Maintenance Lead']),
      brands: JSON.stringify(['Kaeser', 'Atlas Copco', 'Gardner Denver']),
      is_emergency_24_7: 0,
      years_experience: 7,
      status: 'approved',
      created_at: now,
    },
    {
      full_name_en: 'Yasser Al-Subaie (Pending Review)',
      full_name_ar: 'ياسر السبيعي (بانتظار الاعتماد)',
      headline_en: 'Freelance Pneumatic Valve & Screw Compressor Technician',
      headline_ar: 'فني مستقل لصيانة الصمامات الهوائية والضواغط اللولبية',
      linkedin_url: 'https://www.linkedin.com/in/yasser-subaie-khobar-tech',
      phone: '+966 54 321 9900',
      whatsapp: '+966543219900',
      city: 'Al Khobar',
      industrial_area_en: 'Al Khobar Thuqbah Industrial Workshop Zone',
      industrial_area_ar: 'منطقة الورش الصناعية بالثقبة، الخبر',
      lat: 26.2794,
      lng: 50.1971,
      certifications: JSON.stringify(['TVTC Industrial Mechanics Diploma']),
      brands: JSON.stringify(['Ingersoll Rand', 'Gardner Denver']),
      is_emergency_24_7: 1,
      years_experience: 6,
      status: 'pending',
      created_at: now,
    },
  ];

  const txTechs = db.transaction(() => {
    for (const t of seedTechs) {
      insertTech.run(t);
    }
  });
  txTechs();
}
