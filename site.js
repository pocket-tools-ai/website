// Pages are written in Catalan; this swaps in English when the visitor prefers
// it, and on install/ hands the tool link to the app. download.js calls
// applyLanguage() again for the text it adds.

const english = {
	tagline: 'The tool you need, made to measure.',
	lead: 'Share it so everyone can take part.',
	phone_question: 'What tool shall we make today?',
	phone_request: '“Make me an app for our shopping, where everyone notes what we need and ticks it off when they buy it”',
	phone_list: 'Home shopping',
	phone_item_milk: 'Milk',
	phone_item_bread: 'Bread',
	phone_item_tomatoes: 'Tomatoes',
	phone_item_eggs: 'Eggs',
	get_download: 'Download the app',
	download_title: 'Download Eines de Butxaca',
	download_loading: 'Finding the version for your device…',
	download_all: 'All platforms',
	download_mac_arm_sub: 'M1 or later',
	download_installer: 'Installer',
	download_for_windows: 'Download for Windows',
	download_for_linux: 'Download for Linux',
	android_step_group: "Join the app's testers group",
	android_step_opt_in: 'Tap “Become a tester”',
	android_step_install: 'Install the app from the Play Store link on that page',
	download_android_arm64: 'Most phones',
	download_android_arm: '32-bit phones',
	download_android_universal: 'Any phone',
	download_android_universal_sub: 'larger',
	download_ios_soon: 'Coming soon to iPhone and iPad.',
	download_soon: 'Soon you will be able to download it here.',
	download_on_github: 'Download it from GitHub',
	download_every_version: 'Every version',
	tool_title: 'A tool for your pocket',
	tool_body: 'Open it with Eines de Butxaca to start using it.',
	tool_open: 'Open in the app',
	tool_get: "Don't have the app?",
	link_broken_title: 'This link does not lead to a tool',
	link_broken_body: 'It may have been copied wrong. Ask whoever gave it to you to send it again.',
	missing_title: 'This page does not exist',
	missing_body: 'The address may be mistyped, or the page may have moved.',
	missing_home: 'Go to the home page',
	footer: 'Eines de Butxaca',
	footer_privacy: 'Privacy',
};

function preferredLanguage() {
	for (const language of navigator.languages ?? [navigator.language]) {
		if (language.startsWith('ca')) return 'ca';
		if (language.startsWith('en')) return 'en';
	}
	return 'ca';
}

const catalan = {};

function applyLanguage(language) {
	document.documentElement.lang = language;
	for (const element of document.querySelectorAll('[data-i18n]')) {
		const key = element.dataset.i18n;
		catalan[key] ??= element.textContent;
		element.textContent = language === 'en' ? english[key] : catalan[key];
	}
	// Long pages with links inside, like privacy/, are written out in both
	// languages instead of swapped string by string.
	for (const element of document.querySelectorAll('[data-lang]')) {
		element.hidden = element.dataset.lang !== language;
	}
}

const language = preferredLanguage();
applyLanguage(language);


// Mirrors hash_in in einesdebutxaca's src-tauri/src/links.rs: the link names
// the tool by the hash of its zip, in the tool parameter.
function hashIn(search) {
	const hash = new URLSearchParams(search).get('tool') ?? '';
	return /^[0-9a-f]{64}$/i.test(hash) ? hash.toLowerCase() : null;
}

const toolView = document.getElementById('tool');
if (toolView) {
	const hash = hashIn(location.search);
	if (hash) {
		document.getElementById('open').href =
			`einesdebutxaca://install?tool=${hash}`;
		toolView.hidden = false;
	} else {
		document.getElementById('missing').hidden = false;
	}
}
