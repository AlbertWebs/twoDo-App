<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#faf9f6">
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
            <a href="{{ route('admin.dashboard') }}" class="flex items-center gap-3 px-2" aria-label="TwoDo Admin home">
                <img src="{{ asset('branding/brand-symbol.svg') }}" alt="" class="size-10 rounded-xl">
                <span><img src="{{ asset('branding/wordmark.svg') }}" alt="TwoDo" class="h-7 w-28 object-contain object-left"><span class="mt-0.5 block text-[10px] font-semibold uppercase tracking-[.2em] text-muted">Admin console</span></span>
            </a>
            <div class="mt-10 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#aaa39a]">Workspace</div>
            <nav class="mt-3 space-y-1" aria-label="Admin navigation">
                @php($items = [['overview', 'Overview', 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z'], ['users', 'Members', 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13zm8.01.01c-.29 0-.62.02-.97.05 1.16.84 1.96 1.97 1.96 3.44V19H23v-2.5c0-2.33-4.66-3.49-6.99-3.49z'], ['tasks', 'Shared tasks', 'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-9 14-4-4 1.41-1.41L10 14.17l6.59-6.58L18 9l-8 8z']])
                @foreach($items as [$key, $label, $path])
                    <a href="{{ $key === 'overview' ? route('admin.dashboard') : route('admin.'.$key) }}" class="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition {{ $active === $key ? 'bg-[#f8f1e6] text-[#875e27]' : 'text-[#6f6a64] hover:bg-[#f8f7f4] hover:text-ink' }}">
                        <svg class="size-[18px] {{ $active === $key ? 'text-[#a87a39]' : 'text-[#9a948d] group-hover:text-ink' }}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="{{ $path }}"/></svg>
                        {{ $label }}
                        @if($key === 'tasks')<span class="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] text-muted">Live</span>@endif
                    </a>
                @endforeach
            </nav>
            <div class="mt-auto rounded-2xl border border-[#eee5d8] bg-[#fbf7ef] p-4">
                <div class="flex items-center gap-2"><span class="size-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/10"></span><p class="text-xs font-semibold">All systems operational</p></div>
                <p class="mt-2 text-[11px] leading-5 text-muted">The application and database are responding.</p>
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
                <div class="mx-auto flex h-[68px] max-w-[1440px] items-center gap-4 px-5 sm:px-8 xl:px-12">
                    <button id="menu-toggle" class="grid size-9 place-items-center rounded-lg border border-line bg-white text-muted lg:hidden" aria-label="Open navigation"><svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
                    <div class="min-w-0 flex-1"><p class="text-[10px] font-semibold uppercase tracking-[.16em] text-[#a0988f]">TwoDo / {{ ucfirst($active) }}</p><h1 class="mt-0.5 truncate text-sm font-semibold tracking-tight">{{ $title ?? 'Overview' }}</h1></div>
                    <span class="hidden items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-medium text-[#69645e] sm:inline-flex"><span class="size-1.5 rounded-full bg-emerald-500"></span>{{ strtoupper(app()->environment()) }} environment</span>
                    <span class="grid size-9 place-items-center rounded-full border border-line bg-white text-muted" title="Notifications"><svg class="size-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/></svg></span>
                </div>
            </header>
            <div class="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9 xl:px-12">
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
    </script>
</body>
</html>
