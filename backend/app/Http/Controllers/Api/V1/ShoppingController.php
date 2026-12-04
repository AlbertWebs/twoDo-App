<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\BudgetExpense;
use App\Models\PlannedPurchase;
use App\Models\ShoppingItem;
use App\Models\ShoppingList;
use App\Models\ShoppingSession;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ShoppingController extends Controller
{
    private function coupleId(Request $request): int
    {
        return $request->user()->couples()->firstOrFail()->id;
    }

    private function list(Request $request, string $id): ShoppingList
    {
        return ShoppingList::where('couple_id', $this->coupleId($request))->where('public_id', $id)->firstOrFail();
    }

    private function session(Request $request, string $id): ShoppingSession
    {
        $coupleId = $this->coupleId($request);

        return ShoppingSession::whereHas('list', fn ($query) => $query->where('couple_id', $coupleId))->where('public_id', $id)->firstOrFail();
    }

    private function listData(ShoppingList $list): array
    {
        $list->loadMissing('items');

        return array_merge(Arr::only($list->attributesToArray(), ['name', 'kind', 'budget_cents', 'recurrence', 'custom_interval_days', 'next_shopping_on', 'is_template', 'archived_at']), [
            'id' => $list->public_id,
            'items' => $list->items->map(fn ($item) => $this->itemPayload($item))->all(),
            'estimated_cents' => $list->items->sum(fn ($item) => (int) round($item->quantity * $item->estimated_unit_cents)),
        ]);
    }

    private function itemPayload(ShoppingItem $item): array
    {
        return array_merge($item->only(['name', 'category', 'quantity', 'unit', 'estimated_unit_cents', 'last_actual_unit_cents', 'priority', 'preferred_shop', 'notes', 'target_on']), [
            'id' => $item->public_id,
            'assigned_to' => $item->assigned_to ? User::find($item->assigned_to)?->public_id : null,
        ]);
    }

    private function sessionData(ShoppingSession $session): array
    {
        $session->loadMissing('items', 'list');

        return array_merge($session->only(['status', 'budget_cents', 'shop', 'payment_method', 'completed_at']), [
            'id' => $session->public_id,
            'list_id' => $session->list->public_id,
            'list_name' => $session->list->name,
            'receipt_uploaded' => $session->receipt_path !== null,
            'completed_by_name' => $session->completed_by ? User::find($session->completed_by)?->name : null,
            'items' => $session->items->map(fn ($item) => array_merge($item->only(['name', 'category', 'quantity', 'unit', 'estimated_unit_cents', 'actual_total_cents', 'status']), ['id' => $item->public_id]))->all(),
            'estimated_cents' => $session->items->sum(fn ($item) => (int) round($item->quantity * $item->estimated_unit_cents)),
            'actual_cents' => $session->items->where('status', 'purchased')->sum(fn ($item) => $item->actual_total_cents ?? (int) round($item->quantity * $item->estimated_unit_cents)),
            'purchased_count' => $session->items->where('status', 'purchased')->count(),
            'pending_count' => $session->items->where('status', 'pending')->count(),
        ]);
    }

    private function nextShoppingDate(ShoppingList $list): ?CarbonImmutable
    {
        if ($list->recurrence === 'none' || ! $list->next_shopping_on) {
            return null;
        }

        $next = CarbonImmutable::parse($list->next_shopping_on);
        $today = CarbonImmutable::today();
        while ($next->lessThanOrEqualTo($today)) {
            $next = match ($list->recurrence) {
                'weekly' => $next->addWeek(),
                'biweekly' => $next->addWeeks(2),
                'monthly' => $next->addMonthNoOverflow(),
                'custom' => $next->addDays(max(1, $list->custom_interval_days ?? 1)),
                default => $next->addDay(),
            };
        }

        return $next;
    }

    private function plannedData(PlannedPurchase $item): array
    {
        $item->loadMissing('contributions');

        return array_merge($item->only(['name', 'image_path', 'estimated_cents', 'saved_cents', 'target_on', 'priority', 'supplier', 'product_url', 'notes']), [
            'id' => $item->public_id,
            'outstanding_cents' => max(0, $item->estimated_cents - $item->saved_cents),
            'contributions' => $item->contributions->map(fn ($contribution) => [
                'id' => $contribution->public_id,
                'amount_cents' => $contribution->amount_cents,
                'created_at' => $contribution->created_at,
            ])->all(),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $lists = ShoppingList::where('couple_id', $this->coupleId($request))->whereNull('archived_at')->with('items')->latest()->get();

        return response()->json(['data' => $lists->map(fn ($list) => $this->listData($list))]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'], 'kind' => ['sometimes', Rule::in(['short_term', 'long_term'])],
            'budget_cents' => ['sometimes', 'integer', 'min:0'], 'is_template' => ['sometimes', 'boolean'],
            'recurrence' => ['sometimes', Rule::in(['none', 'weekly', 'biweekly', 'monthly', 'custom'])],
            'custom_interval_days' => ['nullable', 'integer', 'between:1,365'], 'next_shopping_on' => ['nullable', 'date'],
        ]);
        $list = ShoppingList::create($data + ['couple_id' => $this->coupleId($request), 'created_by' => $request->user()->id]);

        return response()->json(['data' => $this->listData($list)], 201);
    }

    public function updateList(Request $request, string $id): JsonResponse
    {
        $list = $this->list($request, $id);
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'], 'budget_cents' => ['sometimes', 'integer', 'min:0'],
            'is_template' => ['sometimes', 'boolean'], 'archived' => ['sometimes', 'boolean'],
            'recurrence' => ['sometimes', Rule::in(['none', 'weekly', 'biweekly', 'monthly', 'custom'])],
            'custom_interval_days' => ['nullable', 'integer', 'between:1,365'], 'next_shopping_on' => ['nullable', 'date'],
        ]);
        if (array_key_exists('archived', $data)) {
            $data['archived_at'] = $data['archived'] ? now() : null;
            unset($data['archived']);
        }
        $list->update($data);

        return response()->json(['data' => $this->listData($list->fresh())]);
    }

    public function deleteList(Request $request, string $id): JsonResponse
    {
        $this->list($request, $id)->update(['archived_at' => now()]);

        return response()->json(status: 204);
    }

    public function duplicate(Request $request, string $id): JsonResponse
    {
        $source = $this->list($request, $id)->load('items');
        $copy = DB::transaction(function () use ($source, $request): ShoppingList {
            $copy = $source->replicate(['public_id', 'archived_at']);
            $copy->name = $source->name.' Copy';
            $copy->created_by = $request->user()->id;
            $copy->is_template = false;
            $copy->save();
            foreach ($source->items as $item) {
                $copy->items()->create($item->only(['name', 'category', 'quantity', 'unit', 'estimated_unit_cents', 'last_actual_unit_cents', 'priority', 'preferred_shop', 'assigned_to', 'notes', 'target_on']));
            }

            return $copy;
        });

        return response()->json(['data' => $this->listData($copy)], 201);
    }

    private function itemData(Request $request, bool $partial = false): array
    {
        $couple = $request->user()->couples()->firstOrFail();
        $data = $request->validate([
            'name' => [$partial ? 'sometimes' : 'required', 'string', 'max:160'], 'category' => ['sometimes', 'string', 'max:60'],
            'quantity' => ['sometimes', 'numeric', 'gt:0', 'max:999999'], 'unit' => ['sometimes', 'string', 'max:24'],
            'estimated_unit_cents' => ['sometimes', 'integer', 'min:0'], 'priority' => ['sometimes', Rule::in(['essential', 'normal', 'optional'])],
            'preferred_shop' => ['nullable', 'string', 'max:120'], 'notes' => ['nullable', 'string', 'max:2000'], 'target_on' => ['nullable', 'date'],
            'assigned_to' => ['nullable', 'uuid', Rule::exists('users', 'public_id')->where(fn ($query) => $query->whereIn('id', $couple->members()->select('users.id')))],
        ]);
        if (isset($data['assigned_to'])) {
            $data['assigned_to'] = $couple->members()->where('users.public_id', $data['assigned_to'])->value('users.id');
        }

        return $data;
    }

    public function addItem(Request $request, string $id): JsonResponse
    {
        $list = $this->list($request, $id);
        $data = $this->itemData($request);
        $item = DB::transaction(function () use ($list, $data): ShoppingItem {
            $item = $list->items()->create($data)->refresh();
            $active = $list->sessions()->where('status', 'active')->first();
            if ($active) {
                $active->items()->create($item->only(['name', 'category', 'quantity', 'unit', 'estimated_unit_cents', 'assigned_to']) + ['shopping_item_id' => $item->id]);
            }

            return $item;
        });

        return response()->json(['data' => $this->itemPayload($item)], 201);
    }

    public function updateItem(Request $request, string $id, string $itemId): JsonResponse
    {
        $list = $this->list($request, $id);
        $item = $list->items()->where('public_id', $itemId)->firstOrFail();
        $data = $this->itemData($request, true);
        DB::transaction(function () use ($list, $item, $data): void {
            $item->update($data);
            $active = $list->sessions()->where('status', 'active')->first();
            if ($active) {
                $active->items()->where('shopping_item_id', $item->id)->where('status', 'pending')->update($item->only(['name', 'category', 'quantity', 'unit', 'estimated_unit_cents', 'assigned_to']));
            }
        });

        return response()->json(['data' => $this->itemPayload($item->fresh())]);
    }

    public function deleteItem(Request $request, string $id, string $itemId): JsonResponse
    {
        $list = $this->list($request, $id);
        $item = $list->items()->where('public_id', $itemId)->firstOrFail();
        DB::transaction(function () use ($list, $item): void {
            $active = $list->sessions()->where('status', 'active')->first();
            if ($active) {
                $active->items()->where('shopping_item_id', $item->id)->where('status', 'pending')->delete();
            }
            $item->delete();
        });

        return response()->json(status: 204);
    }

    public function start(Request $request, string $id): JsonResponse
    {
        $list = $this->list($request, $id);
        $created = false;
        $session = DB::transaction(function () use ($list, $request, &$created): ShoppingSession {
            $list = ShoppingList::whereKey($list->id)->lockForUpdate()->firstOrFail();
            abort_if($list->archived_at, 409, 'Archived lists cannot be shopped.');
            $active = $list->sessions()->where('status', 'active')->first();
            if ($active) {
                return $active;
            }
            $created = true;
            $list->load('items');
            $session = $list->sessions()->create(['started_by' => $request->user()->id, 'budget_cents' => $list->budget_cents]);
            foreach ($list->items as $item) {
                $session->items()->create($item->only(['name', 'category', 'quantity', 'unit', 'estimated_unit_cents', 'assigned_to']) + ['shopping_item_id' => $item->id]);
            }

            return $session;
        });

        return response()->json(['data' => $this->sessionData($session)], $created ? 201 : 200);
    }

    public function showSession(Request $request, string $id): JsonResponse
    {
        return response()->json(['data' => $this->sessionData($this->session($request, $id))]);
    }

    public function uploadReceipt(Request $request, string $id): JsonResponse
    {
        $session = $this->session($request, $id);
        $request->validate(['receipt' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf,webp', 'max:10240']]);
        $path = $request->file('receipt')->store('shopping-receipts/'.$session->list->couple_id, 'local');
        $previous = $session->receipt_path;
        $session->update(['receipt_path' => $path]);
        if ($previous) {
            Storage::disk('local')->delete($previous);
        }

        return response()->json(['data' => $this->sessionData($session->fresh())]);
    }

    public function showReceipt(Request $request, string $id): StreamedResponse
    {
        $session = $this->session($request, $id);
        abort_unless($session->receipt_path && Storage::disk('local')->exists($session->receipt_path), 404);

        return Storage::disk('local')->response($session->receipt_path);
    }

    public function downloadReceipt(Request $request, string $id): StreamedResponse
    {
        $session = $this->session($request, $id);
        abort_unless($session->receipt_path && Storage::disk('local')->exists($session->receipt_path), 404);

        return Storage::disk('local')->download($session->receipt_path);
    }

    public function updateSessionItem(Request $request, string $id, string $itemId): JsonResponse
    {
        $session = $this->session($request, $id);
        abort_unless($session->status === 'active', 409, 'Shopping session is finished.');
        $item = $session->items()->where('public_id', $itemId)->firstOrFail();
        $data = $request->validate(['status' => ['sometimes', Rule::in(['pending', 'purchased', 'skipped'])], 'quantity' => ['sometimes', 'numeric', 'gt:0'], 'actual_total_cents' => ['nullable', 'integer', 'min:0']]);
        if (($data['status'] ?? null) === 'pending') {
            $data['actual_total_cents'] = null;
        }
        $item->update($data);

        return response()->json(['data' => $this->sessionData($session->fresh())]);
    }

    public function addSessionItem(Request $request, string $id): JsonResponse
    {
        $session = $this->session($request, $id);
        abort_unless($session->status === 'active', 409, 'Shopping session is finished.');
        $data = $request->validate(['name' => ['required', 'string', 'max:160'], 'category' => ['sometimes', 'string', 'max:60'], 'quantity' => ['sometimes', 'numeric', 'gt:0'], 'unit' => ['sometimes', 'string', 'max:24'], 'estimated_unit_cents' => ['sometimes', 'integer', 'min:0']]);
        $session->items()->create($data + ['category' => 'Other', 'quantity' => 1, 'unit' => 'item', 'estimated_unit_cents' => 0]);

        return response()->json(['data' => $this->sessionData($session->fresh())], 201);
    }

    public function finish(Request $request, string $id): JsonResponse
    {
        $session = $this->session($request, $id);
        $data = $request->validate(['shop' => ['nullable', 'string', 'max:120'], 'payment_method' => ['nullable', 'string', 'max:60'], 'record_expense' => ['required', 'boolean'], 'carry_forward' => ['required', 'boolean']]);
        abort_unless($session->status === 'active', 409, 'Shopping session is finished.');
        $session = DB::transaction(function () use ($session, $data, $request): ShoppingSession {
            $session = ShoppingSession::whereKey($session->id)->lockForUpdate()->firstOrFail();
            abort_unless($session->status === 'active', 409, 'Shopping session is finished.');
            $session->load('items', 'list');
            $session->update(['status' => 'completed', 'completed_at' => now(), 'completed_by' => $request->user()->id, 'shop' => $data['shop'] ?? null, 'payment_method' => $data['payment_method'] ?? null]);
            foreach ($session->items->where('status', 'purchased') as $item) {
                if ($item->shopping_item_id) {
                    $lastPrice = (int) round(($item->actual_total_cents ?? $item->quantity * $item->estimated_unit_cents) / $item->quantity);
                    ShoppingItem::whereKey($item->shopping_item_id)->update(['last_actual_unit_cents' => $lastPrice, 'estimated_unit_cents' => $lastPrice]);
                }
            }
            if ($data['carry_forward']) {
                foreach ($session->items->whereIn('status', ['pending', 'skipped']) as $item) {
                    if (! $item->shopping_item_id) {
                        $session->list->items()->create($item->only(['name', 'category', 'quantity', 'unit', 'estimated_unit_cents']));
                    }
                }
            }
            if ($data['record_expense']) {
                $amount = $session->items->where('status', 'purchased')->sum(fn ($item) => $item->actual_total_cents ?? (int) round($item->quantity * $item->estimated_unit_cents));
                BudgetExpense::create(['couple_id' => $session->list->couple_id, 'shopping_session_id' => $session->id, 'amount_cents' => $amount, 'spent_on' => now()->toDateString()]);
            }
            $nextShoppingDate = $this->nextShoppingDate($session->list);
            if ($nextShoppingDate) {
                $session->list->update(['next_shopping_on' => $nextShoppingDate->toDateString()]);
            }

            return $session;
        });

        return response()->json(['data' => $this->sessionData($session->fresh())]);
    }

    public function history(Request $request): JsonResponse
    {
        $coupleId = $this->coupleId($request);
        $sessions = ShoppingSession::whereHas('list', fn ($query) => $query->where('couple_id', $coupleId))->where('status', 'completed')->with(['list', 'items'])->latest('completed_at')->limit(100)->get();

        return response()->json(['data' => $sessions->map(fn ($session) => $this->sessionData($session))]);
    }

    public function suggestions(Request $request): JsonResponse
    {
        $coupleId = $this->coupleId($request);
        $items = ShoppingItem::whereHas('list', fn ($query) => $query->where('couple_id', $coupleId))->latest('updated_at')->limit(500)->get();
        $names = $items->groupBy(fn ($item) => mb_strtolower($item->name))->map(fn ($group) => ['name' => $group->first()->name, 'last_actual_unit_cents' => $group->first()->last_actual_unit_cents, 'frequency' => $group->count()])->sortByDesc('frequency')->take(20)->values();

        return response()->json(['data' => $names]);
    }

    public function summary(Request $request): JsonResponse
    {
        $coupleId = $this->coupleId($request);
        $lists = ShoppingList::where('couple_id', $coupleId)->whereNull('archived_at')->with('items')->get();
        $budget = $lists->sum('budget_cents');
        $estimated = $lists->sum(fn ($list) => $list->items->sum(fn ($item) => (int) round($item->quantity * $item->estimated_unit_cents)));
        $spent = BudgetExpense::where('couple_id', $coupleId)->whereBetween('spent_on', [now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString()])->sum('amount_cents');

        return response()->json(['data' => ['budget_cents' => $budget, 'estimated_cents' => $estimated, 'spent_cents' => $spent, 'remaining_cents' => $budget - $spent]]);
    }

    public function planned(Request $request): JsonResponse
    {
        return response()->json(['data' => PlannedPurchase::where('couple_id', $this->coupleId($request))->with('contributions')->latest()->get()->map(fn ($item) => $this->plannedData($item))]);
    }

    public function createPlanned(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:160'], 'estimated_cents' => ['required', 'integer', 'min:0'], 'saved_cents' => ['sometimes', 'integer', 'min:0'], 'target_on' => ['nullable', 'date'], 'priority' => ['sometimes', Rule::in(['essential', 'normal', 'optional'])], 'supplier' => ['nullable', 'string', 'max:120'], 'product_url' => ['nullable', 'url', 'max:255'], 'notes' => ['nullable', 'string', 'max:2000']]);
        $item = DB::transaction(function () use ($data, $request): PlannedPurchase {
            $item = PlannedPurchase::create($data + ['couple_id' => $this->coupleId($request), 'created_by' => $request->user()->id]);
            if (($data['saved_cents'] ?? 0) > 0) {
                $item->contributions()->create(['user_id' => $request->user()->id, 'amount_cents' => $data['saved_cents']]);
            }

            return $item;
        });

        return response()->json(['data' => $this->plannedData($item)], 201);
    }

    public function uploadPlannedImage(Request $request, string $id): JsonResponse
    {
        $item = PlannedPurchase::where('couple_id', $this->coupleId($request))->where('public_id', $id)->firstOrFail();
        $request->validate(['image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120']]);
        $path = $request->file('image')->store('planned-purchases/'.$item->couple_id, 'local');
        if ($item->image_path) {
            Storage::disk('local')->delete($item->image_path);
        }
        $item->update(['image_path' => $path]);

        return response()->json(['data' => $this->plannedData($item->fresh())]);
    }

    public function showPlannedImage(Request $request, string $id): StreamedResponse
    {
        $item = PlannedPurchase::where('couple_id', $this->coupleId($request))->where('public_id', $id)->firstOrFail();
        abort_unless($item->image_path && Storage::disk('local')->exists($item->image_path), 404);

        return Storage::disk('local')->response($item->image_path);
    }

    public function updatePlanned(Request $request, string $id): JsonResponse
    {
        $item = PlannedPurchase::where('couple_id', $this->coupleId($request))->where('public_id', $id)->firstOrFail();
        $item->update($request->validate(['name' => ['sometimes', 'string', 'max:160'], 'estimated_cents' => ['sometimes', 'integer', 'min:0'], 'target_on' => ['nullable', 'date'], 'priority' => ['sometimes', Rule::in(['essential', 'normal', 'optional'])], 'supplier' => ['nullable', 'string', 'max:120'], 'product_url' => ['nullable', 'url', 'max:255'], 'notes' => ['nullable', 'string', 'max:2000']]));

        return response()->json(['data' => $this->plannedData($item->fresh())]);
    }

    public function contributePlanned(Request $request, string $id): JsonResponse
    {
        $item = PlannedPurchase::where('couple_id', $this->coupleId($request))->where('public_id', $id)->firstOrFail();
        $data = $request->validate(['amount_cents' => ['required', 'integer', 'min:1'], 'note' => ['nullable', 'string', 'max:255']]);
        DB::transaction(function () use ($item, $data, $request): void {
            $item = PlannedPurchase::whereKey($item->id)->lockForUpdate()->firstOrFail();
            $item->increment('saved_cents', $data['amount_cents']);
            $item->contributions()->create(['user_id' => $request->user()->id, 'amount_cents' => $data['amount_cents'], 'note' => $data['note'] ?? null]);
        });

        return response()->json(['data' => $this->plannedData($item->fresh())]);
    }

    public function registerPushToken(Request $request): JsonResponse
    {
        $data = $request->validate(['expo_push_token' => ['required', 'string', 'max:255', 'regex:/^ExponentPushToken\[.+\]$|^ExpoPushToken\[.+\]$/']]);
        $request->user()->update(['expo_push_token' => $data['expo_push_token']]);

        return response()->json(['message' => 'Push token registered.']);
    }

    public function movePlanned(Request $request, string $id): JsonResponse
    {
        $item = PlannedPurchase::where('couple_id', $this->coupleId($request))->where('public_id', $id)->firstOrFail();
        $data = $request->validate(['list_id' => ['required', 'uuid']]);
        $list = $this->list($request, $data['list_id']);
        $list->items()->create(['name' => $item->name, 'category' => 'Planned purchase', 'estimated_unit_cents' => $item->estimated_cents]);

        return response()->json(['data' => $this->listData($list->fresh())]);
    }
}
