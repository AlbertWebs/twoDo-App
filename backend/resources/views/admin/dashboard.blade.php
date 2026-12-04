@extends('admin.layout', ['title' => 'Overview'])

@section('content')
    <div class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p class="text-xs font-medium text-[#9a8a71]">Your workspace at a glance</p><h2 class="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]">Good {{ now()->hour < 12 ? 'morning' : (now()->hour < 18 ? 'afternoon' : 'evening') }}, {{ explode(' ', auth()->user()->name)[0] }} <span class="text-[#c99b51]">✦</span></h2><p class="mt-1.5 text-sm text-muted">A little progress, shared every day.</p></div>
        <a href="{{ route('admin.tasks') }}" class="group inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-ink px-4 text-xs font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#332b25] hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#c7a36a]/25 motion-reduce:transform-none motion-reduce:transition-none"><svg class="size-4 text-[#eac677] transition-transform duration-200 group-hover:rotate-90 motion-reduce:transition-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14m-7-7h14"/></svg> Review shared tasks</a>
    </div>

    <section class="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Workspace metrics">
        @php($cards = [['Members', $stats['members'], 'Registered accounts', 'M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0ZM4 20c0-3 3.2-5 8-5s8 2 8 5', 'bg-[#eef3ed] text-[#69806a]'], ['Couple spaces', $stats['couples'], 'Shared workspaces', 'M12 21s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.9A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11Z', 'bg-[#f8edf0] text-[#a96e7e]'], ['Shared tasks', $stats['tasks'], 'Across all workspaces', 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', 'bg-[#f7f0e4] text-[#a17a3b]'], ['Completed', $stats['completed'], $completionRate.'% completion rate', 'm5 12 4 4L19 6', 'bg-[#edf1f7] text-[#6c819d]']])
        @foreach($cards as [$label, $value, $note, $path, $tint])
            <article class="group rounded-2xl border border-line bg-white p-5 shadow-[0_2px_8px_rgba(39,32,23,.025)] transition duration-200 hover:-translate-y-1 hover:border-[#d9c6a6] hover:shadow-[0_14px_30px_-18px_rgba(75,56,30,.28)] sm:p-5 motion-reduce:transform-none motion-reduce:transition-none">
                <div class="flex items-start justify-between"><span class="text-xs font-medium text-[#77716a] transition-colors group-hover:text-[#805d2d] motion-reduce:transition-none">{{ $label }}</span><span class="grid size-9 place-items-center rounded-xl {{ $tint }} transition duration-200 group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none"><svg class="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="{{ $path }}"/></svg></span></div>
                <div class="mt-5 flex items-end justify-between"><span class="text-[30px] font-semibold leading-none tracking-tight tabular-nums">{{ number_format($value) }}</span><span class="text-[10px] text-muted">{{ $note }}</span></div>
            </article>
        @endforeach
    </section>

    <div class="mt-5 grid gap-5 xl:grid-cols-[1.35fr_.85fr]">
        <section class="rounded-2xl border border-line bg-white p-5 shadow-[0_2px_8px_rgba(39,32,23,.025)] transition duration-200 hover:border-[#e1d4bf] hover:shadow-[0_14px_30px_-20px_rgba(75,56,30,.22)] sm:p-6 motion-reduce:transition-none">
            <div class="flex items-start justify-between"><div><h3 class="text-sm font-semibold">Workspace activity</h3><p class="mt-1 text-xs text-muted">New tasks created over the last seven days</p></div><span class="rounded-lg bg-[#f7f5f1] px-2.5 py-1.5 text-[10px] font-medium text-muted">Last 7 days</span></div>
            <div class="mt-7 flex h-[188px] items-end gap-2 border-b border-line pb-0 sm:gap-4" role="img" aria-label="Daily tasks created: {{ $weeklyActivity->map(fn ($day) => $day['count'])->join(', ') }}">
                @php($maximum = max(1, (int) $weeklyActivity->max('count')))
                @foreach($weeklyActivity as $day)
                    <div class="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                        <span class="text-[10px] font-medium tabular-nums text-[#77716a]">{{ $day['count'] ?: '' }}</span>
                        <div class="relative w-full max-w-[42px] origin-bottom rounded-t-md bg-gradient-to-t from-[#d1a967] to-[#eedab5] transition duration-200 group-hover:scale-x-105 group-hover:from-[#b5843c] group-hover:to-[#e8c886] group-hover:shadow-[0_0_14px_rgba(197,153,81,.28)] motion-reduce:transform-none motion-reduce:transition-none" style="height: {{ max(5, (int) round(($day['count'] / $maximum) * 122)) }}px" title="{{ $day['count'] }} tasks"></div>
                        <span class="pb-2 text-[10px] text-muted">{{ $day['day'] }}</span>
                    </div>
                @endforeach
            </div>
        </section>

        <section class="rounded-2xl border border-line bg-white p-5 shadow-[0_2px_8px_rgba(39,32,23,.025)] transition duration-200 hover:border-[#e1d4bf] hover:shadow-[0_14px_30px_-20px_rgba(75,56,30,.22)] sm:p-6 motion-reduce:transition-none">
            <div class="flex items-start justify-between"><div><h3 class="text-sm font-semibold">New members</h3><p class="mt-1 text-xs text-muted">Latest account activity</p></div><a href="{{ route('admin.users') }}" class="text-[11px] font-semibold text-[#8c672f] hover:text-ink">View all <span aria-hidden="true">→</span></a></div>
            <div class="mt-4 divide-y divide-[#f0ece6]">
                @forelse($recentMembers as $member)
                    <div class="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3.5 transition-colors duration-150 hover:bg-[#fcfaf6]"><span class="grid size-9 shrink-0 place-items-center rounded-full {{ ['bg-[#f3e8d6] text-[#755d37]', 'bg-[#eee9f3] text-[#756489]', 'bg-[#e7efeb] text-[#5e7b6b]', 'bg-[#f5e7e9] text-[#9a6873]'][$loop->index % 4] }} text-xs font-semibold transition-transform duration-200 group-hover:scale-105">{{ strtoupper(substr($member->name, 0, 1)) }}</span><div class="min-w-0 flex-1"><p class="truncate text-xs font-semibold transition-colors group-hover:text-[#805d2d]">{{ $member->name }}</p><p class="mt-1 truncate text-[10px] text-muted">{{ $member->email }}</p></div><span class="text-[10px] text-[#a09990]">{{ $member->created_at->diffForHumans(null, true) }}</span></div>
                @empty
                    <div class="py-10 text-center"><span class="mx-auto grid size-11 place-items-center rounded-full bg-[#f7f5f1] text-xl text-[#9b8a72]">♡</span><p class="mt-3 text-xs font-semibold">The first hello is coming</p><p class="mt-1 text-[11px] text-muted">New members will appear here.</p></div>
                @endforelse
            </div>
        </section>
    </div>

        <section class="mt-5 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_2px_8px_rgba(39,32,23,.025)] transition duration-200 hover:border-[#e1d4bf] hover:shadow-[0_14px_30px_-20px_rgba(75,56,30,.22)] motion-reduce:transition-none">
        <div class="flex items-center justify-between px-5 py-5 sm:px-6"><div><h3 class="text-sm font-semibold">Recently shared tasks</h3><p class="mt-1 text-xs text-muted">A glimpse of what couples are planning together</p></div><a href="{{ route('admin.tasks') }}" class="text-[11px] font-semibold text-[#8c672f] hover:text-ink">All tasks <span aria-hidden="true">→</span></a></div>
        <div class="overflow-x-auto"><table class="w-full min-w-[680px] text-left"><thead class="border-y border-[#f1ede7] bg-[#fbfaf8] text-[10px] font-semibold uppercase tracking-[.12em] text-[#99928a]"><tr><th class="px-6 py-3">Task</th><th class="px-4 py-3">Workspace</th><th class="px-4 py-3">Created by</th><th class="px-4 py-3">Due date</th><th class="px-4 py-3">Status</th></tr></thead><tbody class="divide-y divide-[#f1ede7]">
            @forelse($recentTasks as $task)
                <tr class="transition-colors duration-150 hover:bg-[#fbf8f2] motion-reduce:transition-none"><td class="px-6 py-3.5"><div class="flex items-center gap-3"><span class="grid size-8 place-items-center rounded-lg bg-[#f7f1e6] text-[#a17a3b]">✓</span><div><p class="max-w-[260px] truncate text-xs font-semibold">{{ $task->title }}</p><p class="mt-1 text-[10px] text-muted">{{ ucfirst($task->priority) }} priority</p></div></div></td><td class="px-4 py-3.5 text-xs text-[#68635d]">{{ $task->couple?->name ?? '—' }}</td><td class="px-4 py-3.5 text-xs text-[#68635d]">{{ $task->creator?->name ?? '—' }}</td><td class="px-4 py-3.5 text-xs text-[#68635d]">{{ $task->due_at?->format('M j') ?? 'No date' }}</td><td class="px-4 py-3.5"><span class="rounded-full px-2.5 py-1 text-[10px] font-semibold {{ $task->status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-[#f7f1e6] text-[#8e672e]' }}">{{ ucfirst($task->status) }}</span></td></tr>
            @empty
                <tr><td colspan="5" class="px-6 py-12 text-center"><span class="mx-auto grid size-11 place-items-center rounded-full bg-[#f7f5f1] text-xl text-[#9b8a72]">☷</span><p class="mt-3 text-xs font-semibold">No shared tasks yet</p><p class="mt-1 text-[11px] text-muted">Tasks couples create will show up here.</p></td></tr>
            @endforelse
        </tbody></table></div>
    </section>
@endsection
