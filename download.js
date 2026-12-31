// On download/: finds the newest published release of the app and puts the
// build for the visitor's device first. Loaded after site.js, whose
// applyLanguage() and language it uses for the text it adds.

const RELEASES_API =
	'https://api.github.com/repos/pocket-tools-ai/pocket-tools/releases?per_page=15';
const RELEASES_PAGE = 'https://github.com/pocket-tools-ai/pocket-tools/releases';

// Play lets only the group's members opt in to testing, so joining comes first.
const PLAY_TESTERS_GROUP = 'https://groups.google.com/g/pockettools-testers/about';
const PLAY_TESTING_OPT_IN = 'https://play.google.com/apps/testing/ai.pockettools.pockettools';

// tauri-action names the desktop builds pocket-tools_<version>_<arch>…, and
// Gradle the Android ones app-<abi>-release.apk. An APK without the signing
// key comes out as …-release-unsigned.apk, which Android refuses to install.
// The .aab is for Play only.
const isInstallableApk = (name) => /\.apk$/i.test(name) && !/unsigned/i.test(name);
const ASSET_MATCHERS = {
	mac_arm: [(name) => /aarch64\.dmg$/i.test(name)],
	mac_intel: [(name) => /x64\.dmg$/i.test(name)],
	win_exe: [(name) => /\.exe$/i.test(name)],
	win_msi: [(name) => /\.msi$/i.test(name)],
	linux_appimage: [(name) => /\.AppImage$/i.test(name)],
	linux_deb: [(name) => /\.deb$/i.test(name)],
	android_arm64: [(name) => isInstallableApk(name) && /-arm64-/i.test(name)],
	android_arm: [(name) => isInstallableApk(name) && /-arm-/i.test(name)],
	android_universal: [(name) => isInstallableApk(name) && /universal/i.test(name)],
};

function assetUrls(release) {
	const assets = release?.assets ?? [];
	const urls = {};
	for (const [slot, matchers] of Object.entries(ASSET_MATCHERS)) {
		for (const matches of matchers) {
			const asset = assets.find((asset) => matches(asset.name));
			if (asset) {
				urls[slot] = asset.browser_download_url;
				break;
			}
		}
	}
	return urls;
}

// Versions are tagged as prereleases while the app is young, so a prerelease
// is taken when no stable one carries the app yet.
function newestRelease(releases) {
	const withApp = releases.filter(
		(release) => !release.draft && Object.keys(assetUrls(release)).length > 0,
	);
	return withApp.find((release) => !release.prerelease) ?? withApp[0] ?? null;
}

async function fetchNewestRelease() {
	const response = await fetch(RELEASES_API, {
		headers: { Accept: 'application/vnd.github+json' },
	});
	if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
	return newestRelease(await response.json());
}

// iPadOS says it is a Mac; the touch points give it away.
// ?os=android (or mac, win, linux, ios) previews another device's page.
function detectOS() {
	const forced = new URLSearchParams(location.search).get('os');
	if (['mac', 'win', 'linux', 'android', 'ios'].includes(forced)) return forced;
	const ua = navigator.userAgent || '';
	if (/Windows/i.test(ua)) return 'win';
	if (/Android/i.test(ua)) return 'android';
	if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1))
		return 'ios';
	if (/Macintosh|Mac OS X/i.test(ua)) return 'mac';
	if (/Linux/i.test(ua)) return 'linux';
	return 'other';
}

// Only Chromium tells the CPU, so both Mac builds stay offered and Apple
// Silicon goes first unless the browser says Intel.
async function macIsIntel() {
	try {
		const { architecture } = await navigator.userAgentData.getHighEntropyValues([
			'architecture',
		]);
		return architecture === 'x86';
	} catch {
		return false;
	}
}

// Release data only ever goes in as properties and text, never as markup.
function text(tag, key, catalanText, className) {
	const element = document.createElement(tag);
	if (key) element.dataset.i18n = key;
	if (className) element.className = className;
	element.textContent = catalanText;
	return element;
}

function button(href, label, sub, secondary) {
	const link = document.createElement('a');
	link.className = secondary ? 'button secondary' : 'button';
	link.href = href;
	link.append(label);
	if (sub) {
		const small = document.createElement('small');
		small.append(sub);
		link.append(small);
	}
	return link;
}

function actions(...buttons) {
	const row = document.createElement('div');
	row.className = 'actions';
	row.append(...buttons);
	return row;
}

// Each link opens in a new tab, so the steps stay here to come back to.
function step(key, catalanText, href) {
	const item = document.createElement('li');
	const card = document.createElement(href ? 'a' : 'div');
	card.className = 'step';
	if (href) {
		card.href = href;
		card.target = '_blank';
		card.rel = 'noopener';
	}
	card.append(text('span', key, catalanText));
	item.append(card);
	return item;
}

function playTesterSteps() {
	const steps = document.createElement('ol');
	steps.className = 'steps';
	steps.append(
		step('android_step_group', "Uneix-te al grup de provadors de l'app", PLAY_TESTERS_GROUP),
		step('android_step_opt_in', 'Clica «Converteix-te en verificador»', PLAY_TESTING_OPT_IN),
		step('android_step_install', "Instal·la l'app des de l'enllaç de Play Store d'aquella pàgina"),
	);
	return steps;
}

async function primaryFor(os, urls) {
	if (os === 'mac' && (urls.mac_arm || urls.mac_intel)) {
		const intelFirst = (await macIsIntel()) && urls.mac_intel;
		const arm =
			urls.mac_arm &&
			button(urls.mac_arm, 'Apple Silicon', text('span', 'download_mac_arm_sub', 'M1 o posterior'), intelFirst);
		const intel = urls.mac_intel && button(urls.mac_intel, 'Intel', null, !intelFirst);
		return actions(...(intelFirst ? [intel, arm] : [arm, intel]).filter(Boolean));
	}
	if (os === 'win' && (urls.win_exe || urls.win_msi)) {
		return actions(
			button(urls.win_exe ?? urls.win_msi, text('span', 'download_for_windows', 'Descarrega per a Windows')),
		);
	}
	if (os === 'linux' && urls.linux_appimage) {
		return actions(
			button(urls.linux_appimage, text('span', 'download_for_linux', 'Descarrega per a Linux')),
		);
	}
	if (os === 'ios') {
		return text('p', 'download_ios_soon', 'Aviat per a iPhone i iPad.', 'lead');
	}
	return null;
}

async function showDownloads() {
	const primary = document.getElementById('primary');
	const platforms = document.getElementById('platforms');
	const os = detectOS();
	// The Play Store needs no GitHub release, so its steps show even when none loads.
	if (os === 'android') {
		primary.replaceChildren(playTesterSteps());
		applyLanguage(language);
	}

	let release;
	try {
		release = await fetchNewestRelease();
	} catch {
		if (os === 'android') return;
		primary.replaceChildren(
			actions(button(RELEASES_PAGE, text('span', 'download_on_github', 'Descarrega-la de GitHub'))),
		);
		applyLanguage(language);
		return;
	}
	if (!release) {
		if (os === 'android') return;
		primary.replaceChildren(
			text('p', 'download_soon', 'Aviat la podràs descarregar aquí.', 'lead'),
		);
		applyLanguage(language);
		return;
	}

	const urls = assetUrls(release);
	for (const row of platforms.querySelectorAll('[data-asset]')) {
		const url = urls[row.dataset.asset];
		if (url) row.href = url;
		else row.hidden = true;
	}
	for (const platform of platforms.querySelectorAll('details')) {
		platform.hidden = !platform.querySelector('[data-asset]:not([hidden])');
	}
	document.getElementById('version').textContent = release.tag_name ?? '';

	if (os !== 'android') {
		const picked = await primaryFor(os, urls);
		if (picked) primary.replaceChildren(picked);
		else primary.hidden = true;
	}
	platforms.hidden = false;
	applyLanguage(language);
}

showDownloads();
