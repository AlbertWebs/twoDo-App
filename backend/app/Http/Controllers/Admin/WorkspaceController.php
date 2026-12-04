<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BudgetExpense;
use App\Models\Couple;
use App\Models\PlannedPurchase;
use App\Models\PrayerRequest;
use App\Models\ShoppingList;
use App\Models\ShoppingSession;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class WorkspaceController extends Controller
{
    public function couples(Request $request): View
    {
        $search = trim((string) $request->query('q', ''));
        $couples = Couple::query()->with('members')->withCount('tasks')
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->latest()->paginate(15)->withQueryString();

        return view('admin.couples', compact('couples', 'search') + ['active' => 'couples']);
    }

    public function shopping(): View
    {
        return view('admin.shopping', [
            'active' => 'shopping',
            'lists' => ShoppingList::with(['couple', 'items'])->withCount('sessions')->latest()->paginate(15),
            'sessions' => ShoppingSession::with(['list.couple', 'items'])->latest()->limit(10)->get(),
            'planned' => PlannedPurchase::with('contributions')->latest()->limit(10)->get(),
        ]);
    }

    public function budget(): View
    {
        return view('admin.budget', [
            'active' => 'budget',
            'spentThisMonth' => BudgetExpense::whereBetween('spent_on', [now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString()])->sum('amount_cents'),
            'expenses' => BudgetExpense::with(['session.list.couple'])->latest('spent_on')->paginate(15),
            'planned' => PlannedPurchase::with('contributions')->latest()->limit(10)->get(),
        ]);
    }

    public function spiritual(): View
    {
        return view('admin.spiritual', [
            'active' => 'spiritual',
            'prayers' => PrayerRequest::with(['couple', 'creator'])->latest()->paginate(20),
            'openCount' => PrayerRequest::where('is_answered', false)->count(),
            'answeredCount' => PrayerRequest::where('is_answered', true)->count(),
        ]);
    }

    public function updatePrayer(Request $request, PrayerRequest $prayer): RedirectResponse
    {
        $data = $request->validate(['is_answered' => ['required', 'boolean']]);
        $prayer->update([
            'is_answered' => $data['is_answered'],
            'answered_at' => $data['is_answered'] ? ($prayer->answered_at ?? now()) : null,
        ]);

        return redirect()->route('admin.spiritual')->with('success', 'Prayer intention updated.');
    }

    public function destroyPrayer(PrayerRequest $prayer): RedirectResponse
    {
        $prayer->delete();

        return redirect()->route('admin.spiritual')->with('success', 'Prayer intention removed.');
    }

    public function modules(): View
    {
        $modules = [
            ['Home', 'Dashboard view, not stored as records.', 'Overview', 'admin.dashboard', true],
            ['Tasks', 'Shared task records are available.', 'Manage tasks', 'admin.tasks', true],
            ['Calendar', 'Events are currently stored on each device.', 'No server records yet', null, false],
            ['Budget', 'Shopping expenses and planned purchases are available.', 'Open Budget', 'admin.budget', true],
            ['Shopping', 'Shared lists, live sessions, receipts, and future purchases.', 'Manage shopping', 'admin.shopping', true],
            ['Investments', 'No investment records are stored by the backend yet.', 'No server records yet', null, false],
            ['Assets', 'No asset records are stored by the backend yet.', 'No server records yet', null, false],
            ['Trusts', 'No trust records are stored by the backend yet.', 'No server records yet', null, false],
            ['Spiritual', 'Weekly devotionals and shared prayer intentions.', 'Manage prayers', 'admin.spiritual', true],
            ['Meal Planner', 'No meal or recipe records are stored by the backend yet.', 'No server records yet', null, false],
            ['Wellness & Health', 'No wellness records are stored by the backend yet.', 'No server records yet', null, false],
            ['Travel Planner', 'No travel records are stored by the backend yet.', 'No server records yet', null, false],
            ['Sex Planner & Intimacy Settings', 'Preferences remain private on the user device.', 'No server records yet', null, false],
            ['Goals', 'No goal records are stored by the backend yet.', 'No server records yet', null, false],
            ['Messages', 'Messaging records are not implemented.', 'No server records yet', null, false],
            ['Profile & Members', 'Member accounts and couple workspaces are available.', 'Manage members', 'admin.users', true],
        ];

        return view('admin.modules', ['active' => 'modules', 'modules' => $modules]);
    }
}
