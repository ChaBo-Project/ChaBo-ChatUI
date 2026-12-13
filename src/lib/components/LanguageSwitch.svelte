<script lang="ts">
	import { useSettingsStore } from "$lib/stores/settings";
	import { appLanguages, displayLanguage } from "$lib/utils/languages";

	export let classNames = "";

	const settings = useSettingsStore();
	const languages = appLanguages();

	$: current = displayLanguage(languages, $settings.language)?.code;
</script>

<!-- Shown only when the deployment offers a choice (PUBLIC_APP_LANGUAGES with 2+ entries). -->
{#if languages.length > 1}
	<div
		role="group"
		aria-label="Language"
		class="flex items-center gap-0.5 rounded-full border border-gray-200 bg-app-surface p-0.5 text-xs font-medium shadow-sm dark:border-gray-700 {classNames}"
	>
		{#each languages as language (language.code)}
			<button
				type="button"
				lang={language.code}
				title={language.name ?? language.label}
				aria-label={language.name ?? language.label}
				aria-pressed={language.code === current}
				class="rounded-full px-2.5 py-1 transition-colors {language.code === current
					? 'bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900'
					: 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100'}"
				on:click={() => ($settings.language = language.code)}
			>
				{language.label}
			</button>
		{/each}
	</div>
{/if}
