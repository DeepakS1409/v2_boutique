<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\VisitorAnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VisitorAnalyticsController extends Controller
{
    public function __construct(private readonly VisitorAnalyticsService $analytics)
    {
    }

    public function track(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'visitor_id' => ['required', 'string', 'min:8', 'max:64', 'regex:/^[A-Za-z0-9\-_]+$/'],
            'path' => ['required', 'string', 'max:250'],
            'page_title' => ['nullable', 'string', 'max:180'],
            'referrer' => ['nullable', 'string', 'max:500'],
            'utm_source' => ['nullable', 'string', 'max:80'],
            'utm_medium' => ['nullable', 'string', 'max:80'],
            'utm_campaign' => ['nullable', 'string', 'max:120'],
            'is_product_page' => ['nullable', 'boolean'],
            'product_slug' => ['nullable', 'string', 'max:160'],
            'product_name' => ['nullable', 'string', 'max:180'],
        ]);

        $result = $this->analytics->recordPageView($request, $validated);

        return response()->json($result);
    }

    public function heartbeat(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'visitor_id' => ['required', 'string', 'min:8', 'max:64', 'regex:/^[A-Za-z0-9\-_]+$/'],
            'path' => ['nullable', 'string', 'max:250'],
        ]);

        $result = $this->analytics->recordHeartbeat($request, $validated);

        return response()->json($result);
    }

    public function dashboard(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $report = $this->analytics->buildDashboardReport(
            $validated['start_date'] ?? null,
            $validated['end_date'] ?? null
        );

        return response()->json($report);
    }
}
