<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#f7f5f1">
    <title>System health · {{ $application }}</title>
    <link rel="preconnect" href="https://fonts.bunny.net"><link href="https://fonts.bunny.net/css?family=dm-sans:400,500,600,700|playfair-display:500,600" rel="stylesheet">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="min-h-screen bg-[#f7f5f1] font-sans text-ink antialiased">
    <main class="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 sm:py-16">
        <a href="{{ route('admin.login') }}" class="text-xs font-semibold text-[#8d642e]">TwoDo Admin</a>
        <div class="mt-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p class="text-xs font-medium text-[#9a8a71]">Service diagnostics</p><h1 class="mt-2 text-3xl font-semibold tracking-tight">System health</h1><p class="mt-2 text-sm text-muted">Operational checks for the app's critical services.</p></div><span class="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold {{ $status==='healthy'?'border-emerald-200 bg-emerald-50 text-emerald-800':'border-amber-200 bg-amber-50 text-amber-800' }}"><span class="size-2 rounded-full {{ $status==='healthy'?'bg-emerald-500':'bg-amber-500' }}"></span>{{ ucfirst($status) }}</span></div>
        <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">@foreach($checks as $name=>$check)<article class="rounded-2xl border border-line bg-white p-5"><div class="flex items-center justify-between"><h2 class="text-sm font-semibold">{{ ucfirst($name) }}</h2><span class="rounded-full px-2.5 py-1 text-[10px] font-semibold {{ $check['status']==='ok'?'bg-emerald-50 text-emerald-700':'bg-rose-50 text-rose-700' }}">{{ $check['status']==='ok'?'Operational':'Check failed' }}</span></div><p class="mt-3 text-xs text-muted">{{ $check['detail'] }}</p></article>@endforeach</div>
        <section class="mt-6 rounded-2xl border border-line bg-white p-5 sm:p-6"><h2 class="text-sm font-semibold">Runtime details</h2><dl class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">@foreach(['Application'=>$application,'Laravel'=>$laravel,'Cache store'=>$configuration['cache_store'],'Queue connection'=>$configuration['queue_connection'],'Storage disk'=>$configuration['filesystem_disk'],'Last checked'=>\Illuminate\Support\Carbon::parse($checked_at)->format('M j, Y · H:i:s T')] as $label=>$value)<div><dt class="text-[10px] font-medium uppercase tracking-wider text-muted">{{ $label }}</dt><dd class="mt-1 text-xs font-semibold">{{ $value }}</dd></div>@endforeach</dl><p class="mt-5 border-t border-line pt-4 text-[11px] leading-5 text-muted">Queue and storage entries show configured drivers. This endpoint verifies database access and cache/storage read-write operations; it does not dispatch a queued job or test external push providers.</p></section>
        <div class="mt-6 flex flex-wrap gap-3"><a href="{{ url('/up?format=json') }}" class="rounded-xl border border-line bg-white px-4 py-2.5 text-xs font-semibold">View JSON report</a><a href="{{ route('admin.login') }}" class="rounded-xl bg-[#2a241e] px-4 py-2.5 text-xs font-semibold text-white">Admin sign in</a></div>
        <p class="mt-6 text-[10px] text-muted">Checked at {{ $checked_at }}</p>
    </main>
</body>
</html>
