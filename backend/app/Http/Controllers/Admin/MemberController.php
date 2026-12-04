<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Couple;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MemberController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:10', 'confirmed'],
            'pair_with' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        DB::transaction(function () use ($data): void {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
            ]);

            $personalCouple = Couple::create(['name' => $user->name.' & Partner']);
            $personalCouple->members()->attach($user->id, ['role' => 'owner', 'joined_at' => now()]);

            if (! empty($data['pair_with'])) {
                $partner = User::query()->lockForUpdate()->findOrFail($data['pair_with']);
                $this->ensurePairable($partner, 'pair_with');
                $this->pairInto($partner, $user);
            }
        });

        return redirect()->route('admin.users')->with('success', empty($data['pair_with'])
            ? 'Member account created. Share the sign-in credentials with them securely.'
            : 'Member account created and paired with the selected member.');
    }

    public function pair(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'member_one' => ['required', 'integer', 'different:member_two', 'exists:users,id'],
            'member_two' => ['required', 'integer', 'exists:users,id'],
        ]);

        DB::transaction(function () use ($data): void {
            $members = User::query()->whereIn('id', [$data['member_one'], $data['member_two']])->lockForUpdate()->get()->keyBy('id');
            $first = $members->get((int) $data['member_one']);
            $second = $members->get((int) $data['member_two']);

            if (! $first || ! $second) {
                throw ValidationException::withMessages(['member_one' => 'Select two existing members.']);
            }

            $this->ensurePairable($first, 'member_one');
            $this->ensurePairable($second, 'member_two');
            $this->pairInto($first, $second);
        });

        return redirect()->route('admin.users')->with('success', 'Members paired. Their shared workspace data has been combined.');
    }

    private function ensurePairable(User $user, string $field): void
    {
        $couple = $user->couples()->withCount('members')->first();

        if ($user->is_admin || ! $couple || $couple->members_count !== 1) {
            throw ValidationException::withMessages([
                $field => 'Only members without a partner can be paired. Existing pairs cannot be changed here.',
            ]);
        }
    }

    private function pairInto(User $workspaceOwner, User $partner): void
    {
        $workspace = $workspaceOwner->couples()->with('members')->firstOrFail();
        $oldWorkspace = $partner->couples()->with('members')->firstOrFail();

        if ($workspace->is($oldWorkspace)) {
            throw ValidationException::withMessages(['member_two' => 'These members already share a workspace.']);
        }

        foreach (['tasks', 'shopping_lists', 'planned_purchases', 'budget_expenses'] as $table) {
            DB::table($table)->where('couple_id', $oldWorkspace->id)->update(['couple_id' => $workspace->id]);
        }

        $workspace->anniversary_date ??= $oldWorkspace->anniversary_date;
        $workspace->save();
        $oldWorkspace->members()->detach($partner->id);
        $workspace->members()->attach($partner->id, ['role' => 'member', 'joined_at' => now()]);
        $oldWorkspace->delete();
    }
}
