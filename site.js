// Pages are written in Catalan; this swaps in English when the visitor prefers
// it, and on install/ hands the tool link to the app. download.js calls
// applyLanguage() again for the text it adds.

const english = {
	tagline: 'Little tools for your pocket.',
	lead: 'Small everyday tools that you make by talking to the app and share with anyone you want.',
	make_title: 'Ask for it',
	make_body: 'Tell the app what you need, by voice or in writing, and it makes it for you.',
	install_title: 'Make it yours',
	install_body: "Change anything in any tool, even one you didn't make.",
	share_title: 'Share it',
	share_body: 'Send the link to anyone and use it together, on your phone or your computer.',
	get_title: 'Start making your tools',
	get_body: 'For Android, Mac, Windows and Linux.',
	get_download: 'Download the app',
	download_title: 'Download Eines de Butxaca',
	download_loading: 'Finding the version for your device…',
	download_all: 'All platforms',
	download_mac_arm_sub: 'M1 or later',
	download_installer: 'Installer',
	download_for_windows: 'Download for Windows',
	download_for_linux: 'Download for Linux',
	download_for_android: 'Download for Android',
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
};

const LANGUAGE_KEY = 'language';

function storedLanguage() {
	try {
		return localStorage.getItem(LANGUAGE_KEY);
	} catch {
		return null;
	}
}

function storeLanguage(language) {
	try {
		localStorage.setItem(LANGUAGE_KEY, language);
	} catch {
		// Without storage the choice just lasts until the page is left.
	}
}

function preferredLanguage() {
	const stored = storedLanguage();
	if (stored === 'ca' || stored === 'en') return stored;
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
	const toggle = document.querySelector('.lang');
	if (toggle) toggle.textContent = language === 'en' ? 'Català' : 'English';
}

let language = preferredLanguage();
applyLanguage(language);

document.querySelector('.lang')?.addEventListener('click', () => {
	language = language === 'en' ? 'ca' : 'en';
	storeLanguage(language);
	applyLanguage(language);
});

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
