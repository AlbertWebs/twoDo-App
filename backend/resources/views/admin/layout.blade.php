<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#faf9f6">
    <script>(()=>{try{document.documentElement.dataset.theme=localStorage.getItem('twodo.admin.theme')==='dark'?'dark':'light'}catch{}})()</script>
    <link rel="icon" type="image/svg+xml" href="{{ asset('branding/brand-symbol.svg') }}">
    <title>{{ $title ?? 'Overview' }} · TwoDo Console</title>
    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=dm-sans:400,500,600,700|playfair-display:500,600" rel="stylesheet">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="min-h-screen bg-[#f7f5f1] font-sans text-ink antialiased">
    <div class="min-h-screen lg:grid lg:grid-cols-[252px_1fr]">
        <div id="mobile-scrim" class="fixed inset-0 z-30 hidden bg-ink/30 backdrop-blur-sm lg:hidden" onclick="document.body.classList.remove('nav-open')" aria-hidden="true"></div>
        <aside id="sidebar" class="fixed inset-y-0 left-0 z-40 flex w-[252px] -translate-x-full flex-col border-r border-line bg-white px-5 pb-5 pt-6 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0">
            <a href="{{ route('admin.dashboard') }}" class="inline-flex flex-col items-start gap-1 px-2" aria-label="TwoDo Admin home">
                <img src="{{ asset('branding/wordmark.svg') }}" alt="TwoDo" class="h-10 w-36 object-contain object-left">
                <span class="ml-1 text-[10px] font-semibold uppercase tracking-[.2em] text-muted">Admin console</span>
            </a>
            <div class="mt-10 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#aaa39a]">Workspace</div>
            <nav class="mt-3 space-y-1" aria-label="Admin navigation">
                @php($items = [['overview', 'Overview', 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z'], ['modules', 'App modules', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'], ['users', 'Members', 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13zm8.01.01c-.29 0-.62.02-.97.05 1.16.84 1.96 1.97 1.96 3.44V19H23v-2.5c0-2.33-4.66-3.49-6.99-3.49z'], ['couples', 'Couples', 'M12 21s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.9A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11Z'], ['tasks', 'Shared tasks', 'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-9 14-4-4 1.41-1.41L10 14.17l6.59-6.58L18 9l-8 8z'], ['budget', 'Budget', 'M3 6h18v12H3zM7 10h.01M17 14h.01M10 12h4'], ['spiritual', 'Prayer list', 'M12 21s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.9A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11Z'], ['shopping', 'Shopping', 'M3 3h2l2.2 11.3a2 2 0 0 0 2 1.7h8.6a2 2 0 0 0 2-1.6L21 8H6M10 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z']])
                @foreach($items as [$key, $label, $path])
                    <a href="{{ $key === 'overview' ? route('admin.dashboard') : route('admin.'.$key) }}" class="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition {{ $active === $key ? 'bg-[#f8f1e6] text-[#875e27]' : 'text-[#6f6a64] hover:bg-[#f8f7f4] hover:text-ink' }}">
                        <svg class="size-[18px] {{ $active === $key ? 'text-[#a87a39]' : 'text-[#9a948d] group-hover:text-ink' }}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="{{ $path }}"/></svg>
                        {{ $label }}
                        @if($key === 'tasks')<span class="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] text-muted">Live</span>@endif
                    </a>
                @endforeach
            </nav>
                <div class="mt-auto rounded-2xl border border-[#eee5d8] bg-[#fbf7ef] p-4">
                <div class="flex items-center gap-2"><span class="size-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/10"></span><p class="text-xs font-semibold">Admin data access</p></div>
                <p class="mt-2 text-[11px] leading-5 text-muted">Connected data is shown in App modules. Some mobile areas still save only on-device.</p>
                <a href="{{ url('/up') }}" target="_blank" rel="noreferrer" class="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#8d642e] hover:text-ink">View health check <span aria-hidden="true">↗</span></a>
            </div>
            <div class="mt-4 flex items-center gap-3 rounded-xl px-2 py-2">
                <span class="grid size-9 place-items-center rounded-full bg-[#eee4d5] text-xs font-bold text-[#684f2e]">{{ strtoupper(substr(auth()->user()->name, 0, 1)) }}</span>
                <span class="min-w-0 flex-1"><span class="block truncate text-xs font-semibold">{{ auth()->user()->name }}</span><span class="mt-0.5 block text-[10px] text-muted">Administrator</span></span>
                <form method="POST" action="{{ route('admin.logout') }}">@csrf<button class="rounded-lg p-2 text-muted transition hover:bg-[#f3efea] hover:text-ink" aria-label="Sign out"><svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M10 17l5-5-5-5M15 12H3m9-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/></svg></button></form>
            </div>
        </aside>
        <main class="min-w-0">
            <header class="sticky top-0 z-20 border-b border-line/80 bg-[#f7f5f1]/90 backdrop-blur-xl">
                <div class="flex min-h-[76px] w-full items-center gap-3 px-4 sm:gap-4 sm:px-8 xl:px-12">
                    <button id="menu-toggle" class="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-[#625c55] shadow-sm transition hover:border-[#d7c7ad] hover:bg-[#fffcf7] lg:hidden" aria-label="Open navigation" aria-controls="sidebar"><svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
                    <div class="min-w-0 flex-1"><p class="hidden text-[10px] font-semibold uppercase tracking-[.17em] text-[#a0988f] sm:block">TwoDo <span class="px-1 text-[#c6b9a5]">/</span> Admin workspace</p><div class="flex min-w-0 items-center gap-2 sm:mt-1"><h1 class="truncate text-base font-semibold tracking-tight text-[#211c17] sm:text-lg">{{ $title ?? 'Overview' }}</h1><span class="hidden rounded-full border border-[#eadfcd] bg-[#fffaf1] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#8b6a3b] md:inline-flex">{{ ucfirst($active) }}</span></div></div>
                    <span class="hidden items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-[10px] font-semibold tracking-wide text-[#69645e] md:inline-flex"><span class="size-1.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/10"></span>{{ strtoupper(app()->environment()) }}</span>
                    <details id="admin-menu" class="relative shrink-0">
                        <summary aria-label="Open admin links and account menu" class="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-line bg-white py-1.5 pl-1.5 pr-2.5 shadow-sm transition hover:border-[#d7c7ad] hover:bg-[#fffcf7] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#c7a36a]/20 [&::-webkit-details-marker]:hidden sm:gap-3 sm:pl-2">
                            <span class="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-[#f6ead4] to-[#e8d4b3] text-xs font-bold text-[#684f2e]">{{ strtoupper(substr(auth()->user()->name, 0, 1)) }}</span>
                            <span class="hidden min-w-0 text-left sm:block"><span class="block max-w-32 truncate text-[11px] font-semibold text-[#302a24]">{{ auth()->user()->name }}</span><span class="mt-0.5 block text-[9px] text-muted">Administrator</span></span>
                            <svg class="size-3.5 text-[#85796a] transition group-open:rotate-180" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.22 7.22a.75.75 0 0 1 1.06 0L10 10.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.28a.75.75 0 0 1 0-1.06Z" clip-rule="evenodd"/></svg>
                        </summary>
                        <div class="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(19rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#e9e1d6] bg-white shadow-[0_20px_60px_-20px_rgba(45,35,25,.28)]">
                            <div class="border-b border-[#f0ece6] bg-[#fcfaf6] px-4 py-3"><p class="truncate text-xs font-semibold text-[#2d2720]">{{ auth()->user()->name }}</p><p class="mt-1 truncate text-[10px] text-muted">{{ auth()->user()->email }}</p></div>
                            <div class="p-2"><p class="px-2.5 pb-1 pt-1 text-[9px] font-semibold uppercase tracking-[.15em] text-[#a49a8d]">Quick links</p>
                                @foreach([['App modules','admin.modules'],['Members','admin.users'],['Couples','admin.couples'],['Shared tasks','admin.tasks'],['Budget','admin.budget'],['Prayer list','admin.spiritual'],['Shopping','admin.shopping']] as [$menuLabel,$menuRoute])
                                    <a href="{{ route($menuRoute) }}" class="flex items-center justify-between rounded-xl px-2.5 py-2 text-[11px] font-medium text-[#5e5851] transition hover:bg-[#f8f4ed] hover:text-[#805d2d]"><span>{{ $menuLabel }}</span><span aria-hidden="true" class="text-[#b2a797]">↗</span></a>
                                @endforeach
                                <button id="admin-theme-toggle" type="button" aria-pressed="false" class="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[11px] font-medium text-[#5e5851] transition hover:bg-[#f8f4ed] hover:text-[#805d2d]"><span class="flex items-center gap-2"><span id="admin-theme-icon" aria-hidden="true">☾</span><span id="admin-theme-label">Dark appearance</span></span><span id="admin-theme-state" class="rounded-full bg-[#f7f1e6] px-2 py-1 text-[9px] font-semibold text-[#8e672e]">Off</span></button>
                                <div class="my-1 border-t border-[#f0ece6]"></div>
                                <a href="{{ url('/up') }}" class="flex items-center justify-between rounded-xl px-2.5 py-2 text-[11px] font-medium text-[#5e5851] transition hover:bg-[#f8f4ed] hover:text-[#805d2d]"><span>System health</span><span aria-hidden="true" class="text-[#b2a797]">↗</span></a>
                                <form method="POST" action="{{ route('admin.logout') }}" class="mt-1">@csrf<button type="submit" class="flex w-full items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[11px] font-semibold text-[#9a5147] transition hover:bg-[#fff4f1]"><svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3m9-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/></svg>Sign out</button></form>
                            </div>
                        </div>
                    </details>
                </div>
            </header>
            <div class="w-full px-5 py-7 sm:px-8 sm:py-9 xl:px-12">
                @if(session('success'))<div role="status" class="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><span class="grid size-6 place-items-center rounded-full bg-emerald-100">✓</span>{{ session('success') }}</div>@endif
                @yield('content')
                <footer class="mt-10 flex flex-col gap-1 border-t border-line pt-5 text-[10px] text-[#aaa39a] sm:flex-row sm:justify-between"><span>TwoDo · Plan together. Grow together. Live better together.</span><span>Admin console <span class="px-1">·</span> {{ now()->format('M j, Y') }}</span></footer>
            </div>
        </main>
    </div>
    <script>
        const toggle = document.getElementById('menu-toggle');
        toggle?.addEventListener('click', () => document.body.classList.toggle('nav-open'));
        const scrim = document.getElementById('mobile-scrim');
        const observer = new MutationObserver(() => { scrim?.classList.toggle('hidden', !document.body.classList.contains('nav-open')); });
        observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        const adminMenu = document.getElementById('admin-menu');
        document.addEventListener('click', event => { if (adminMenu && !adminMenu.contains(event.target)) adminMenu.removeAttribute('open'); });
        document.addEventListener('keydown', event => { if (event.key === 'Escape') adminMenu?.removeAttribute('open'); });
        const themeToggle = document.getElementById('admin-theme-toggle');
        const applyAdminTheme = theme => {
            document.documentElement.dataset.theme = theme;
            try { localStorage.setItem('twodo.admin.theme', theme); } catch {}
            const enabled = theme === 'dark';
            themeToggle?.setAttribute('aria-pressed', String(enabled));
            document.getElementById('admin-theme-label').textContent = enabled ? 'Light appearance' : 'Dark appearance';
            document.getElementById('admin-theme-icon').textContent = enabled ? '☀' : '☾';
            document.getElementById('admin-theme-state').textContent = enabled ? 'On' : 'Off';
            document.querySelector('meta[name="theme-color"]')?.setAttribute('content', enabled ? '#171513' : '#faf9f6');
        };
        applyAdminTheme(document.documentElement.dataset.theme);
        themeToggle?.addEventListener('click', () => applyAdminTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
    </script>
</body>
</html>
