<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DebtController;
use App\Http\Controllers\Api\V1\PrayerRequestController;
use App\Http\Controllers\Api\V1\ProfilePhotoController;
use App\Http\Controllers\Api\V1\ShoppingController;
use App\Http\Controllers\Api\V1\TaskController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->name('api.v1.')->group(function (): void {
    Route::middleware('throttle:6,1')->group(function (): void {
        Route::post('/auth/register', [AuthController::class, 'register'])->name('auth.register');
        Route::post('/auth/login', [AuthController::class, 'login'])->name('auth.login');
    });

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/auth/me', [AuthController::class, 'me'])->name('auth.me');
        Route::delete('/auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
        Route::put('/auth/push-token', [AuthController::class, 'registerPushToken'])->name('auth.push-token');
        Route::post('/profile/photo', [ProfilePhotoController::class, 'update'])->name('profile.photo.update');
        Route::get('/profile/photo/{profile}', [ProfilePhotoController::class, 'show'])->name('profile.photo.show');
        Route::get('/spiritual/prayers', [PrayerRequestController::class, 'index']);
        Route::post('/spiritual/prayers', [PrayerRequestController::class, 'store']);
        Route::patch('/spiritual/prayers/{prayerId}', [PrayerRequestController::class, 'update']);
        Route::delete('/spiritual/prayers/{prayerId}', [PrayerRequestController::class, 'destroy']);
        Route::apiResource('tasks', TaskController::class)->except(['show']);
        Route::get('/debts', [DebtController::class, 'index']);
        Route::post('/debts', [DebtController::class, 'store']);
        Route::post('/debts/{debtId}/payments', [DebtController::class, 'payment']);
        Route::post('/debts/requests/{type}/{id}/review', [DebtController::class, 'review']);
        Route::get('/shopping/summary', [ShoppingController::class, 'summary']);
        Route::get('/shopping/history', [ShoppingController::class, 'history']);
        Route::get('/shopping/suggestions', [ShoppingController::class, 'suggestions']);
        Route::get('/shopping/planned', [ShoppingController::class, 'planned']);
        Route::post('/shopping/planned', [ShoppingController::class, 'createPlanned']);
        Route::post('/shopping/planned/{id}/image', [ShoppingController::class, 'uploadPlannedImage']);
        Route::get('/shopping/planned/{id}/image', [ShoppingController::class, 'showPlannedImage']);
        Route::patch('/shopping/planned/{id}', [ShoppingController::class, 'updatePlanned']);
        Route::post('/shopping/planned/{id}/contributions', [ShoppingController::class, 'contributePlanned']);
        Route::post('/shopping/planned/{id}/move', [ShoppingController::class, 'movePlanned']);
        Route::get('/shopping/lists', [ShoppingController::class, 'index']);
        Route::post('/shopping/lists', [ShoppingController::class, 'store']);
        Route::patch('/shopping/lists/{id}', [ShoppingController::class, 'updateList']);
        Route::delete('/shopping/lists/{id}', [ShoppingController::class, 'deleteList']);
        Route::post('/shopping/lists/{id}/duplicate', [ShoppingController::class, 'duplicate']);
        Route::post('/shopping/lists/{id}/items', [ShoppingController::class, 'addItem']);
        Route::patch('/shopping/lists/{id}/items/{itemId}', [ShoppingController::class, 'updateItem']);
        Route::delete('/shopping/lists/{id}/items/{itemId}', [ShoppingController::class, 'deleteItem']);
        Route::post('/shopping/lists/{id}/sessions', [ShoppingController::class, 'start']);
        Route::get('/shopping/sessions/{id}', [ShoppingController::class, 'showSession']);
        Route::post('/shopping/sessions/{id}/receipt', [ShoppingController::class, 'uploadReceipt']);
        Route::get('/shopping/sessions/{id}/receipt', [ShoppingController::class, 'downloadReceipt']);
        Route::get('/shopping/sessions/{id}/receipt/view', [ShoppingController::class, 'showReceipt']);
        Route::post('/shopping/sessions/{id}/items', [ShoppingController::class, 'addSessionItem']);
        Route::patch('/shopping/sessions/{id}/items/{itemId}', [ShoppingController::class, 'updateSessionItem']);
        Route::post('/shopping/sessions/{id}/finish', [ShoppingController::class, 'finish']);
    });
});
