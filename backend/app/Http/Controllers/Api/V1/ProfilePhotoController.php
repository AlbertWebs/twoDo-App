<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\V1\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProfilePhotoController extends Controller
{
    public function update(Request $request): UserResource
    {
        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $user = $request->user();
        $previous = $user->profile_photo_path;
        $path = $request->file('photo')->store('profile-photos/'.$user->public_id, 'local');
        $user->update(['profile_photo_path' => $path]);

        if ($previous) {
            Storage::disk('local')->delete($previous);
        }

        return new UserResource($user->load('couples.members'));
    }

    public function show(Request $request, string $profile): StreamedResponse
    {
        $user = User::where('public_id', $profile)->firstOrFail();
        $isSelf = $user->is($request->user());
        $isPartner = $request->user()->couples()
            ->whereHas('members', fn ($members) => $members->whereKey($user->getKey()))
            ->exists();

        abort_unless($isSelf || $isPartner, 403);
        abort_unless($user->profile_photo_path && Storage::disk('local')->exists($user->profile_photo_path), 404);

        return Storage::disk('local')->response($user->profile_photo_path, null, [
            'Cache-Control' => 'private, max-age=300',
        ]);
    }
}
