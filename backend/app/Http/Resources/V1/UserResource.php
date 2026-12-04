<?php

namespace App\Http\Resources\V1;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'name' => $this->name,
            'email' => $this->email,
            'profile_photo_url' => $this->profile_photo_path
                ? route('api.v1.profile.photo.show', ['profile' => $this->public_id, 'v' => $this->updated_at?->timestamp])
                : null,
            'partner' => $this->whenLoaded('couples', function (): ?array {
                $couple = $this->couples->first();
                $partner = $couple?->relationLoaded('members')
                    ? $couple->members->first(fn (User $member): bool => $member->id !== $this->id)
                    : null;

                return $partner ? [
                    'id' => $partner->public_id,
                    'name' => $partner->name,
                    'profile_photo_url' => $partner->profile_photo_path
                        ? route('api.v1.profile.photo.show', ['profile' => $partner->public_id, 'v' => $partner->updated_at?->timestamp])
                        : null,
                ] : null;
            }),
            'couple_id' => $this->whenLoaded('couples', fn () => $this->couples->first()?->public_id),
        ];
    }
}
