<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Couple;
use App\Models\PrayerRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PrayerRequestController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $couple = $this->coupleFor($request->user());
        $items = $couple->prayerRequests()->with('creator')->orderBy('is_answered')->latest()->get()->map(fn (PrayerRequest $item) => $this->serialize($item));

        return response()->json(['data' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $couple = $this->coupleFor($user);
        $data = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'note' => ['nullable', 'string', 'max:2000'],
        ]);
        $item = $couple->prayerRequests()->create($data + ['created_by' => $user->id]);

        return response()->json(['data' => $this->serialize($item->load('creator'))], 201);
    }

    public function update(Request $request, string $prayerId): JsonResponse
    {
        $couple = $this->coupleFor($request->user());
        $item = $couple->prayerRequests()->where('public_id', $prayerId)->firstOrFail();
        $data = $request->validate([
            'is_answered' => ['sometimes', 'required', 'boolean'],
            'note' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);

        if (array_key_exists('is_answered', $data)) {
            $data['answered_at'] = $data['is_answered'] ? ($item->answered_at ?? now()) : null;
        }

        $item->update($data);

        return response()->json(['data' => $this->serialize($item->load('creator'))]);
    }

    public function destroy(Request $request, string $prayerId): JsonResponse
    {
        $this->coupleFor($request->user())->prayerRequests()->where('public_id', $prayerId)->firstOrFail()->delete();

        return response()->json(status: 204);
    }

    private function coupleFor(User $user): Couple
    {
        return $user->couples()->firstOrFail();
    }

    private function serialize(PrayerRequest $item): array
    {
        return [
            'id' => $item->public_id,
            'title' => $item->title,
            'note' => $item->note,
            'is_answered' => $item->is_answered,
            'answered_at' => $item->answered_at?->toISOString(),
            'created_by_name' => $item->creator?->name,
            'created_at' => $item->created_at?->toISOString(),
        ];
    }
}
