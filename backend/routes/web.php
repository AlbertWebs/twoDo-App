<?php

use App\Http\Controllers\Admin\AuthController as AdminAuthController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\MemberController;
use App\Http\Controllers\Admin\WorkspaceController;
use App\Http\Controllers\SystemHealthController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/admin');
Route::get('/up', SystemHealthController::class)->name('health');

Route::prefix('admin')->name('admin.')->group(function (): void {
    Route::get('/login', [AdminAuthController::class, 'create'])->name('login');
    Route::post('/login', [AdminAuthController::class, 'store'])->middleware('throttle:6,1')->name('login.store');
    Route::middleware('admin')->group(function (): void {
        Route::post('/logout', [AdminAuthController::class, 'destroy'])->name('logout');
        Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
        Route::get('/members', [DashboardController::class, 'users'])->name('users');
        Route::post('/members', [MemberController::class, 'store'])->name('members.store');
        Route::post('/members/pair', [MemberController::class, 'pair'])->name('members.pair');
        Route::get('/tasks', [DashboardController::class, 'tasks'])->name('tasks');
        Route::delete('/tasks/{taskId}', [DashboardController::class, 'destroyTask'])->name('tasks.destroy');
        Route::get('/modules', [WorkspaceController::class, 'modules'])->name('modules');
        Route::get('/couples', [WorkspaceController::class, 'couples'])->name('couples');
        Route::get('/shopping', [WorkspaceController::class, 'shopping'])->name('shopping');
        Route::get('/budget', [WorkspaceController::class, 'budget'])->name('budget');
        Route::get('/spiritual', [WorkspaceController::class, 'spiritual'])->name('spiritual');
        Route::patch('/spiritual/{prayer}', [WorkspaceController::class, 'updatePrayer'])->name('spiritual.update');
        Route::delete('/spiritual/{prayer}', [WorkspaceController::class, 'destroyPrayer'])->name('spiritual.destroy');
    });
});
