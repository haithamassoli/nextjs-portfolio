import type { I18n, I18nBlocks, Project, ProjectLinks } from './types';

/**
 * Projects that are newer than the list in `projects.ts`, in English and Arabic.
 *
 * Every claim comes from the repo itself: README, PRD, docs, changelog, code or store listing.
 * Figures are the ones the repo records, with the machine or scope they were measured on.
 */
export const newProjects: Project[] = [
	{
		slug: 'quran',
		title: { en: 'Ay wa Bayan', ar: 'آي وبيان' },
		tagline: {
			en: 'Read the Quran, study its verses, and review what you have memorised.',
			ar: 'اقرأ القرآن، وتدبّر آياته، وراجع حفظك.',
		},
		summary: {
			en: 'A Quran app for Android, iOS and the web. All 604 pages of the mushaf work offline, with tajweed colours, tafsir, word meanings and grammar one long press away. A recitation check follows your voice on the device and points out words to review.',
			ar: 'تطبيق للقرآن الكريم على أندرويد وiOS والويب. تعمل صفحات المصحف الـ604 دون اتصال، ومعها ألوان التجويد والتفسير ومعاني الكلمات والإعراب بضغطة مطوّلة على الآية. ويتابع التسميع صوتك على جهازك وينبّهك إلى الكلمات التي تحتاج إلى مراجعة.',
		},
		category: 'mobile',
		status: 'shipped',
		featured: true,
		year: '2026',
		role: {
			en: 'Solo: product, design and engineering',
			ar: 'منفردًا: المنتج والتصميم والبرمجة',
		},
		stack: [
			'Kotlin Multiplatform',
			'Compose Multiplatform',
			'Swift',
			'Next.js',
			'TypeScript',
			'React',
			'Tilawa',
			'ONNX Runtime Web',
			'Tailwind CSS',
			'Turborepo',
		],
		cover: '/projects/quran.jpg',
		gallery: [
			'/apps/quran-1.jpg',
			'/apps/quran-2.jpg',
			'/apps/quran-3.jpg',
			'/apps/quran-4.jpg',
			'/apps/quran-5.jpg',
		],
		links: {
			live: 'https://quran.assoli.site',
			appStore: 'https://apps.apple.com/app/id6846642919',
			playGoogle:
				'https://play.google.com/store/apps/details?id=com.haithamassoli.aywabayan',
			github: 'https://github.com/haithamassoli/quran',
		},
		overview: {
			en: [
				'Reading, tafsir, memorisation, listening and prayer times usually live in separate apps, and your place is lost each time you switch. Ay wa Bayan keeps them around one mushaf page and opens where you stopped.',
				'Long-press a verse number to read its commentary, word meanings, grammar and morphology. Al-Mukhtasar comes with the app, and 34 more books can be downloaded one at a time and kept for offline reading. Bookmarks in four colours, favourites and notes all show on the page itself.',
				'For memorisation you can hide the text and reveal it word by word, repeat a passage after a reciter, follow a daily plan, or recite aloud and let the app follow. Listening covers 57 reciters in the Hafs narration, with full downloads and a sleep timer.',
				'There is no account, no ads and no tracking. Reading history, marks and recitation reports stay on the device.',
			],
			ar: [
				'تتوزّع القراءة والتفسير والحفظ والاستماع ومواقيت الصلاة عادةً على تطبيقات منفصلة، ويضيع موضعك كلما انتقلت بينها. يجمعها «آي وبيان» حول صفحة مصحف واحدة، ويفتح حيث توقفت.',
				'اضغط مطوّلًا على رقم الآية لتقرأ تفسيرها ومعاني كلماتها وإعرابها وصرفها. يأتي «المختصر في التفسير» مع التطبيق، ويمكن تنزيل 34 كتابًا آخر كلٌّ على حدة وقراءتها دون اتصال. وتظهر الفواصل بألوانها الأربعة والمفضلة والملاحظات على الصفحة نفسها.',
				'وللحفظ يمكنك إخفاء النص وكشفه كلمةً كلمة، أو ترديد مقطع بعد القارئ، أو اتباع ورد يومي، أو القراءة بصوت مسموع ليتابعك التطبيق. ويضم الاستماع 57 قارئًا برواية حفص، مع تنزيل التلاوات كاملة ومؤقّت للنوم.',
				'بلا حساب ولا إعلانات ولا تتبّع. يبقى سجل القراءة والعلامات وتقارير التسميع على الجهاز.',
			],
		},
		challenges: [
			{
				title: {
					en: 'A recitation check that can be wrong',
					ar: 'تسميع قد يخطئ',
				},
				problem: {
					en: 'Speech models mishear. One that marks a correct word as a mistake, or misses a real one, does harm when the text is the Quran and the reader trusts the app.',
					ar: 'نماذج التعرّف على الصوت تخطئ السماع. والنموذج الذي يعدّ كلمة صحيحة خطأً، أو يفوّت خطأً حقيقيًا، يضرّ حين يكون النص قرآنًا والقارئ يثق بالتطبيق.',
				},
				solution: {
					en: 'Notes are shown as places to review, not verdicts. You can listen to your own recording, dismiss a note that is wrong, and choose how strict the check is. The guide says plainly that the model can miss mistakes or flag correct words, and sends the reader to a teacher for tajweed.',
					ar: 'تُعرض الملاحظات مواضعَ للمراجعة لا أحكامًا. يمكنك سماع تسجيلك، واستبعاد الملاحظة غير الصحيحة، واختيار مستوى التحقّق. ويذكر الدليل صراحةً أن النموذج قد يخطئ في تحديد الكلمة أو يفوّت خطأً، ويحيل القارئ إلى معلّم متقن لضبط التجويد.',
				},
			},
			{
				title: {
					en: 'Your voice should not leave the phone',
					ar: 'صوتك لا يغادر الهاتف',
				},
				problem: {
					en: 'Sending recitation to a server is the easy way to run a speech model. It also means a stranger holds recordings of your voice, and nothing works without a connection.',
					ar: 'إرسال التلاوة إلى خادم أسهل طريقة لتشغيل نموذج صوتي. لكنه يعني أن جهة أخرى تحتفظ بتسجيلات صوتك، وأن لا شيء يعمل دون اتصال.',
				},
				solution: {
					en: 'The model is downloaded once and runs on the device, with its usage statistics turned off. The recording is deleted when you close the review unless you save it yourself.',
					ar: 'يُنزَّل النموذج مرة واحدة ويعمل على الجهاز، مع تعطيل إرسال إحصاءات الاستخدام فيه. ويُحذف التسجيل عند إغلاق المراجعة ما لم تحفظه بنفسك.',
				},
			},
			{
				title: {
					en: 'Three platforms, one set of rules',
					ar: 'ثلاث منصات وقواعد واحدة',
				},
				problem: {
					en: 'Page layout, search, the memorisation plan and backups have to behave the same everywhere. Written three times, they would drift apart, and a reader moving from phone to web would notice.',
					ar: 'يجب أن يتطابق سلوك تخطيط الصفحات والبحث وخطة الحفظ والنسخ الاحتياطي في كل مكان. ولو كُتبت ثلاث مرات لتباعدت، ولاحظ ذلك من ينتقل من الهاتف إلى الويب.',
				},
				solution: {
					en: 'The core is written once in Kotlin. Android and iOS share it along with a Compose interface, and the Next.js site uses the same core compiled to JavaScript. A backup file made on one of them opens on the others.',
					ar: 'كُتبت النواة مرة واحدة بـ Kotlin. يتشاركها أندرويد وiOS مع واجهة Compose واحدة، ويستخدم موقع Next.js النواة نفسها بعد تحويلها إلى جافاسكربت. وملف النسخة الاحتياطية من أحدها يُفتح على البقية.',
				},
			},
		],
		outcomes: {
			en: [
				'Published on the App Store and Google Play, with a web version.',
				'All 604 pages and one tafsir available offline from the first launch.',
				'34 further books on tafsir, grammar, vocabulary and recitation, downloaded on demand.',
				'Recitation is checked on the device; no audio is sent to a server.',
			],
			ar: [
				'منشور على App Store وGoogle Play، مع نسخة ويب.',
				'صفحات المصحف الـ604 وتفسير كامل متاحة دون اتصال من أول تشغيل.',
				'34 كتابًا إضافيًا في التفسير والإعراب والغريب والقراءات، تُنزَّل عند الطلب.',
				'يُفحص التسميع على الجهاز، ولا يُرسل الصوت إلى أي خادم.',
			],
		},
		sourced: true,
	},
	{
		slug: 'sitr',
		title: { en: 'Sitr', ar: 'سِتر' },
		tagline: {
			en: 'Covers people on your Mac screen as they appear, in every app.',
			ar: 'يغطّي الأشخاص على شاشة الماك لحظة ظهورهم، في كل التطبيقات.',
		},
		summary: {
			en: 'A macOS menu bar app that finds people on the screen and covers the whole body of women, men or everyone with a blur, pixels or a solid block. It works across browsers, chat apps, photos and video. The app has no network permission, so no screen image can leave the Mac.',
			ar: 'تطبيق في شريط قوائم macOS يكتشف الأشخاص على الشاشة ويغطّي أجسامهم كاملة، نساءً أو رجالًا أو الجميع، بتشويش أو بكسلة أو لون مصمت. يعمل في المتصفحات وتطبيقات المحادثة والصور والفيديو. ولا يملك التطبيق إذن الشبكة، فلا يمكن لصورة من الشاشة أن تغادر الجهاز.',
		},
		category: 'ai',
		status: 'live',
		featured: false,
		year: '2026',
		role: { en: 'Solo', ar: 'منفردًا' },
		stack: [
			'Swift',
			'ScreenCaptureKit',
			'Core ML',
			'Vision',
			'YOLOX-S',
			'Python',
			'Demucs',
			'PyTorch',
			'ONNX Runtime Web',
			'Astro',
		],
		cover: '/projects/sitr.jpg',
		gallery: ['/projects/sitr.jpg'],
		links: {
			live: 'https://sitr.assoli.site',
			github: 'https://github.com/haithamassoli/Sitr',
		},
		overview: {
			en: [
				'A browser extension only covers the browser. On a Mac the same images turn up in Telegram, in a photo library, in a video call. Sitr works on the screen itself, so one app covers all of them.',
				'Each app gets a mode. Blur covers people once they are detected. Curtain covers any part of a window the moment it changes and uncovers it after the check. Off means the app is never captured. Holding a shortcut shows what is underneath, and releasing it covers it again.',
				'It can also remove music from videos in the browser while keeping the speech. That part is optional and runs in a separate helper app, because it needs the network and the screen filter must not have it.',
			],
			ar: [
				'إضافة المتصفح لا تغطي إلا المتصفح. وعلى الماك تظهر الصور نفسها في تيليجرام ومكتبة الصور ومكالمات الفيديو. يعمل «سِتر» على الشاشة نفسها، فيغطيها كلها تطبيق واحد.',
				'لكل تطبيق وضع. «التشويش» يغطي الأشخاص عند اكتشافهم. و«الستارة» تغطي أي جزء يتغيّر من النافذة فورًا ثم تكشفه بعد فحصه. و«إيقاف» يعني أن التطبيق لا يُلتقط أبدًا. والضغط المستمر على اختصار يكشف ما تحت الغطاء، وتركه يعيده.',
				'ويمكنه أيضًا إزالة الموسيقى من فيديوهات المتصفح مع إبقاء الكلام. هذا الجزء اختياري ويعمل في تطبيق مساعد منفصل، لأنه يحتاج إلى الشبكة، ولا يجوز أن تصل الشبكة إلى مرشّح الشاشة.',
			],
		},
		challenges: [
			{
				title: {
					en: 'Asking to see the whole screen',
					ar: 'طلب رؤية الشاشة كلها',
				},
				problem: {
					en: 'The app needs permission to record everything you see. A privacy promise in a README is not enough for that.',
					ar: 'يحتاج التطبيق إذنًا بتسجيل كل ما تراه. ووعد بالخصوصية في ملف README لا يكفي لذلك.',
				},
				solution: {
					en: 'Sitr is sandboxed and ships without any network entitlement, so macOS itself refuses every connection it could try. The README gives the one command that shows this, and the build fails in CI if a network entitlement appears.',
					ar: 'يعمل «سِتر» داخل صندوق الحماية ويُنشر بلا أي صلاحية شبكة، فيرفض macOS نفسه كل اتصال قد يحاوله. ويعرض الـ README الأمر الذي يثبت ذلك، ويفشل البناء في CI إن ظهرت صلاحية شبكة.',
				},
			},
			{
				title: {
					en: 'Detection always arrives a little late',
					ar: 'الكشف يصل متأخرًا دائمًا',
				},
				problem: {
					en: 'In Blur mode a person is covered roughly 100 to 200 ms after appearing. For some people that glimpse is exactly what they installed the app to avoid.',
					ar: 'في وضع التشويش يُغطّى الشخص بعد ظهوره بنحو 100 إلى 200 مللي ثانية. وهذه اللمحة عند بعض الناس هي بالضبط ما ثبّتوا التطبيق لتجنّبه.',
				},
				solution: {
					en: 'Curtain mode reverses the order: cover first, check, then uncover. Scrolling is left out so pages stay readable, and a region that keeps changing, such as a video, falls back to Blur. The README describes the exposure as bounded, not zero.',
					ar: 'يعكس وضع الستارة الترتيب: يغطي أولًا، ثم يفحص، ثم يكشف. ويُستثنى التمرير حتى تبقى الصفحات مقروءة، وتعود المنطقة التي لا تتوقف عن التغيّر، كالفيديو، إلى وضع التشويش. ويصف الـ README مدة الظهور بأنها محدودة لا معدومة.',
				},
			},
			{
				title: {
					en: 'A filter that runs all day must cost little',
					ar: 'مرشّح يعمل طوال اليوم يجب أن يكون خفيفًا',
				},
				problem: {
					en: 'Drawing a cover changed the screen, the change triggered a new capture, and the capture drew the cover again. An almost still screen kept about 30% of a core busy.',
					ar: 'رسم الغطاء يغيّر الشاشة، والتغيير يستدعي التقاطًا جديدًا، والالتقاط يرسم الغطاء من جديد. فكانت شاشة شبه ساكنة تشغل نحو 30% من نواة المعالج.',
				},
				solution: {
					en: 'I broke that loop and skipped frames in which nothing had changed. In the recorded tests on an M3, browsing went from 26 to 30% of a core down to 6 to 8%. The performance notes also list the target it still missed, 1080p video with people.',
					ar: 'كسرت هذه الحلقة وتجاوزت الإطارات التي لم يتغيّر فيها شيء. وفي الاختبارات المسجّلة على جهاز M3 انخفض التصفح من 26 إلى 30% من نواة واحدة إلى 6 إلى 8%. وتذكر ملاحظات الأداء أيضًا الهدف الذي لم يتحقق بعد: فيديو 1080p فيه أشخاص.',
				},
			},
		],
		outcomes: {
			en: [
				'Signed and notarised builds on GitHub Releases for Apple silicon Macs, macOS 15 or later.',
				'Works in any app, with a separate mode for each one.',
				'No network access in the screen filter, checked on every build.',
				'English and Arabic interface, open source under GPL-3.0.',
			],
			ar: [
				'نسخ موقّعة وموثّقة من Apple على GitHub Releases لأجهزة Apple silicon بنظام macOS 15 فأحدث.',
				'يعمل في أي تطبيق، ولكل تطبيق وضعه.',
				'مرشّح الشاشة بلا وصول إلى الشبكة، ويُفحص ذلك مع كل بناء.',
				'واجهة بالعربية والإنجليزية، ومفتوح المصدر برخصة GPL-3.0.',
			],
		},
		sourced: true,
	},
	{
		slug: 'simpilot',
		title: { en: 'SimPilot', ar: 'SimPilot' },
		tagline: {
			en: 'A shared pool of iOS simulators for coding agents on one Mac.',
			ar: 'مجموعة محاكيات iOS مشتركة لوكلاء البرمجة على جهاز ماك واحد.',
		},
		summary: {
			en: 'A command line tool that lends iOS simulators to several coding agents from a fixed pool instead of letting each one boot its own. It queues requests, protects memory, and turns off the iOS services a project does not need so each simulator uses less.',
			ar: 'أداة سطر أوامر تُعير محاكيات iOS لعدة وكلاء برمجة من مجموعة ثابتة بدل أن يشغّل كل وكيل محاكيه الخاص. تنظّم الطلبات في طابور، وتحمي الذاكرة، وتوقف خدمات iOS التي لا يحتاجها المشروع حتى يستهلك كل محاكٍ أقل.',
		},
		category: 'desktop',
		status: 'live',
		featured: false,
		year: '2026',
		role: { en: 'Solo', ar: 'منفردًا' },
		stack: [
			'Node.js',
			'JavaScript',
			'SQLite',
			'simctl',
			'SimSlim',
			'launchd',
			'GitHub Actions',
		],
		cover: '',
		gallery: [],
		links: { github: 'https://github.com/haithamassoli/SimPilot' },
		overview: {
			en: [
				'When several agents test iOS apps on the same Mac, each boots a simulator, creates new ones per task and leaves them running. A stock simulator costs around 2 GiB of memory, so a few of them are enough to slow everything down.',
				'SimPilot keeps a small fixed pool. An agent asks for a simulator for a project and a task, gets one with a token, and gives it back when done. Idle simulators shut down after three minutes.',
				'Before lending one, it reads the project to see which iOS services it uses, then applies a SimSlim profile that switches off the rest. It has no npm dependencies: Node, one SQLite file and one background agent.',
			],
			ar: [
				'حين يختبر عدة وكلاء تطبيقات iOS على الماك نفسه، يشغّل كل منهم محاكيًا، وينشئ محاكيات جديدة لكل مهمة، ويتركها تعمل. ويستهلك المحاكي العادي نحو 2 غيغابايت من الذاكرة، فيكفي عدد قليل منها لإبطاء الجهاز كله.',
				'يحتفظ SimPilot بمجموعة صغيرة ثابتة. يطلب الوكيل محاكيًا لمشروع ومهمة، فيحصل على واحد مع رمز، ثم يعيده عند الانتهاء. وتُغلق المحاكيات الخاملة بعد ثلاث دقائق.',
				'وقبل الإعارة يقرأ المشروع ليعرف خدمات iOS التي يستخدمها، ثم يطبّق ملف SimSlim يوقف ما عداها. وهو بلا أي اعتماديات npm: يكفيه Node وملف SQLite واحد وعملية واحدة في الخلفية.',
			],
		},
		challenges: [
			{
				title: {
					en: 'Agents crash without giving the simulator back',
					ar: 'الوكيل ينهار دون أن يعيد المحاكي',
				},
				problem: {
					en: 'An agent that dies mid-test would hold its simulator forever. Taking it back too early is worse, because it breaks a test that is still running.',
					ar: 'الوكيل الذي يتوقف في منتصف الاختبار يحتجز محاكيه إلى الأبد. واستعادته مبكرًا أسوأ، لأنها تكسر اختبارًا ما زال يعمل.',
				},
				solution: {
					en: 'Each loan expires after 15 minutes without a heartbeat, but it is extended while a process such as xcodebuild is still using that simulator. SimPilot never kills a process to get one back.',
					ar: 'تنتهي كل إعارة بعد 15 دقيقة بلا إشارة حياة، لكنها تُمدَّد ما دامت عملية مثل xcodebuild تستخدم المحاكي. ولا يقتل SimPilot أي عملية ليستعيد محاكيًا.',
				},
			},
			{
				title: {
					en: 'Turning off one service too many',
					ar: 'إيقاف خدمة أكثر من اللازم',
				},
				problem: {
					en: 'If the project analysis misses something, the app fails with an unclear connection error, and the agent starts debugging code that is fine.',
					ar: 'إن فات تحليلَ المشروع شيء، فشل التطبيق بخطأ اتصال غامض، وبدأ الوكيل يبحث عن علّة في شيفرة سليمة.',
				},
				solution: {
					en: 'A validate command reads the simulator log for calls the app made to a disabled service. It records the missing feature for that project and task, so the next loan includes it.',
					ar: 'يقرأ أمر validate سجل المحاكي بحثًا عن نداءات التطبيق إلى خدمة موقوفة. ويسجّل الميزة الناقصة لذلك المشروع والمهمة، فتتضمّنها الإعارة التالية.',
				},
			},
			{
				title: {
					en: 'Silence is not good news',
					ar: 'غياب الجواب ليس خبرًا جيدًا',
				},
				problem: {
					en: 'When a system command fails it can look the same as an empty list. Reading that as "nothing is running" would shut down a simulator someone is using.',
					ar: 'حين يفشل أمر من أوامر النظام قد يبدو كقائمة فارغة. وفهم ذلك على أنه «لا شيء يعمل» سيغلق محاكيًا يستخدمه أحد.',
				},
				solution: {
					en: 'If the simulator list or the process list cannot be read, SimPilot lends nothing and changes nothing until it can.',
					ar: 'إن تعذّرت قراءة قائمة المحاكيات أو قائمة العمليات، لا يُعير SimPilot شيئًا ولا يغيّر شيئًا حتى تعود القراءة.',
				},
			},
		],
		outcomes: {
			en: [
				'On my MacBook Air M3, the minimal profile measured 0.56 GiB against 2.12 GiB for a stock simulator, one run each.',
				'Used daily on one machine; the README lists exactly which versions were tested.',
				'Open source under the MIT licence.',
			],
			ar: [
				'على جهازي MacBook Air M3 بلغ استهلاك أخفّ ملف 0.56 غيغابايت مقابل 2.12 غيغابايت للمحاكي العادي، بقياس واحد لكل منهما.',
				'يُستخدم يوميًا على جهاز واحد، ويذكر الـ README الإصدارات المختبَرة بالتحديد.',
				'مفتوح المصدر برخصة MIT.',
			],
		},
		sourced: true,
	},
	{
		slug: 'halal-ai-models',
		title: { en: 'Halal AI Models', ar: 'نماذج الذكاء الاصطناعي الحلال' },
		tagline: {
			en: 'Which open model to use for filtering media, by the device you have.',
			ar: 'أي نموذج مفتوح تستخدم لترشيح الوسائط، بحسب جهازك.',
		},
		summary: {
			en: 'A catalogue of open AI models for people building media filters for Muslims: removing music, detecting faces and people, recognising gender, and covering immodest scenes. It lists 292 models in eight categories and says what runs well on a phone, a browser, a CPU or a GPU.',
			ar: 'دليل للنماذج المفتوحة لمن يبني أدوات ترشيح الوسائط للمسلمين: إزالة الموسيقى، وكشف الوجوه والأشخاص، وتمييز الجنس، وتغطية المشاهد غير المحتشمة. يضم 292 نموذجًا في ثمانية أقسام، ويبيّن ما يعمل جيدًا على الهاتف أو المتصفح أو المعالج أو بطاقة الرسوم.',
		},
		category: 'ai',
		status: 'live',
		featured: false,
		year: '2026',
		role: {
			en: 'Solo: research, data and site',
			ar: 'منفردًا: البحث والبيانات والموقع',
		},
		stack: ['Python', 'YAML', 'JavaScript', 'GitHub Pages', 'GitHub Actions'],
		cover: '/projects/halal-ai-models.jpg',
		gallery: ['/projects/halal-ai-models.jpg'],
		links: {
			live: 'https://haithamassoli.github.io/halal-ai-models/',
			github: 'https://github.com/haithamassoli/halal-ai-models',
		},
		overview: {
			en: [
				'While building Naqi, Sitr and Mubah I had to find, test and reject many models, and what I learned was scattered across issues and benchmark notes. This repo puts it in one place so the next person can choose in minutes.',
				'Start from the task and the device and you get a recommendation, then a page per category with size, licence, results and known problems. An interactive table filters and compares the same data. Everything is in English and Arabic.',
				'It does not rule on what is permissible. It is for people who have already decided what they want to filter and need the right tool.',
			],
			ar: [
				'أثناء بناء «نقيّ» و«سِتر» و«مباح» اضطررت إلى البحث عن نماذج كثيرة واختبارها واستبعاد كثير منها، وتفرّق ما تعلّمته بين البلاغات وملاحظات القياس. يجمعه هذا المستودع في مكان واحد ليختار من بعدي في دقائق.',
				'تبدأ من المهمة والجهاز فتصل إلى ترشيح، ثم إلى صفحة لكل قسم فيها الحجم والرخصة والنتائج والمشكلات المعروفة. ويتيح جدول تفاعلي تصفية البيانات نفسها ومقارنتها. وكل شيء بالعربية والإنجليزية.',
				'لا يفتي الدليل في ما يجوز. هو لمن قرّر ما يريد ترشيحه ويحتاج إلى الأداة المناسبة.',
			],
		},
		challenges: [
			{
				title: {
					en: 'Published numbers cannot be compared',
					ar: 'الأرقام المنشورة لا تُقارَن',
				},
				problem: {
					en: 'Every author reports results on their own dataset and hardware. A table that puts those numbers side by side looks useful and misleads.',
					ar: 'ينشر كل صاحب نموذج نتائجه على بياناته وجهازه. والجدول الذي يضع هذه الأرقام جنبًا إلى جنب يبدو مفيدًا وهو مضلّل.',
				},
				solution: {
					en: 'Each model is marked Shipped, Measured or Candidate. The first two were run in a named project on a named device; Candidate means only the author has measured it. Every number links to its source, and the README says a like-for-like benchmark has not been run yet.',
					ar: 'يحمل كل نموذج وسم «مستخدَم» أو «مُقاس» أو «مرشّح». الأولان شُغّلا في مشروع محدد على جهاز محدد، والثالث لم يقسه إلا صاحبه. ولكل رقم رابط إلى مصدره، ويذكر الـ README أن المقارنة الموحّدة لم تُجرَ بعد.',
				},
			},
			{
				title: {
					en: 'Hundreds of models in two languages',
					ar: 'مئات النماذج بلغتين',
				},
				problem: {
					en: 'Tables maintained by hand in two languages would disagree within weeks.',
					ar: 'الجداول المكتوبة يدويًا بلغتين ستتعارض خلال أسابيع.',
				},
				solution: {
					en: 'Each model is one YAML file. A script checks the data and regenerates every table in both languages, and CI fails when a generated page is out of date. A correction is usually a change to one file.',
					ar: 'لكل نموذج ملف YAML واحد. يفحص سكربت البيانات ويعيد توليد كل الجداول باللغتين، ويفشل CI إن تقادمت صفحة مولّدة. فالتصحيح غالبًا تعديل ملف واحد.',
				},
			},
		],
		outcomes: {
			en: [
				'292 models in eight categories, each with its licence and source.',
				'A recommendation per task for five kinds of device.',
				'A benchmark harness is written and ready, but has not been run yet.',
			],
			ar: [
				'292 نموذجًا في ثمانية أقسام، لكل منها رخصته ومصدره.',
				'ترشيح لكل مهمة على خمسة أنواع من الأجهزة.',
				'أداة القياس الموحّد مكتوبة وجاهزة، ولم تُشغَّل بعد.',
			],
		},
		sourced: true,
	},
	{
		slug: 'alharameen-store',
		title: { en: 'Al Harameen Watches', ar: 'متجر ساعات الحرمين' },
		tagline: {
			en: 'An online shop for adhan watches in Jordan, ordered over WhatsApp.',
			ar: 'متجر لساعات الأذان في الأردن، والطلب عبر واتساب.',
		},
		summary: {
			en: 'An Arabic shop for original Al Harameen adhan watches in Jordan. Customers browse, fill a cart, choose a delivery area, and send the order as a ready WhatsApp message. They pay on delivery.',
			ar: 'متجر عربي لساعات الأذان الأصلية من الحرمين في الأردن. يتصفح الزبون الساعات، ويملأ السلة، ويختار منطقة التوصيل، ثم يرسل طلبه برسالة واتساب جاهزة. والدفع عند الاستلام.',
		},
		category: 'web',
		status: 'live',
		featured: false,
		year: '2026',
		role: { en: 'Solo: design and engineering', ar: 'منفردًا: التصميم والبرمجة' },
		stack: [
			'Astro',
			'TypeScript',
			'CSS scroll-driven animations',
			'Zod',
			'Vitest',
			'Playwright',
			'PWA',
		],
		cover: '/projects/alharameen-store.jpg',
		gallery: ['/projects/alharameen-store.jpg'],
		links: {
			live: 'https://alharameen.assoli.site',
			github: 'https://github.com/haithamassoli/alharameen-store',
		},
		overview: {
			en: [
				'An order over WhatsApp starts with the same questions every time: which model, what it costs, how much for delivery, and where to.',
				'The site answers them first. The catalogue is split into wrist watches, desk and wall clocks, and Islamic devices. The cart adds the delivery fee for the chosen area, and the order button opens WhatsApp with products, quantities and total already written.',
				'The home page explains one watch as you scroll: its five features come out one after another and settle into a technical drawing. Each family of watches also has official how-to videos.',
			],
			ar: [
				'يبدأ الطلب عبر واتساب بالأسئلة نفسها كل مرة: أي موديل، وكم سعره، وكم التوصيل، وإلى أين.',
				'يجيب الموقع عنها أولًا. ينقسم الكتالوج إلى ساعات اليد وساعات المكتب والحائط والأجهزة الإسلامية. وتضيف السلة رسوم التوصيل للمنطقة المختارة، ويفتح زر الطلب واتساب وفيه المنتجات والكميات والمجموع مكتوبة.',
				'وتشرح الصفحة الرئيسية ساعة واحدة أثناء التمرير: تخرج مزاياها الخمس واحدة تلو الأخرى حتى تستقر في رسم تقني. ولكل عائلة ساعات فيديوهات رسمية لطريقة الاستعمال.',
			],
		},
		challenges: [
			{
				title: {
					en: 'A long scroll animation on ordinary phones',
					ar: 'حركة تمرير طويلة على هواتف عادية',
				},
				problem: {
					en: 'The feature explanation follows the scroll position. Doing that in JavaScript on every frame stutters on slower phones.',
					ar: 'يتبع شرح المزايا موضع التمرير. وتنفيذ ذلك بجافاسكربت مع كل إطار يتقطّع على الهواتف الأبطأ.',
				},
				solution: {
					en: 'It uses CSS animations tied to scrolling, with a small JavaScript fallback only for browsers that lack them. Category filters are CSS only, and the YouTube player loads only when a video is pressed.',
					ar: 'تعمل الحركة بـ CSS المرتبط بالتمرير، مع بديل صغير بجافاسكربت للمتصفحات التي لا تدعمه فقط. وتصفية الأقسام بـ CSS وحده، ولا يُحمَّل مشغّل يوتيوب إلا عند الضغط على الفيديو.',
				},
			},
			{
				title: {
					en: 'Prices without rounding errors',
					ar: 'أسعار بلا أخطاء تقريب',
				},
				problem: {
					en: 'The Jordanian dinar has three decimal places. Adding prices as decimals can produce a total that is off by a fils, and that total is what goes into the order.',
					ar: 'للدينار الأردني ثلاث خانات عشرية. وجمع الأسعار ككسور قد ينتج مجموعًا يختلف بفلس، وهذا المجموع هو ما يُكتب في الطلب.',
				},
				solution: {
					en: 'Prices are stored as whole numbers of fils and formatted only for display. The product file is checked when the site is built, so a malformed price stops the build.',
					ar: 'تُخزَّن الأسعار أعدادًا صحيحة بالفلس وتُنسَّق عند العرض فقط. ويُفحص ملف المنتجات وقت البناء، فالسعر المكتوب خطأً يوقف البناء.',
				},
			},
		],
		outcomes: {
			en: [
				'A static site with no server or database to maintain.',
				'The whole order arrives in one WhatsApp message, with the delivery fee included.',
				'Browser tests cover the cart, product pages and accessibility.',
			],
			ar: [
				'موقع ثابت بلا خادم ولا قاعدة بيانات تحتاج إلى صيانة.',
				'يصل الطلب كاملًا في رسالة واتساب واحدة تشمل رسوم التوصيل.',
				'تغطي اختبارات المتصفح السلة وصفحات المنتجات وإمكانية الوصول.',
			],
		},
		sourced: true,
	},
	{
		slug: 'mazad-mobile',
		title: { en: 'Mzadex', ar: 'Mzadex' },
		tagline: {
			en: 'Car and number plate auctions in Saudi Arabia, on the phone.',
			ar: 'مزادات السيارات واللوحات المميزة في السعودية، على الهاتف.',
		},
		summary: {
			en: "The mobile app of a Saudi marketplace for cars and distinctive number plates. It has live auctions and direct listings, with a wallet, price estimates and listing creation, in Arabic and English. I built the React Native app against the client's existing API.",
			ar: 'تطبيق الهاتف لسوق سعودي للسيارات واللوحات المميزة. فيه مزادات مباشرة وإعلانات حراج، مع محفظة وتقدير للأسعار وإضافة إعلانات، بالعربية والإنجليزية. بنيت تطبيق React Native على واجهة برمجية قائمة لدى العميل.',
		},
		category: 'client',
		status: 'shipped',
		featured: false,
		year: '2026',
		role: {
			en: 'Client project: mobile development',
			ar: 'مشروع لعميل: تطوير الموبايل',
		},
		stack: [
			'React Native',
			'Expo',
			'TypeScript',
			'Expo Router',
			'React Query',
			'Socket.IO',
			'Zustand',
			'Zod',
			'PayTabs',
		],
		cover: '/projects/mazad-mobile.jpg',
		gallery: ['/projects/mazad-mobile.jpg'],
		links: {
			appStore: 'https://apps.apple.com/app/id6758971747',
			github: 'https://github.com/haithamassoli/mazad-mobile',
		},
		overview: {
			en: [
				'Mzadex already had a web platform and a backend. The app brings the same product to the phone as native screens: car auctions, plate auctions, and the haraj sections where sellers list at a price.',
				'Prices and bids update live over a socket during an auction. Guests can browse everything, and the app asks them to sign in only when they bid, buy or post.',
				'Payment is the only part that opens a web page. The wallet, entry fees, vehicle reports, bundles and listing forms are native.',
			],
			ar: [
				'كان لدى Mzadex منصة ويب وخادم قائمان. ينقل التطبيق المنتج نفسه إلى الهاتف بشاشات أصلية: مزادات السيارات، ومزادات اللوحات، وقسما الحراج اللذان يعرض فيهما البائعون بسعر محدد.',
				'تتحدّث الأسعار والمزايدات مباشرة أثناء المزاد. ويتصفح الزائر كل شيء، ولا يطلب التطبيق تسجيل الدخول إلا عند المزايدة أو الشراء أو النشر.',
				'الدفع هو الجزء الوحيد الذي يفتح صفحة ويب. أما المحفظة ورسوم الدخول وتقارير المركبات والباقات ونماذج الإعلانات فشاشات أصلية.',
			],
		},
		challenges: [
			{
				title: {
					en: 'A cancelled payment is not always cancelled',
					ar: 'الدفع الملغى ليس ملغى دائمًا',
				},
				problem: {
					en: 'Someone taps cancel while the payment is completing. If the app treats a failed cancel request as an error, a buyer who has just paid is told that something went wrong.',
					ar: 'يضغط المستخدم إلغاء والدفع يكتمل. فإن عدّ التطبيق فشل طلب الإلغاء خطأً، أخبر مشتريًا دفع للتو أن مشكلة وقعت.',
				},
				solution: {
					en: 'When a cancel request fails, the app asks for the real state of the payment and acts on it: completed is shown as success, expired as expired, and one that is still open keeps the resume and cancel buttons.',
					ar: 'حين يفشل طلب الإلغاء يسأل التطبيق عن حالة الدفع الفعلية ويتصرف وفقها: المكتمل يظهر ناجحًا، والمنتهي منتهيًا، والمفتوح يبقى معه زرّا الاستئناف والإلغاء.',
				},
			},
			{
				title: {
					en: 'Matching a web product that keeps changing',
					ar: 'مطابقة منتج ويب يتغيّر باستمرار',
				},
				problem: {
					en: 'The web version kept gaining features and rules. A phone app that follows it from memory ends up with different limits, messages and payment steps.',
					ar: 'ظلّت نسخة الويب تكتسب ميزات وقواعد جديدة. وتطبيق الهاتف الذي يلاحقها بالذاكرة ينتهي بحدود ورسائل وخطوات دفع مختلفة.',
				},
				solution: {
					en: "I worked from written parity plans that list each screen, request and string in both languages. Limits come from the server's configuration instead of being fixed in the app.",
					ar: 'عملت وفق خطط تطابق مكتوبة تذكر كل شاشة وطلب ونص باللغتين. وتأتي الحدود من إعدادات الخادم بدل تثبيتها في التطبيق.',
				},
			},
		],
		outcomes: {
			en: [
				'Published on the App Store in November 2026.',
				'Live auctions, direct listings, wallet and seller tools in one app.',
				'Arabic and English, with server messages in the chosen language.',
			],
			ar: [
				'نُشر على App Store في نوفمبر 2026.',
				'مزادات مباشرة وحراج ومحفظة وأدوات للبائع في تطبيق واحد.',
				'بالعربية والإنجليزية، وتصل رسائل الخادم باللغة المختارة.',
			],
		},
		sourced: true,
	},
	{
		slug: 'teaching-children-islam',
		title: { en: 'Journey of Islam', ar: 'رِحلة الإسلام' },
		tagline: {
			en: 'Illustrated Arabic lessons that teach children the basics of Islam.',
			ar: 'دروس عربية مصوّرة تعلّم الأطفال أساسيات الإسلام.',
		},
		summary: {
			en: "An Arabic site for children aged 6 to 10, with seven illustrated worlds, 111 lessons and 227 questions, plus a library of adhkar and texts to memorise. Lessons are open to everyone. A family account saves each child's progress and lets a parent listen to recitations.",
			ar: 'موقع عربي للأطفال من 6 إلى 10 سنوات، فيه سبعة عوالم مصوّرة و111 درسًا و227 سؤالًا، ومكتبة للأذكار والمحفوظات. الدروس متاحة للجميع. ويحفظ حساب الأسرة تقدّم كل طفل، ويتيح للوالد الاستماع إلى تسميعه.',
		},
		category: 'web',
		status: 'live',
		featured: false,
		year: '2026',
		role: {
			en: 'Solo: product, design and engineering',
			ar: 'منفردًا: المنتج والتصميم والبرمجة',
		},
		stack: [
			'Next.js 16',
			'React 19',
			'TypeScript',
			'Convex',
			'Tailwind CSS 4',
			'Web Speech API',
			'Vitest',
			'PWA',
		],
		cover: '/projects/teaching-children-islam.jpg',
		gallery: ['/projects/teaching-children-islam.jpg'],
		links: {
			live: 'https://teaching-children-islam.vercel.app',
			github: 'https://github.com/haithamassoli/Teaching-Children-Islam',
		},
		overview: {
			en: [
				"The site turns a children's book about Islam into a journey a child can follow. The worlds cover faith, worship, the Quran, manners, ethics, stories and memorisation, and each lesson ends with something to do: choose, match, put in order, or talk it over with a parent.",
				'Children who do not read well yet can listen. The page reads lessons, questions and answers aloud with the Arabic voice on the device, and the speed can be changed.',
				'With a family account, each child has a profile with stars and progress. The child records a recitation and the parent, behind a PIN, listens and approves it.',
			],
			ar: [
				'يحوّل الموقع كتابًا للأطفال عن الإسلام إلى رحلة يستطيع الطفل متابعتها. تغطي العوالم الإيمان والعبادة والقرآن والآداب والأخلاق والقصص والحفظ، وينتهي كل درس بنشاط: يختار الطفل أو يطابق أو يرتّب أو يناقش والده.',
				'ومن لا يقرأ جيدًا بعد يمكنه الاستماع. تقرأ الصفحة الدروس والأسئلة والإجابات بالصوت العربي المتاح على الجهاز، مع إمكانية تغيير السرعة.',
				'وفي حساب الأسرة لكل طفل ملف فيه نجومه وتقدّمه. يسجّل الطفل تسميعه، ويستمع إليه الوالد من خلف رمز سري ثم يعتمده.',
			],
		},
		challenges: [
			{
				title: {
					en: 'A computer voice must not recite the Quran',
					ar: 'الصوت الآلي لا يتلو القرآن',
				},
				problem: {
					en: 'Reading aloud helps a young child, but a synthetic voice reading an ayah would teach the wrong pronunciation.',
					ar: 'القراءة الصوتية تساعد الطفل الصغير، لكن قراءة آية بصوت مصطنع تعلّمه نطقًا خاطئًا.',
				},
				solution: {
					en: 'Automatic narration covers lessons, stories and questions, and in memorisation it reads only the instructions. Where a real recitation has not been produced, the page shows no player at all.',
					ar: 'تشمل القراءة التلقائية الدروس والقصص والأسئلة، وفي الحفظ تقرأ التعليمات وحدها. وحيث لا توجد تلاوة حقيقية لا تعرض الصفحة مشغّلًا أصلًا.',
				},
			},
			{
				title: {
					en: 'Stars a child cannot award themselves',
					ar: 'نجوم لا يمنحها الطفل لنفسه',
				},
				problem: {
					en: "If the browser decides what is correct, stars can be repeated or faked, and one family's data is only as safe as the page.",
					ar: 'إن كان المتصفح هو من يقرّر الصواب، أمكن تكرار النجوم أو تزويرها، ولم تكن بيانات الأسرة أكثر أمانًا من الصفحة نفسها.',
				},
				solution: {
					en: 'For family accounts the server marks the activities, gives each reward once, and checks ownership on every request. Practice without an account saves no answers.',
					ar: 'في حساب الأسرة يصحّح الخادم الأنشطة، ويمنح كل مكافأة مرة واحدة، ويتحقق من الملكية في كل طلب. والتدريب بلا حساب لا يحفظ أي إجابات.',
				},
			},
		],
		outcomes: {
			en: [
				'Seven worlds, 111 lessons and 227 questions, open without an account.',
				'Drafts are excluded: only content marked as reviewed reaches the site.',
				'Recorded recitations for the lessons are still to come, and it has not been trialled with children yet.',
			],
			ar: [
				'سبعة عوالم و111 درسًا و227 سؤالًا، مفتوحة بلا حساب.',
				'تُستبعد المسودات، فلا يصل إلى الموقع إلا المحتوى المسجّل على أنه مُراجَع.',
				'لم تُنتج التلاوات المسجّلة للدروس بعد، ولم يُجرَّب الموقع مع أطفال حتى الآن.',
			],
		},
		sourced: true,
	},
	{
		slug: 'islam-game',
		title: { en: 'Riwaq: the story quarter', ar: 'رِواق: حيّ الحكايات' },
		tagline: {
			en: 'A story neighbourhood where children learn Islam by playing.',
			ar: 'حيّ من الحكايات يتعلّم فيه الأطفال الإسلام باللعب.',
		},
		summary: {
			en: 'A playable Arabic prototype for children aged 6 to 12. The child walks a small neighbourhood, helps its characters, and practises a hadith in a memorisation corner. Parents follow progress in a separate notebook. It runs in the browser without an account.',
			ar: 'نموذج عربي قابل للعب للأطفال من 6 إلى 12 سنة. يتجوّل الطفل في حيّ صغير ويساعد أصدقاءه، ويتدرّب على حديث في ركن الحفظ. ويتابع الأهل التقدّم في دفتر مستقل. يعمل في المتصفح بلا حساب.',
		},
		category: 'web',
		status: 'wip',
		featured: false,
		year: '2026',
		role: {
			en: 'Solo: game design and engineering',
			ar: 'منفردًا: تصميم اللعبة والبرمجة',
		},
		stack: [
			'TypeScript',
			'Phaser',
			'React',
			'Vite',
			'Convex',
			'Vitest',
			'GitHub Actions',
		],
		cover: '/projects/islam-game.jpg',
		gallery: ['/projects/islam-game.jpg'],
		links: {
			live: 'https://haithamassoli.github.io/islam-game/',
			github: 'https://github.com/haithamassoli/islam-game',
		},
		overview: {
			en: [
				"Riwaq starts from the same children's book as Journey of Islam, but as a game. The first episode is complete: choose a bag, greet the neighbours, find the clips, clear a blocked path and raise the banner.",
				'The memorisation corner is separate from the adventure. It shows a hadith about greeting others in parts, hides the words gradually, and prepares the child to recite it to a parent.',
				'This is a reading-only prototype. Voice recordings, offline play and the full season wait until children have tried it.',
			],
			ar: [
				'ينطلق «رِواق» من كتاب الأطفال نفسه الذي بُنيت عليه «رِحلة الإسلام»، لكن في صورة لعبة. الحلقة الأولى كاملة: يختار الطفل حقيبته، ويسلّم على الجيران، ويجمع المشابك، ويفتح ممرًا مسدودًا، ويرفع الراية.',
				'وركن الحفظ منفصل عن المغامرة. يعرض حديثًا عن السلام على أجزاء، ويخفي كلماته تدريجيًا، ويهيّئ الطفل لتسميعه أمام والده.',
				'هذا نموذج يعتمد على القراءة وحدها. أما التسجيلات الصوتية والعمل دون اتصال والموسم الكامل فتأتي بعد أن يجرّبه الأطفال.',
			],
		},
		challenges: [
			{
				title: {
					en: 'Finishing a level is not memorising',
					ar: 'إنهاء المرحلة ليس حفظًا',
				},
				problem: {
					en: 'A game can count taps and call it learning. A parent needs to know what the child can really recite.',
					ar: 'يمكن للعبة أن تعدّ النقرات وتسمّيها تعلّمًا. والوالد يحتاج إلى معرفة ما يستطيع الطفل تسميعه فعلًا.',
				},
				solution: {
					en: 'The child\'s button only says "I am ready to recite". Confirmation is a separate step in the parents\' notebook, stored in a field the child\'s actions cannot write to.',
					ar: 'زر الطفل يقول «أنا مستعد للتسميع» فقط. أما التأكيد فخطوة مستقلة في دفتر الأهل، ويُحفظ في حقل لا تصل إليه أفعال الطفل.',
				},
			},
			{
				title: {
					en: 'Playing at once without losing progress',
					ar: 'لعب فوري دون ضياع التقدّم',
				},
				problem: {
					en: 'Asking for an account first loses the child. Saving only on the device means the same profile can later exist in two versions.',
					ar: 'طلب الحساب أولًا يُفقد الطفل حماسه. والحفظ على الجهاز وحده يعني أن الملف نفسه قد يوجد لاحقًا في نسختين.',
				},
				solution: {
					en: 'Play starts immediately and saves locally, and a parent can link that profile to an account later. If two devices disagree, saving stops and the parent chooses which copy to keep.',
					ar: 'يبدأ اللعب فورًا ويُحفظ محليًا، ويستطيع الوالد ربط الملف بحساب لاحقًا. وإن اختلف جهازان توقّف الحفظ واختار الوالد النسخة التي يبقيها.',
				},
			},
		],
		outcomes: {
			en: [
				"One complete episode, a memorisation corner and a parents' notebook, playable in the browser.",
				"No account needed, no music, and no recording of the child's voice.",
				'Not yet tested with children or on real phones.',
			],
			ar: [
				'حلقة كاملة وركن حفظ ودفتر للأهل، تعمل كلها في المتصفح.',
				'بلا حاجة إلى حساب، وبلا موسيقى، وبلا تسجيل لصوت الطفل.',
				'لم يُختبر بعد مع أطفال ولا على هواتف حقيقية.',
			],
		},
		sourced: true,
	},
	{
		slug: 'mi-band-10-dhikr',
		title: { en: 'Dhikr for Smart Band 10', ar: 'ذِكر لسوار Xiaomi Smart Band 10' },
		tagline: {
			en: 'Prayer times, dhikr reminders and a tasbih counter on a fitness band.',
			ar: 'مواقيت الصلاة وتذكير بالذكر ومسبحة على سوار رياضي.',
		},
		summary: {
			en: 'A small app and a watch face for the Xiaomi Smart Band 10. Both work out prayer times on the band itself, so neither needs the phone. The app adds a dhikr reminder session and a tasbih counter.',
			ar: 'تطبيق صغير وواجهة ساعة لسوار Xiaomi Smart Band 10. يحسب كلاهما مواقيت الصلاة على السوار نفسه، فلا حاجة إلى الهاتف. ويضيف التطبيق جلسة تذكير بالذكر ومسبحة.',
		},
		category: 'mobile',
		status: 'wip',
		featured: false,
		year: '2026',
		role: { en: 'Solo', ar: 'منفردًا' },
		stack: ['Xiaomi Vela', 'JavaScript', 'Lua', 'Python', 'Docker'],
		cover: '',
		gallery: [],
		links: { github: 'https://github.com/haithamassoli/mi-band-10-dhikr' },
		overview: {
			en: [
				'The app calculates everything on the band: prayer times, the Hijri date and the next prayer, for twelve Jordanian cities. The city, calculation method and reminder interval are set on the band too.',
				'The watch face puts the times on the home screen, with two bars for battery and steps. Its settings are fixed for Amman when it is built. Both files are built from source and installed by hand.',
			],
			ar: [
				'يحسب التطبيق كل شيء على السوار: المواقيت والتاريخ الهجري والصلاة القادمة، لاثنتي عشرة مدينة أردنية. وتُضبط المدينة وطريقة الحساب وفترة التذكير من السوار أيضًا.',
				'وتضع واجهة الساعة المواقيت على الشاشة الرئيسية، ومعها شريطان للشحن والخطوات. وإعداداتها مثبّتة على عمّان وقت البناء. ويُبنى الملفان من المصدر ويُثبَّتان يدويًا.',
			],
		},
		challenges: [
			{
				title: {
					en: 'The band stops timers when the screen sleeps',
					ar: 'السوار يوقف المؤقّتات عند انطفاء الشاشة',
				},
				problem: {
					en: 'Apps on this band have no background alarm, and their timers freeze as soon as the screen turns off. A normal reminder would never fire.',
					ar: 'لا يوفّر السوار لتطبيقاته منبّهًا في الخلفية، وتتجمّد مؤقّتاتها فور انطفاء الشاشة. فالتذكير العادي لن يعمل أبدًا.',
				},
				solution: {
					en: 'Reminders run as a session you start. It keeps the screen on at the lowest brightness and stops by itself at the hour you set. The README states the limit instead of hiding it.',
					ar: 'يعمل التذكير جلسةً تبدأها بنفسك. تُبقي الشاشة مضاءة بأقل سطوع، وتتوقف وحدها عند الساعة التي تحددها. ويذكر الـ README هذا القيد صراحةً.',
				},
			},
		],
		outcomes: {
			en: [
				'Prayer times and Hijri dates are tested against aladhan.com.',
				'Works without the phone once installed.',
			],
			ar: [
				'تُختبر المواقيت والتواريخ الهجرية مقابل aladhan.com.',
				'يعمل بلا هاتف بعد تثبيته.',
			],
		},
		sourced: true,
	},
	{
		slug: 'telegram-archive',
		title: { en: 'Telegram Knowledge Archive', ar: 'أرشيف تيليجرام المعرفي' },
		tagline: {
			en: 'Turns years of Telegram lessons into an archive that can be searched.',
			ar: 'يحوّل سنوات من دروس تيليجرام إلى أرشيف قابل للبحث.',
		},
		summary: {
			en: "A Python pipeline that saves two Telegram channels of lessons and articles, transcribes every recording, and groups the parts into complete lessons. It prepares the data for the next version of Kashaf Abi Ja'far. Archiving and transcription are finished; search is next.",
			ar: 'خط معالجة بلغة Python يحفظ قناتي دروس ومقالات على تيليجرام، ويفرّغ كل تسجيل، ويجمع المقاطع في دروس كاملة. يجهّز البيانات للنسخة القادمة من «كشّاف أبي جعفر». اكتمل الحفظ والتفريغ، والبحث هو الخطوة التالية.',
		},
		category: 'ai',
		status: 'wip',
		featured: false,
		year: '2026',
		role: { en: 'Solo', ar: 'منفردًا' },
		stack: [
			'Python',
			'Telethon',
			'Convex',
			'Cloudflare R2',
			'Cohere Transcribe',
			'PyTorch',
			'FFmpeg',
		],
		cover: '',
		gallery: [],
		links: { github: 'https://github.com/haithamassoli/telegram-archive' },
		overview: {
			en: [
				"Kashaf Abi Ja'far searches lessons from YouTube. The scholar's two Telegram channels hold years of voice notes, split recordings and long posts, and Telegram cannot search what is said in a recording.",
				'The first stage copied everything: 26,723 messages and 11,460 files. The second transcribed all 9,793 audio files, about 2,900 hours. The third sorts messages into articles and lessons, since one lesson is often posted in several parts.',
				'Each stage can be stopped and run again. It continues from what is already saved and does not repeat finished work.',
			],
			ar: [
				'يبحث «كشّاف أبي جعفر» في دروس يوتيوب. وفي قناتي الشيخ على تيليجرام سنوات من الرسائل الصوتية والتسجيلات المقسّمة والمنشورات الطويلة، وتيليجرام لا يبحث في ما يُقال داخل التسجيل.',
				'نسخت المرحلة الأولى كل شيء: 26,723 رسالة و11,460 ملفًا. وفرّغت الثانية كل الملفات الصوتية وعددها 9,793، أي نحو 2,900 ساعة. وتصنّف الثالثة الرسائل إلى مقالات ودروس، لأن الدرس الواحد يُنشر غالبًا على عدة مقاطع.',
				'يمكن إيقاف كل مرحلة وتشغيلها من جديد، فتكمل مما حُفظ ولا تعيد ما انتهى.',
			],
		},
		challenges: [
			{
				title: {
					en: 'Transcription is too expensive to do twice',
					ar: 'التفريغ أغلى من أن يُعاد',
				},
				problem: {
					en: 'Thousands of hours of audio take a long time on a GPU. A crash between saving a transcript and recording it as done would waste that time or leave a gap nobody notices.',
					ar: 'آلاف الساعات الصوتية تأخذ وقتًا طويلًا على بطاقة الرسوم. والانهيار بين حفظ التفريغ وتسجيل اكتماله يضيّع ذلك الوقت أو يترك فجوة لا ينتبه لها أحد.',
				},
				solution: {
					en: 'The file is always saved before its record is marked done, under a name built from the audio and the exact settings used. If a run dies in between, the next one finds the file, checks it and accepts it without transcribing again.',
					ar: 'يُحفظ الملف دائمًا قبل تسجيل اكتماله، باسم مشتق من الصوت ومن الإعدادات المستخدمة بالضبط. فإن انقطع التشغيل بينهما، وجد التشغيل التالي الملف وفحصه واعتمده دون تفريغ جديد.',
				},
			},
			{
				title: {
					en: 'Where does one lesson end?',
					ar: 'أين ينتهي الدرس؟',
				},
				problem: {
					en: "Telegram's own grouping was almost never used in these channels. Lessons are a run of recordings with uneven titles and pauses in between.",
					ar: 'تجميع تيليجرام للرسائل لم يُستخدم في هاتين القناتين تقريبًا. فالدرس سلسلة تسجيلات بعناوين غير منتظمة وبينها فواصل.',
				},
				solution: {
					en: 'I measured the real messages first and wrote the rules from that: length, titles, file names and the time between parts. A lesson that a person has approved is never regrouped automatically.',
					ar: 'قست الرسائل الفعلية أولًا وكتبت القواعد منها: المدة والعناوين وأسماء الملفات والزمن بين المقاطع. والدرس الذي اعتمده شخص لا يُعاد تجميعه آليًا.',
				},
			},
		],
		outcomes: {
			en: [
				'26,723 messages and 11,460 files archived and verified.',
				'All 9,793 audio files transcribed.',
				'Transcript files cut from about 515 KB to 22 KB by dropping what can be rebuilt.',
			],
			ar: [
				'حُفظت 26,723 رسالة و11,460 ملفًا وجرى التحقق منها.',
				'فُرّغت الملفات الصوتية كلها، وعددها 9,793.',
				'انخفض حجم ملف التفريغ من نحو 515 إلى 22 كيلوبايت بحذف ما يمكن إعادة بنائه.',
			],
		},
		sourced: true,
	},
	{
		slug: 'hay-al-salam',
		title: { en: 'Hay Al Salam', ar: 'حيّ السلام' },
		tagline: {
			en: 'A Roblox neighbourhood that teaches children good manners.',
			ar: 'حيّ في روبلوكس يعلّم الأطفال الآداب.',
		},
		summary: {
			en: 'An early Roblox prototype for children aged 6 to 12. A single script builds a modern Arab neighbourhood with two mosques, a market and houses, and gives the child three short quests about greeting, honesty and visiting the sick.',
			ar: 'نموذج أولي على روبلوكس للأطفال من 6 إلى 12 سنة. يبني سكربت واحد حيًّا عربيًا معاصرًا فيه مسجدان وسوق وبيوت، ويعطي الطفل ثلاث مهام قصيرة عن السلام والصدق وزيارة المريض.',
		},
		category: 'desktop',
		status: 'wip',
		featured: false,
		year: '2026',
		role: { en: 'Solo', ar: 'منفردًا' },
		stack: ['Roblox Studio', 'Luau', 'DataStoreService'],
		cover: '/projects/hay-al-salam.png',
		gallery: ['/projects/hay-al-salam.png'],
		links: { github: 'https://github.com/haithamassoli/hay-al-salam' },
		overview: {
			en: [
				'Children already spend time in Roblox, so this tries the lesson there. The child picks an age level, talks to the neighbourhood guide, and handles everyday situations: how to start a conversation, what to do with extra change, what to say to a sick neighbour.',
				'Six hidden pages, each with a short lesson, reward exploring. There are no daily streaks, no timers and no purchases, and good deeds are never turned into points.',
			],
			ar: [
				'يقضي الأطفال وقتًا في روبلوكس أصلًا، فتجرّب اللعبة الدرس هناك. يختار الطفل مستوى عمره، ويتحدث مع مرشد الحي، ويتصرف في مواقف يومية: كيف يبدأ الحديث، وماذا يفعل بزيادة وصلته خطأً، وماذا يقول لجار مريض.',
				'وتكافئ الاستكشافَ ست صفحات مخفية، في كل منها درس قصير. لا سلاسل دخول يومية ولا مؤقّتات ولا شراء، ولا تتحوّل الأعمال الصالحة إلى نقاط.',
			],
		},
		challenges: [
			{
				title: {
					en: 'Wrong answers without punishment',
					ar: 'خطأ بلا عقوبة',
				},
				problem: {
					en: 'A child who is punished for a wrong choice learns to guess, or leaves.',
					ar: 'الطفل الذي يُعاقَب على اختيار خاطئ يتعلّم التخمين أو يترك اللعبة.',
				},
				solution: {
					en: 'A wrong choice gives a gentle hint and another try. Falling off the optional jumping path only returns the child to the ground.',
					ar: 'الاختيار الخاطئ يعطي تلميحًا لطيفًا ومحاولة أخرى. والسقوط من ممر القفز الاختياري يعيد الطفل إلى الأرض فقط.',
				},
			},
		],
		outcomes: {
			en: [
				'Three quests and six hidden pages, playable in Roblox Studio.',
				'No sound yet, and not yet tested on phones or with children.',
			],
			ar: [
				'ثلاث مهام وست صفحات مخفية، تعمل في Roblox Studio.',
				'بلا صوت حتى الآن، ولم تُختبر على الهاتف أو مع الأطفال.',
			],
		},
		sourced: true,
	},
	{
		slug: 'islamic-game',
		title: {
			en: 'IslamicGame (working title)',
			ar: 'اللعبة الإسلامية ثلاثية الأبعاد (اسم مؤقت)',
		},
		tagline: {
			en: 'A 3D adventure about honesty in trade, still in planning.',
			ar: 'مغامرة ثلاثية الأبعاد عن الأمانة في التجارة، ما زالت في التخطيط.',
		},
		summary: {
			en: 'A planned 3D game for Muslims aged 10 to 18 and their families. The player is a trader in a fictional town inspired by Madyan and learns honesty from the results of their own choices. The design and plan are written; no game code exists yet.',
			ar: 'لعبة ثلاثية الأبعاد مخطَّطة للمسلمين من 10 إلى 18 سنة وعائلاتهم. اللاعب تاجر في بلدة خيالية مستوحاة من بيئة مدين، ويتعلّم الأمانة من عواقب قراراته. اكتمل التصميم والتخطيط كتابةً، ولم يبدأ برمجة اللعبة بعد.',
		},
		category: 'desktop',
		status: 'wip',
		featured: false,
		year: '2026',
		role: { en: 'Solo: game design', ar: 'منفردًا: تصميم اللعبة' },
		stack: ['Unity 6 (planned)', 'URP (planned)', 'C# (planned)', 'Python'],
		cover: '',
		gallery: [],
		links: { github: 'https://github.com/haithamassoli/islamic-game' },
		overview: {
			en: [
				'Cheating is possible in this game, and in the short term it pays. The player finds out what it costs through customers who remember and news that travels, not through a lecture.',
				"The story of the prophet Shuayb, peace be upon him, is told by a narrator from verified sources and never changes with the player's choices. No prophet is shown or voiced, and the town is presented as fiction.",
				'So far the repo holds the requirements, the game design, the architecture and 199 tasks, with a small Python tool that checks they agree.',
			],
			ar: [
				'الغش ممكن في هذه اللعبة، وهو أربح على المدى القصير. ويكتشف اللاعب ثمنه من زبائن يتذكّرون وأخبار تنتقل، لا من محاضرة.',
				'أما قصة شعيب عليه السلام فيرويها راوٍ من مصادر موثّقة، ولا تتغيّر بقرارات اللاعب. لا يظهر نبي ولا يُسمع صوته، وتُقدَّم البلدة على أنها خيال.',
				'يضم المستودع حتى الآن المتطلبات وتصميم اللعبة والبنية التقنية و199 مهمة، مع أداة Python صغيرة تفحص اتساقها.',
			],
		},
		challenges: [
			{
				title: {
					en: 'What you did, and what people think you did',
					ar: 'ما فعلته، وما يظنه الناس',
				},
				problem: {
					en: 'With a single reputation score, secret cheating has no meaning, and an honest trader who is falsely accused simply loses.',
					ar: 'مع مقياس سمعة واحد يفقد الغش الخفي معناه، ويصير التاجر الأمين المتّهم ظلمًا خاسرًا وحسب.',
				},
				solution: {
					en: 'The design keeps two separate records, the real decisions and what the town believes. The endings depend on both, so an honest player with a bad name is not treated as a failure.',
					ar: 'يفصل التصميم بين سجلّين: القرارات الحقيقية وما تعتقده البلدة. وتعتمد النهايات على كليهما، فلا يُعامَل اللاعب الأمين سيئ السمعة على أنه فاشل.',
				},
			},
		],
		outcomes: {
			en: [
				'Complete requirements, design and task plan, in Arabic.',
				"Religious text needs a scholar's approval before it can enter the game; no reviewer has been appointed yet.",
			],
			ar: [
				'متطلبات وتصميم وخطة مهام مكتملة، بالعربية.',
				'لا يدخل نص ديني إلى اللعبة قبل اعتماد مراجع شرعي، ولم يُحدَّد المراجع بعد.',
			],
		},
		sourced: true,
	},
	{
		slug: 'tumaninah',
		title: { en: 'Tumaninah', ar: 'طمأنينة' },
		tagline: {
			en: 'A quiet dhikr reminder for Windows that never takes focus.',
			ar: 'تذكير هادئ بالذكر على ويندوز لا يقاطع عملك.',
		},
		summary: {
			en: 'A Windows tray app that shows a short dhikr at a set interval in a transparent popup, then fades away. Clicks pass through it and it never takes the keyboard. It is an Electron prototype: the main features are written, but it was never packaged for release.',
			ar: 'تطبيق في شريط مهام ويندوز يعرض ذكرًا قصيرًا كل فترة تحددها في نافذة شفافة ثم يختفي. تمرّ النقرات من خلاله ولا يأخذ لوحة المفاتيح. هو نموذج أولي بـ Electron: كُتبت ميزاته الأساسية ولم يُجهَّز للنشر.',
		},
		category: 'desktop',
		status: 'wip',
		featured: false,
		year: '2026',
		role: { en: 'Solo', ar: 'منفردًا' },
		stack: [
			'Electron',
			'TypeScript',
			'React',
			'Tailwind CSS',
			'Zustand',
			'electron-vite',
		],
		cover: '',
		gallery: [],
		links: { github: 'https://github.com/haithamassoli/Tumaninah' },
		overview: {
			en: [
				'Windows notifications interrupt and pile up. Tumaninah draws its own popup instead: one line of Arabic in a corner of the screen for seven seconds, with nothing to answer.',
				'You choose the interval, position, text size and theme, and edit the list of 40 adhkar or import your own. Everything is stored in one file on the computer.',
			],
			ar: [
				'إشعارات ويندوز تقاطع وتتراكم. ترسم «طمأنينة» نافذتها بنفسها: سطر عربي واحد في زاوية الشاشة لسبع ثوانٍ، ولا شيء يحتاج إلى رد.',
				'تختار الفاصل والموضع وحجم الخط والمظهر، وتعدّل قائمة من 40 ذكرًا أو تستورد قائمتك. ويُحفظ كل شيء في ملف واحد على الجهاز.',
			],
		},
		challenges: [
			{
				title: {
					en: 'On top of everything, in the way of nothing',
					ar: 'فوق كل شيء، ولا يعيق شيئًا',
				},
				problem: {
					en: 'A window above all others normally takes focus and blocks clicks. One lost keystroke is enough to make someone uninstall it.',
					ar: 'النافذة التي تعلو غيرها تأخذ التركيز عادةً وتحجب النقر. وحرف واحد ضائع يكفي ليحذفها المستخدم.',
				},
				solution: {
					en: 'The popup cannot be focused and lets clicks through to the app beneath. It reacts only while the pointer is over it, so it can be dismissed. A setting keeps it hidden while another app is fullscreen.',
					ar: 'لا يمكن للنافذة أن تأخذ التركيز، وتمرّ النقرات إلى التطبيق تحتها. ولا تستجيب إلا والمؤشر فوقها حتى يمكن إغلاقها. وثمّة إعداد يبقيها مخفية ما دام تطبيق آخر يملأ الشاشة.',
				},
			},
		],
		outcomes: {
			en: [
				'Reminders, tray menu, settings and start with Windows are written.',
				'No installer yet, and the final checks on Windows have not been done.',
				'Fully local: no account, no network, no analytics.',
			],
			ar: [
				'التذكير وقائمة شريط المهام والإعدادات والتشغيل مع ويندوز كلها مكتوبة.',
				'لا يوجد ملف تثبيت بعد، ولم تُجرَ الفحوص النهائية على ويندوز.',
				'محلي بالكامل: بلا حساب ولا شبكة ولا تحليلات.',
			],
		},
		sourced: true,
	},
];

/**
 * Links that existing entries in `projects.ts` are missing or that have moved, keyed by slug.
 * Merge over `project.links`. Every URL answered on 23 December 2026.
 */
export const newerLinks: Record<string, Partial<ProjectLinks>> = {
	// Now on the App Store, with its own site.
	naqi: {
		live: 'https://naqi.assoli.site',
		appStore: 'https://apps.apple.com/app/id6798173054',
	},
	majalis: { appStore: 'https://apps.apple.com/app/id6474233734' },
	'halal-camera': { appStore: 'https://apps.apple.com/app/id6756735342' },
	// The Apple Watch app. The Mac app is a separate listing, id6793072118.
	azkari: { appStore: 'https://apps.apple.com/app/id6793433395' },
	// The repo behind the live site; `kashaf-alkulify` is its rewrite, still on the starter README.
	'kashaf-alkulify': {
		github: 'https://github.com/haithamassoli/kashaf-alkulify-y',
	},
	// tafrigh.ieasybooks.com redirects here.
	tafrigh: { live: 'https://arabi.tools/transcribe' },
};

/** Texts in `projects.ts` that the stores have overtaken, keyed by slug. Merge over the project. */
export const newerText: Record<
	string,
	{ summary?: I18n; overview?: I18nBlocks; outcomes?: I18nBlocks }
> = {
	// The Apple version is on the App Store since August 2026, for iPhone and iPad.
	naqi: {
		summary: {
			en: 'Naqi filters video on your device. AI audio separation removes the music but keeps the dialogue, and a detector blurs faces or whole frames at the level you choose. It uses no cloud, account, or telemetry, and leaves the original file unchanged. It is on Google Play, and on the App Store as a separate Swift app for iPhone and iPad.',
			ar: 'يُرشِّح «نقيّ» الفيديو على جهازك. تزيل تقنية فصل الأصوات الموسيقى وتُبقي الحوار، ويشوّش كاشف ذكي الوجوه أو المشاهد كاملة حسب المستوى الذي تختاره. لا يستخدم سحابة أو حسابًا أو تتبعًا، ويترك الملف الأصلي دون تعديل. متوفر على Google Play، وعلى App Store بتطبيق مستقل مكتوب بـ Swift لأجهزة iPhone وiPad.',
		},
		overview: {
			en: [
				'Many video filters require an upload. Naqi processes video on the device so other parties do not receive it. The app bundles its models; users can choose an optional model download.',
				'Two operations run independently or together. Removing music runs htdemucs stem separation and keeps vocals, or vocals plus other, while drums and bass are never kept. Censoring blurs the faces of a chosen gender for their whole on-screen span, and censors the entire frame while an NSFW classifier gate is firing, with pre-roll so nothing slips through on the frame the detector fired.',
				'The Android app came first and is the reference. The Apple version is a separate app in Swift, because the Android pipeline depends on MediaCodec, GLES, and ORT-Android.',
			],
			ar: [
				'كثير من الأدوات تُرشِّح الفيديو نيابةً عنك إن رفعته إلى مكان ما. هذه المقايضة مرفوضة تمامًا لمن يريدون هذا أكثر من غيرهم، فجوهر الفكرة ألا يرى أحد آخر ما تشاهده. لذلك يُنفّذ «نقيّ» كل شيء على الجهاز: النماذج داخل التطبيق، والاتصال الشبكي الوحيد تنزيل اختياري للنماذج.',
				'تعمل عمليتان مستقلتين أو معًا. إزالة الموسيقى تُشغّل فصل المسارات htdemucs وتُبقي الأصوات البشرية، أو الأصوات مع «أخرى»، ولا تُبقي الطبول والبيس أبدًا. أما الحجب فيُشوّش وجوه الجنس المختار طوال ظهورها على الشاشة، ويحجب الإطار بأكمله ما دامت بوابة مصنّف المحتوى الإباحي مفعّلة، مع تمهيد زمني حتى لا يفلت شيء في الإطار الذي عمل فيه الكاشف.',
				'تطبيق أندرويد هو الأسبق وهو المرجع. أما نسخة Apple فتطبيق مستقل كُتب بـ Swift من البداية، لأن خط المعالجة في أندرويد مرتبط بـ MediaCodec وGLES وORT-Android.',
			],
		},
		outcomes: {
			en: [
				'Shipped on Google Play and the App Store; the Swift version is checked against an Android parity suite.',
				'Runs fully offline: models bundled, no accounts, no telemetry.',
				'Resumable jobs survive app kills and reboots.',
			],
			ar: [
				'صدر على Google Play وApp Store؛ وتُقاس نسخة Swift على مجموعة تكافؤ من نسخة أندرويد.',
				'يعمل دون اتصال بالكامل: نماذج مضمّنة، بلا حسابات وبلا تتبّع.',
				'مهام قابلة للاستئناف تنجو من إغلاق التطبيق وإعادة التشغيل.',
			],
		},
	},
	// Its Google Play page answers 404.
	'discover-ajloun': {
		outcomes: {
			en: [
				'Was published on Google Play for Ajloun Governorate; it is no longer listed.',
				'Municipal complaints with tracked status, plus a heritage site guide.',
			],
			ar: [
				'نُشر على Google Play لمحافظة عجلون، ولم يعد مدرجًا فيه.',
				'شكاوى بلدية بحالة متتبَّعة، مع دليل للمواقع التراثية.',
			],
		},
	},
};
