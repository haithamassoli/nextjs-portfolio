import type { Project } from './types';

/**
 * Open-source work on someone else's app, so the role says exactly that.
 * Counts were read from GitHub on 24 December 2026 (author: haithamassoli44).
 */
export const pennywise: Project = {
	slug: 'pennywise',
	title: { en: 'PennyWise', ar: 'PennyWise' },
	tagline: {
		en: 'An expense tracker that reads bank SMS on the phone, so nobody types.',
		ar: 'تطبيق مصاريف يقرأ رسائل البنك على الهاتف نفسه، فلا تكتب شيئًا.',
	},
	summary: {
		en: 'PennyWise is an open-source expense tracker for Android and iPhone by Sarim. It turns bank messages into categorised transactions, budgets and insights without sending them anywhere. I am its second-largest contributor: 248 merged pull requests between October and December 2026.',
		ar: 'تطبيق مصاريف مفتوح المصدر لأندرويد وآيفون من تطوير Sarim. يحوّل رسائل البنك إلى معاملات مصنّفة وميزانيات وتحليلات دون أن يرسلها إلى أي مكان. أنا ثاني أكبر مساهم فيه: 248 طلب دمج مقبولًا بين أكتوبر وديسمبر 2026.',
	},
	category: 'mobile',
	status: 'shipped',
	featured: true,
	year: '2026',
	role: { en: 'Open-source contributor', ar: 'مساهم في المصدر المفتوح' },
	stack: ['Kotlin', 'Jetpack Compose', 'Kotlin Multiplatform', 'SwiftUI', 'Room'],
	cover: '/projects/pennywise.jpg',
	gallery: ['/apps/pennywise-1.jpg', '/apps/pennywise-2.jpg'],
	links: {
		appStore: 'https://apps.apple.com/app/id6793073167',
		playGoogle:
			'https://play.google.com/store/apps/details?id=com.pennywiseai.tracker',
		github:
			'https://github.com/sarim2000/pennywiseai-tracker/pulls?q=is%3Apr+is%3Amerged+author%3Ahaithamassoli44',
	},
	overview: { en: [], ar: [] },
	challenges: [],
	outcomes: {
		en: [
			'Material 3 Expressive redesign of the Android app, with new home screen widgets.',
			'Arabic across the Android and iPhone apps, right to left.',
			'Encrypted backups, receipt scanning, and support for more Jordanian banks and shops.',
		],
		ar: [
			'إعادة تصميم تطبيق أندرويد بأسلوب Material 3 Expressive، مع أدوات جديدة للشاشة الرئيسية.',
			'تعريب تطبيقي أندرويد وآيفون مع دعم الكتابة من اليمين إلى اليسار.',
			'نسخ احتياطي مشفّر، ومسح للفواتير، ودعم أوسع لبنوك ومتاجر أردنية.',
		],
	},
	sourced: true,
};
