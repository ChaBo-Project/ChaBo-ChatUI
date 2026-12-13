<script lang="ts">
	import { base } from "$app/paths";
	import { page } from "$app/stores";
	import { env as envPublic } from "$env/dynamic/public";
	import LogoHuggingFaceBorderless from "$lib/components/icons/LogoHuggingFaceBorderless.svelte";
	import Modal from "$lib/components/Modal.svelte";
	import { useSettingsStore } from "$lib/stores/settings";
	import { cookiesAreEnabled } from "$lib/utils/cookiesAreEnabled";
	import { appLanguages, localize } from "$lib/utils/languages";
	import LanguageSwitch from "./LanguageSwitch.svelte";
	import Logo from "./icons/Logo.svelte";

	const settings = useSettingsStore();
	const languages = appLanguages();

	// Instance texts in the language picked in the switcher; base texts when it has none.
	$: description = localize(
		languages,
		$settings.language,
		"description",
		envPublic.PUBLIC_APP_DESCRIPTION
	);
	$: disclaimerMessage = localize(
		languages,
		$settings.language,
		"disclaimerMessage",
		envPublic.PUBLIC_APP_DISCLAIMER_MESSAGE
	);
</script>

<Modal on:close>
	<div
		class="from-primary-500/40 via-primary-500/10 to-primary-500/0 relative flex w-full flex-col items-center gap-6 bg-gradient-to-b px-5 pb-8 pt-9 text-center sm:px-6"
	>
		<LanguageSwitch classNames="absolute right-3 top-3" />
		<h2 class="flex items-center text-2xl font-semibold text-gray-800">
			<Logo classNames="mr-1" />
			{envPublic.PUBLIC_APP_NAME}
		</h2>

		<p
			class="text-lg font-semibold leading-snug text-gray-800"
			style="text-wrap: balance;"
			lang={description.lang}
			dir="auto"
		>
			{description.value}
		</p>

		<p class="text-sm text-gray-500" lang={disclaimerMessage.lang} dir="auto">
			{disclaimerMessage.value}
			<a href="{base}/privacy" class="underline hover:text-gray-800" lang="en">Read Me</a>
		</p>

		<div class="flex w-full flex-col items-center gap-2">
			<button
				class="w-full justify-center rounded-full border-2 border-gray-300 bg-black px-5 py-2 text-lg font-semibold text-gray-100 transition-colors hover:bg-gray-900"
				class:bg-white={$page.data.loginEnabled}
				class:text-gray-800={$page.data.loginEnabled}
				class:hover:bg-slate-100={$page.data.loginEnabled}
				on:click|preventDefault|stopPropagation={() => {
					if (!cookiesAreEnabled()) {
						window.open(window.location.href, "_blank");
					}

					$settings.ethicsModalAccepted = true;
				}}
			>
				{#if $page.data.loginEnabled}
					{#if $page.data.guestMode}
						Continue as guest
					{:else}
						Explore the app
					{/if}
				{:else}
					I understand - Start Chatting
				{/if}
			</button>
			{#if $page.data.loginEnabled}
				<form action="{base}/login" target="_parent" method="POST" class="w-full">
					<button
						type="submit"
						class="flex w-full flex-wrap items-center justify-center whitespace-nowrap rounded-full border-2 border-black bg-black px-5 py-2 text-lg font-semibold text-gray-100 transition-colors hover:bg-gray-900"
					>
						Sign in
						{#if envPublic.PUBLIC_APP_NAME === "HuggingChat"}
							<span class="flex items-center">
								&nbsp;with <LogoHuggingFaceBorderless classNames="text-xl mr-1 ml-1.5 flex-none" /> Hugging
								Face
							</span>
						{/if}
					</button>
				</form>
			{/if}
		</div>
	</div>
</Modal>
