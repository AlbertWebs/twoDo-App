@extends('admin.layout', ['title' => 'Prayer list'])

@section('content')
    <div class="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
            <p class="text-xs font-medium text-[#9a7441]">Spiritual care</p>
            <h2 class="mt-1 text-2xl font-semibold tracking-tight text-ink">Shared prayer intentions</h2>
            <p class="mt-1 text-sm text-muted">Review intentions saved by couples in their shared spaces.</p>
        </div>
        <a href="{{ route('admin.modules') }}" class="inline-flex w-fit items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-xs font-semibold text-[#5f584f] transition hover:border-[#d7c7ad] hover:bg-[#fffcf7]">App modules <span aria-hidden="true">↗</span></a>
    </div>

    <div class="mb-6 grid gap-4 sm:grid-cols-2">
        <article class="rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p class="text-xs font-medium text-muted">Open intentions</p>
            <p class="mt-3 text-3xl font-semibold tracking-tight text-ink">{{ $openCount }}</p>
        </article>
        <article class="rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p class="text-xs font-medium text-muted">Answered</p>
            <p class="mt-3 text-3xl font-semibold tracking-tight text-ink">{{ $answeredCount }}</p>
        </article>
    </div>

    <section class="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        <div class="flex items-center justify-between border-b border-line px-5 py-4">
            <div><h3 class="text-sm font-semibold text-ink">All intentions</h3><p class="mt-1 text-xs text-muted">{{ $prayers->total() }} total</p></div>
        </div>
        @forelse($prayers as $prayer)
            <article class="flex flex-col gap-4 border-b border-line/70 px-5 py-5 last:border-0 sm:flex-row sm:items-start sm:justify-between">
                <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <h4 class="text-sm font-semibold text-ink">{{ $prayer->title }}</h4>
                        <span class="rounded-full px-2.5 py-1 text-[10px] font-semibold {{ $prayer->is_answered ? 'bg-emerald-50 text-emerald-700' : 'bg-[#fbf4e8] text-[#8c682e]' }}">{{ $prayer->is_answered ? 'Answered' : 'Open' }}</span>
                    </div>
                    @if($prayer->note)<p class="mt-2 max-w-3xl whitespace-pre-line text-xs leading-5 text-[#5f5851]">{{ $prayer->note }}</p>@endif
                    <p class="mt-2 text-[11px] text-muted">{{ $prayer->couple?->name ?: 'Couple workspace' }} <span class="px-1">·</span> {{ $prayer->creator?->name ?: 'Former member' }} <span class="px-1">·</span> {{ $prayer->created_at?->format('M j, Y') }}</p>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                    <form method="POST" action="{{ route('admin.spiritual.update', $prayer) }}">@csrf @method('PATCH')<input type="hidden" name="is_answered" value="{{ $prayer->is_answered ? 0 : 1 }}"><button class="rounded-xl border border-line px-3 py-2 text-[11px] font-semibold text-[#5f584f] transition hover:border-[#d7c7ad] hover:bg-[#fffcf7]">{{ $prayer->is_answered ? 'Reopen' : 'Mark answered' }}</button></form>
                    <form method="POST" action="{{ route('admin.spiritual.destroy', $prayer) }}" onsubmit="return confirm('Remove this prayer intention?')">@csrf @method('DELETE')<button class="rounded-xl border border-[#f0d9d4] px-3 py-2 text-[11px] font-semibold text-[#9a5147] transition hover:bg-[#fff4f1]">Remove</button></form>
                </div>
            </article>
        @empty
            <div class="px-5 py-14 text-center">
                <p class="text-sm font-semibold text-ink">No prayer intentions yet</p>
                <p class="mt-1 text-xs text-muted">Shared intentions will appear here when couples add them in the app.</p>
            </div>
        @endforelse
    </section>

    <div class="mt-5">{{ $prayers->links() }}</div>
@endsection
