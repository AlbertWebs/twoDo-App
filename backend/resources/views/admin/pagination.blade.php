@if ($paginator->hasPages())
    <nav role="navigation" aria-label="Pagination Navigation" class="flex items-center justify-between">
        <p class="text-[11px] text-muted">Showing <span class="font-semibold text-ink">{{ $paginator->firstItem() }}</span>–<span class="font-semibold text-ink">{{ $paginator->lastItem() }}</span> of <span class="font-semibold text-ink">{{ $paginator->total() }}</span></p>
        <div class="flex items-center gap-1">
            @if ($paginator->onFirstPage())<span aria-disabled="true" class="grid size-8 place-items-center rounded-lg border border-line text-muted/40">‹</span>@else<a href="{{ $paginator->previousPageUrl() }}" rel="prev" aria-label="Previous page" class="grid size-8 place-items-center rounded-lg border border-line text-muted transition hover:bg-[#f7f5f1]">‹</a>@endif
            @foreach ($elements as $element)
                @if (is_string($element))<span class="px-1 text-xs text-muted">{{ $element }}</span>@endif
                @if (is_array($element))
                    @foreach ($element as $page => $url)
                        @if ($page == $paginator->currentPage())<span aria-current="page" class="grid size-8 place-items-center rounded-lg bg-ink text-[11px] font-semibold text-white">{{ $page }}</span>@else<a href="{{ $url }}" class="grid size-8 place-items-center rounded-lg border border-line text-[11px] text-[#68635d] transition hover:bg-[#f7f5f1]">{{ $page }}</a>@endif
                    @endforeach
                @endif
            @endforeach
            @if ($paginator->hasMorePages())<a href="{{ $paginator->nextPageUrl() }}" rel="next" aria-label="Next page" class="grid size-8 place-items-center rounded-lg border border-line text-muted transition hover:bg-[#f7f5f1]">›</a>@else<span aria-disabled="true" class="grid size-8 place-items-center rounded-lg border border-line text-muted/40">›</span>@endif
        </div>
    </nav>
@endif
