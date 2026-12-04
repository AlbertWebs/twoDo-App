<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\V1\UserResource;
use App\Models\Couple;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:10', 'confirmed'],
        ]);

        [$user, $couple] = DB::transaction(function () use ($data): array {
            $user = User::create($data);
            $couple = Couple::create(['name' => $user->name.' & Partner']);
            $couple->members()->attach($user->id, ['role' => 'owner', 'joined_at' => now()]);

            return [$user, $couple];
        });

        $token = $user->createToken('twodo-mobile', ['tasks:read', 'tasks:write'])->plainTextToken;

        return response()->json([
            'user' => new UserResource($user->load('couples.members')),
            'couple_id' => $couple->public_id,
            'token' => $token,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => ['Those credentials do not match our records.']]);
        }

        $user->load('couples.members');
        $token = $user->createToken($credentials['device_name'] ?? 'twodo-mobile', ['tasks:read', 'tasks:write'])->plainTextToken;

        return response()->json(['user' => new UserResource($user), 'token' => $token]);
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user()->load('couples.members'));
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Signed out.']);
    }

    public function registerPushToken(Request $request): JsonResponse
    {
        $data = $request->validate(['expo_push_token' => ['required', 'string', 'max:255', 'regex:/^ExponentPushToken\[.+\]$|^ExpoPushToken\[.+\]$/']]);
        $request->user()->update(['expo_push_token' => $data['expo_push_token']]);

        return response()->json(['message' => 'Push token saved.']);
    }
}
