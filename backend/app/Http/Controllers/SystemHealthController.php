<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class SystemHealthController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request): JsonResponse|Response
    {
        $checks = [
            'database' => $this->check(function (): string {
                DB::select('select 1');

                return DB::connection()->getDriverName().' connection responding';
            }),
            'cache' => $this->check(function (): string {
                $key = 'health-check:'.Str::uuid();
                Cache::put($key, 'ok', 10);
                $passed = Cache::get($key) === 'ok';
                Cache::forget($key);
                if (! $passed) {
                    throw new \RuntimeException('Cache read-back did not match.');
                }

                return 'Read and write responding';
            }),
            'storage' => $this->check(function (): string {
                $disk = Storage::disk();
                $path = 'health-check/'.Str::uuid().'.tmp';
                $disk->put($path, 'ok');
                $passed = $disk->get($path) === 'ok';
                $disk->delete($path);
                if (! $passed) {
                    throw new \RuntimeException('Storage read-back did not match.');
                }

                return 'Read and write responding';
            }),
        ];
        $healthy = collect($checks)->every(fn (array $check): bool => $check['status'] === 'ok');
        $report = [
            'status' => $healthy ? 'healthy' : 'degraded',
            'checked_at' => now()->toIso8601String(),
            'application' => config('app.name'),
            'laravel' => app()->version(),
            'checks' => $checks,
            'configuration' => [
                'cache_store' => config('cache.default'),
                'queue_connection' => config('queue.default'),
                'filesystem_disk' => config('filesystems.default'),
            ],
        ];

        if ($request->expectsJson() || $request->query('format') === 'json') {
            return response()->json($report, $healthy ? 200 : 503);
        }

        return response()->view('health', $report, $healthy ? 200 : 503);
    }

    private function check(callable $callback): array
    {
        try {
            return ['status' => 'ok', 'detail' => $callback()];
        } catch (\Throwable $exception) {
            report($exception);

            return ['status' => 'error', 'detail' => 'Check failed. Review application logs.'];
        }
    }
}
