<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#171411">
    <link rel="icon" type="image/svg+xml" href="{{ asset('branding/brand-symbol.svg') }}">
    <title>Administrator sign in · TwoDo</title>
    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=dm-sans:400,500,600,700|playfair-display:500,600" rel="stylesheet">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="min-h-screen bg-[#171411] font-sans text-[#fffaf2] antialiased">
    <main class="relative grid min-h-screen overflow-hidden lg:grid-cols-[1.05fr_.95fr]">
        <div class="pointer-events-none absolute -left-48 -top-48 size-[34rem] rounded-full bg-[#8b5e2b]/20 blur-[110px]"></div>
        <section class="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 px-12 py-10 lg:flex xl:px-20">
            <a href="{{ route('admin.login') }}" class="flex items-center gap-3"><img src="{{ asset('branding/brand-symbol.svg') }}" alt="" class="size-11 rounded-xl"><span class="flex items-center gap-3"><img src="{{ asset('branding/wordmark.svg') }}" alt="TwoDo" class="h-8 w-28 object-contain"><span class="text-xs font-medium text-white/45">ADMIN</span></span></a>
            <div class="relative z-10 max-w-lg pb-16"><span class="inline-flex items-center gap-2 rounded-full border border-[#d2ae70]/30 bg-[#d2ae70]/10 px-3 py-1.5 text-[11px] font-medium text-[#e7c98f]"><span class="size-1.5 rounded-full bg-[#dfbd7a]"></span> A little more in sync</span><h1 class="mt-7 font-[Playfair_Display] text-5xl leading-[1.12] tracking-tight xl:text-6xl">Make room for<br><span class="text-[#efc778]">what matters.</span></h1><p class="mt-6 max-w-sm text-sm leading-7 text-white/55">A calm, thoughtful workspace for the people and plans that bring couples closer.</p><div class="mt-12 grid max-w-md grid-cols-3 gap-3"><div class="rounded-2xl border border-white/10 bg-white/[.04] p-4"><span class="font-[Playfair_Display] text-2xl text-[#edc775]">01</span><p class="mt-3 text-[10px] text-white/55">Shared goals</p></div><div class="rounded-2xl border border-white/10 bg-white/[.04] p-4"><span class="font-[Playfair_Display] text-2xl text-[#edc775]">02</span><p class="mt-3 text-[10px] text-white/55">Gentle progress</p></div><div class="rounded-2xl border border-white/10 bg-white/[.04] p-4"><span class="font-[Playfair_Display] text-2xl text-[#edc775]">03</span><p class="mt-3 text-[10px] text-white/55">Better together</p></div></div></div>
            <p class="text-[10px] text-white/30">Private administrator workspace <span class="mx-1">·</span> TwoDo</p>
        </section>
        <section class="relative flex items-center justify-center px-5 py-12 sm:px-10">
            <a href="{{ route('admin.login') }}" class="absolute left-6 top-7 flex items-center gap-2 lg:hidden"><img src="{{ asset('branding/brand-symbol.svg') }}" alt="" class="size-9 rounded-lg"><img src="{{ asset('branding/wordmark.svg') }}" alt="TwoDo" class="h-7 w-24 object-contain"><span class="text-[10px] text-white/40">ADMIN</span></a>
            <div class="w-full max-w-[390px]">
                <div class="mb-8"><p class="text-xs font-medium uppercase tracking-[.17em] text-[#d9b975]">Welcome back</p><h2 class="mt-3 text-3xl font-semibold tracking-tight">Sign in to your console</h2><p class="mt-2 text-sm text-white/45">Use your administrator account to continue.</p></div>
                <form method="POST" action="{{ route('admin.login.store') }}" class="space-y-5">@csrf
                    <div><label for="email" class="mb-2 block text-xs font-medium text-white/75">Email address</label><input id="email" name="email" type="email" value="{{ old('email') }}" autocomplete="username" required autofocus class="w-full rounded-xl border border-white/10 bg-white/[.05] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#d9b975]/70 focus:ring-4 focus:ring-[#d9b975]/10" placeholder="you@company.com">@error('email')<p class="mt-2 text-xs text-rose-300">{{ $message }}</p>@enderror</div>
                    <div><div class="mb-2 flex items-center justify-between"><label for="password" class="block text-xs font-medium text-white/75">Password</label></div><input id="password" name="password" type="password" autocomplete="current-password" required class="w-full rounded-xl border border-white/10 bg-white/[.05] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#d9b975]/70 focus:ring-4 focus:ring-[#d9b975]/10" placeholder="Enter your password">@error('password')<p class="mt-2 text-xs text-rose-300">{{ $message }}</p>@enderror</div>
                    <label class="flex cursor-pointer items-center gap-2 text-xs text-white/50"><input type="checkbox" name="remember" value="1" class="size-4 rounded border-white/20 bg-white/5 accent-[#e7c16f]"> Keep me signed in</label>
                    <button type="submit" class="flex w-full items-center justify-center gap-2 rounded-xl bg-[#eac677] px-4 py-3.5 text-sm font-semibold text-[#241b11] shadow-lg shadow-[#bc9045]/10 transition hover:bg-[#f2d492] focus:outline-none focus:ring-4 focus:ring-[#eac677]/20">Sign in <span aria-hidden="true">→</span></button>
                </form>
                <div class="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.03] p-3.5"><span class="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-400/10 text-emerald-300">⌑</span><p class="text-[11px] leading-5 text-white/45">Protected access. Activity in this console is limited to authorized administrators.</p></div>
                <p class="mt-8 text-center text-[10px] text-white/25">TwoDo <span class="mx-1">·</span> Plan together. Grow together.</p>
            </div>
        </section>
    </main>
</body>
</html>
