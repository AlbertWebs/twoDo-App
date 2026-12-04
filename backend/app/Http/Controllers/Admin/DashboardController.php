<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Couple;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function index(): View
    {
        return view('admin.dashboard', [
            'active' => 'overview',
            'stats' => [
                'members' => User::count(),
                'couples' => Couple::has('members', '>=', 1)->count(),
                'tasks' => Task::count(),
                'completed' => Task::where('status', 'completed')->count(),
            ],
            'recentTasks' => Task::with(['creator', 'assignee'])->latest()->limit(6)->get(),
            'recentMembers' => User::latest()->limit(5)->get(),
            'completionRate' => Task::count() ? (int) round(Task::where('status', 'completed')->count() / Task::count() * 100) : 0,
            'weeklyActivity' => collect(range(6, 0))->map(function (int $daysAgo): array {
                $date = now()->startOfDay()->subDays($daysAgo);

                return ['day' => $date->format('D'), 'count' => Task::whereDate('created_at', $date)->count()];
            }),
        ]);
    }

    public function users(Request $request): View
    {
        $search = trim((string) $request->query('q', ''));
        $members = User::query()
            ->when($search !== '', fn ($query) => $query->where(fn ($query) => $query->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%")))
            ->with(['couples.members'])
            ->withCount('couples', 'createdTasks')
            ->latest()->paginate(12)->withQueryString();
        $unpairedMembers = User::query()
            ->where('is_admin', false)
            ->whereHas('couples', fn ($query) => $query->has('members', '=', 1))
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        return view('admin.users', compact('members', 'search', 'unpairedMembers') + ['active' => 'users']);
    }

    public function tasks(Request $request): View
    {
        $status = (string) $request->query('status', 'all');
        $search = trim((string) $request->query('q', ''));
        $tasks = Task::query()
            ->with(['creator', 'assignee', 'couple'])
            ->when(in_array($status, ['open', 'completed'], true), fn ($query) => $query->where('status', $status))
            ->when($search !== '', fn ($query) => $query->where('title', 'like', "%{$search}%"))
            ->latest()->paginate(12)->withQueryString();

        return view('admin.tasks', compact('tasks', 'status', 'search') + ['active' => 'tasks']);
    }

    public function destroyTask(string $taskId): RedirectResponse
    {
        Task::where('public_id', $taskId)->firstOrFail()->delete();

        return back()->with('success', 'Task removed from the shared workspace.');
    }
}
