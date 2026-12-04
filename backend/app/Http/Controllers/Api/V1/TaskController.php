<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\V1\TaskResource;
use App\Models\Couple;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $couple = $this->coupleFor($request->user());
        $tasks = $couple->tasks()->with('assignee')->latest()->paginate(30);

        return TaskResource::collection($tasks)->response();
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $couple = $this->coupleFor($user);
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:5000'],
            'priority' => ['sometimes', Rule::in(['low', 'normal', 'high'])],
            'due_at' => ['nullable', 'date'],
            'repeat_days' => ['sometimes', 'array', 'max:7'],
            'repeat_days.*' => ['integer', 'between:1,7', 'distinct'],
            'assigned_to' => ['nullable', 'uuid', Rule::exists('users', 'public_id')->where(fn ($query) => $query->whereIn('id', $couple->members()->select('users.id')))],
        ]);

        if (isset($data['assigned_to'])) {
            $data['assigned_to'] = $couple->members()->where('users.public_id', $data['assigned_to'])->value('users.id');
        }

        $task = $couple->tasks()->create($data + ['created_by' => $user->id]);

        return (new TaskResource($task->load('assignee')))->response()->setStatusCode(201);
    }

    public function update(Request $request, string $taskId): TaskResource
    {
        $user = $request->user();
        $couple = $this->coupleFor($user);
        $task = $couple->tasks()->where('public_id', $taskId)->firstOrFail();
        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:160'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'priority' => ['sometimes', Rule::in(['low', 'normal', 'high'])],
            'status' => ['sometimes', Rule::in(['open', 'completed'])],
            'due_at' => ['sometimes', 'nullable', 'date'],
            'repeat_days' => ['sometimes', 'array', 'max:7'],
            'repeat_days.*' => ['integer', 'between:1,7', 'distinct'],
            'assigned_to' => ['sometimes', 'nullable', 'uuid', Rule::exists('users', 'public_id')->where(fn ($query) => $query->whereIn('id', $couple->members()->select('users.id')))],
        ]);

        if (isset($data['assigned_to'])) {
            $data['assigned_to'] = $couple->members()->where('users.public_id', $data['assigned_to'])->value('users.id');
        }

        if (array_key_exists('status', $data)) {
            $data['completed_at'] = $data['status'] === 'completed' ? ($task->completed_at ?? now()) : null;
        }

        $task->update($data);

        return new TaskResource($task->load('assignee'));
    }

    public function destroy(Request $request, string $taskId): JsonResponse
    {
        $this->coupleFor($request->user())->tasks()->where('public_id', $taskId)->firstOrFail()->delete();

        return response()->json(status: 204);
    }

    private function coupleFor(User $user): Couple
    {
        return $user->couples()->firstOrFail();
    }
}
