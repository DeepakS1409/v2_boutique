<?php

namespace App\Services;

use App\Models\VisitorDaily;
use App\Models\VisitorPageView;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\PersonalAccessToken;

class VisitorAnalyticsService
{
    public const IST_TZ = 'Asia/Kolkata';

    private const BOT_PATTERN = '/bot|crawl|spider|slurp|headless|lighthouse|pagespeed|curl|wget|python-requests|postman|insomnia|uptimerobot|pingdom|facebookexternalhit|whatsapp|telegrambot|discordbot|applebot|bingpreview|googlebot|yandex|baiduspider|semrush|ahrefs|datadog|statuscake|gtmetrix/i';

    public function nowIst(): Carbon
    {
        return Carbon::now(self::IST_TZ);
    }

    public function isBotOrExcluded(Request $request, string $path = ''): bool
    {
        $ua = (string) $request->userAgent();
        if ($ua === '' || preg_match(self::BOT_PATTERN, $ua) === 1) {
            return true;
        }

        $cleanPath = '/' . ltrim(strtolower(trim($path)), '/');
        if (
            str_starts_with($cleanPath, '/admin') ||
            str_starts_with($cleanPath, '/dev-admin') ||
            str_starts_with($cleanPath, '/dev-test')
        ) {
            return true;
        }

        // Exclude authenticated admin / super_admin browsing if Bearer token is present
        $bearer = $request->bearerToken();
        if ($bearer) {
            try {
                $token = PersonalAccessToken::findToken($bearer);
                $user = $token?->tokenable;
                if ($user && in_array($user->role ?? '', ['super_admin', 'admin'], true)) {
                    return true;
                }
            } catch (\Throwable) {
                // Ignore invalid token during public tracking
            }
        }

        return false;
    }

    public function sanitizePath(string $rawPath): string
    {
        $path = trim(parse_url($rawPath, PHP_URL_PATH) ?: '/');
        if ($path === '') {
            $path = '/';
        }
        $path = '/' . ltrim($path, '/');
        if (strlen($path) > 1 && str_ends_with($path, '/')) {
            $path = rtrim($path, '/');
        }
        return substr($path, 0, 200);
    }

    public function classifyDevice(string $userAgent): string
    {
        $ua = strtolower($userAgent);
        if (
            str_contains($ua, 'ipad') ||
            str_contains($ua, 'tablet') ||
            str_contains($ua, 'playbook') ||
            str_contains($ua, 'silk') ||
            (str_contains($ua, 'android') && ! str_contains($ua, 'mobile'))
        ) {
            return 'tablet';
        }

        if (
            str_contains($ua, 'mobi') ||
            str_contains($ua, 'android') ||
            str_contains($ua, 'iphone') ||
            str_contains($ua, 'ipod') ||
            str_contains($ua, 'blackberry') ||
            str_contains($ua, 'opera mini')
        ) {
            return 'mobile';
        }

        return 'desktop';
    }

    public function classifySource(?string $utmSource, ?string $referrer): array
    {
        $utm = strtolower(trim((string) $utmSource));
        $refHost = strtolower((string) (parse_url((string) $referrer, PHP_URL_HOST) ?: ''));

        if (str_contains($utm, 'instagram') || $utm === 'ig' || str_contains($refHost, 'instagram.com')) {
            return ['source_category' => 'instagram', 'referrer_host' => $refHost ?: null];
        }

        if (str_contains($utm, 'google') || str_contains($refHost, 'google.')) {
            return ['source_category' => 'google', 'referrer_host' => $refHost ?: null];
        }

        $isInternalRef = $refHost === '' ||
            str_contains($refHost, 'v2-boutique.vercel.app') ||
            str_contains($refHost, 'localhost') ||
            str_contains($refHost, '127.0.0.1');

        if ($utm === '' && $isInternalRef) {
            return ['source_category' => 'direct', 'referrer_host' => null];
        }

        return ['source_category' => 'other', 'referrer_host' => $refHost ?: null];
    }

    public function extractApproxLocation(Request $request): array
    {
        $country = $request->header('X-Vercel-IP-Country')
            ?? $request->header('CF-IPCountry')
            ?? $request->header('X-Country-Code');
        $city = $request->header('X-Vercel-IP-City')
            ?? $request->header('X-City');

        $cleanCountry = is_string($country) ? strtoupper(trim($country)) : '';
        if ($cleanCountry === '' || $cleanCountry === 'XX' || $cleanCountry === 'T1') {
            $cleanCountry = null;
        }

        $cleanCity = is_string($city) ? trim(urldecode($city)) : '';
        if ($cleanCity === '') {
            $cleanCity = null;
        }

        return [
            'country' => $cleanCountry ? substr($cleanCountry, 0, 64) : null,
            'city' => $cleanCity ? substr($cleanCity, 0, 80) : null,
        ];
    }

    public function recordPageView(Request $request, array $payload): array
    {
        $path = $this->sanitizePath((string) ($payload['path'] ?? '/'));
        if ($this->isBotOrExcluded($request, $path)) {
            return ['tracked' => false, 'reason' => 'excluded'];
        }

        $visitorId = trim((string) $payload['visitor_id']);
        $nowIst = $this->nowIst();
        $nowUtc = $nowIst->copy()->utc();
        $dateIst = $nowIst->format('Y-m-d');
        $monthIst = $nowIst->format('Y-m');

        $device = $this->classifyDevice((string) $request->userAgent());
        $sourceInfo = $this->classifySource(
            $payload['utm_source'] ?? null,
            $payload['referrer'] ?? null
        );
        $location = $this->extractApproxLocation($request);

        // Deduplicate rapid accidental double-fires (same visitor, same path within 5 seconds)
        $recentSamePage = VisitorPageView::query()
            ->where('visitor_id', $visitorId)
            ->where('date_ist', $dateIst)
            ->where('path', $path)
            ->where('viewed_at', '>=', $nowUtc->copy()->subSeconds(5))
            ->first();

        $daily = VisitorDaily::query()
            ->where('date_ist', $dateIst)
            ->where('visitor_id', $visitorId)
            ->first();

        if (! $daily) {
            try {
                $daily = VisitorDaily::create([
                    'visitor_id' => $visitorId,
                    'date_ist' => $dateIst,
                    'month_ist' => $monthIst,
                    'first_seen_at' => $nowUtc,
                    'last_seen_at' => $nowUtc,
                    'source_category' => $sourceInfo['source_category'],
                    'utm_source' => $this->cleanNullable($payload['utm_source'] ?? null, 80),
                    'utm_medium' => $this->cleanNullable($payload['utm_medium'] ?? null, 80),
                    'utm_campaign' => $this->cleanNullable($payload['utm_campaign'] ?? null, 120),
                    'referrer_host' => $sourceInfo['referrer_host'],
                    'device_category' => $device,
                    'country' => $location['country'],
                    'city' => $location['city'],
                    'page_views_count' => $recentSamePage ? 0 : 1,
                ]);
            } catch (\Throwable) {
                $daily = VisitorDaily::query()
                    ->where('date_ist', $dateIst)
                    ->where('visitor_id', $visitorId)
                    ->first();
            }
        } elseif (! $recentSamePage) {
            $daily->update([
                'last_seen_at' => $nowUtc,
                'page_views_count' => ((int) $daily->page_views_count) + 1,
            ]);
        } else {
            $daily->update(['last_seen_at' => $nowUtc]);
        }

        if ($recentSamePage) {
            return ['tracked' => true, 'deduplicated' => true];
        }

        $isProduct = (bool) ($payload['is_product_page'] ?? false);
        $productSlug = $isProduct ? $this->cleanNullable($payload['product_slug'] ?? null, 160) : null;
        $productName = $isProduct ? $this->cleanNullable($payload['product_name'] ?? null, 180) : null;

        VisitorPageView::create([
            'visitor_id' => $visitorId,
            'date_ist' => $dateIst,
            'month_ist' => $monthIst,
            'viewed_at' => $nowUtc,
            'path' => $path,
            'page_title' => $this->cleanNullable($payload['page_title'] ?? null, 180),
            'is_product_page' => $isProduct,
            'product_slug' => $productSlug,
            'product_name' => $productName,
            'source_category' => $daily?->source_category ?? $sourceInfo['source_category'],
            'device_category' => $daily?->device_category ?? $device,
        ]);

        return ['tracked' => true, 'deduplicated' => false];
    }

    public function recordHeartbeat(Request $request, array $payload): array
    {
        $path = $this->sanitizePath((string) ($payload['path'] ?? '/'));
        if ($this->isBotOrExcluded($request, $path)) {
            return ['active' => false];
        }

        $visitorId = trim((string) $payload['visitor_id']);
        $nowIst = $this->nowIst();
        $nowUtc = $nowIst->copy()->utc();
        $dateIst = $nowIst->format('Y-m-d');

        $daily = VisitorDaily::query()
            ->where('date_ist', $dateIst)
            ->where('visitor_id', $visitorId)
            ->first();

        if ($daily) {
            $daily->update(['last_seen_at' => $nowUtc]);
        }

        return ['active' => true];
    }

    public function buildDashboardReport(?string $startDate = null, ?string $endDate = null): array
    {
        $nowIst = $this->nowIst();
        $todayKey = $nowIst->format('Y-m-d');
        $yesterdayKey = $nowIst->copy()->subDay()->format('Y-m-d');
        $weekStartKey = $nowIst->copy()->startOfWeek(Carbon::MONDAY)->format('Y-m-d');
        $monthStartKey = $nowIst->copy()->startOfMonth()->format('Y-m-d');

        $rangeEnd = $this->parseDateOrDefault($endDate, $nowIst->copy())->format('Y-m-d');
        $rangeStart = $this->parseDateOrDefault($startDate, $nowIst->copy()->subDays(29))->format('Y-m-d');
        if ($rangeStart > $rangeEnd) {
            [$rangeStart, $rangeEnd] = [$rangeEnd, $rangeStart];
        }

        $allDaily = VisitorDaily::query()->get();
        $allViews = VisitorPageView::query()->get();

        $totalUniqueVisitors = $allDaily->pluck('visitor_id')->unique()->count();
        $todayUniqueVisitors = $allDaily->where('date_ist', $todayKey)->pluck('visitor_id')->unique()->count();
        $yesterdayVisitors = $allDaily->where('date_ist', $yesterdayKey)->pluck('visitor_id')->unique()->count();

        $thisWeekVisitors = $allDaily
            ->filter(fn ($d) => $d->date_ist >= $weekStartKey && $d->date_ist <= $todayKey)
            ->pluck('visitor_id')
            ->unique()
            ->count();

        $thisMonthVisitors = $allDaily
            ->filter(fn ($d) => $d->date_ist >= $monthStartKey && $d->date_ist <= $todayKey)
            ->pluck('visitor_id')
            ->unique()
            ->count();

        $totalPageViews = $allViews->count();

        $onlineCutoffUtc = Carbon::now('UTC')->subMinutes(2);
        $onlineVisitors = $allDaily
            ->filter(fn ($d) => $d->last_seen_at && $d->last_seen_at->greaterThanOrEqualTo($onlineCutoffUtc))
            ->pluck('visitor_id')
            ->unique()
            ->count();

        $avgPagesPerVisitor = $totalUniqueVisitors > 0
            ? round($totalPageViews / $totalUniqueVisitors, 2)
            : 0.0;

        // 7-day series
        $daily7 = $this->buildDailySeries($allDaily, $allViews, $nowIst->copy()->subDays(6), $nowIst->copy());
        // 30-day series
        $daily30 = $this->buildDailySeries($allDaily, $allViews, $nowIst->copy()->subDays(29), $nowIst->copy());
        // Selected date-range series (capped at 90 days for chart readability)
        $rStartCarbon = Carbon::createFromFormat('Y-m-d', $rangeStart, self::IST_TZ);
        $rEndCarbon = Carbon::createFromFormat('Y-m-d', $rangeEnd, self::IST_TZ);
        if ($rStartCarbon->diffInDays($rEndCarbon) > 90) {
            $rStartCarbon = $rEndCarbon->copy()->subDays(90);
            $rangeStart = $rStartCarbon->format('Y-m-d');
        }
        $dateRangeSeries = $this->buildDailySeries($allDaily, $allViews, $rStartCarbon, $rEndCarbon);

        // 12-month series
        $monthly12 = [];
        for ($i = 11; $i >= 0; $i--) {
            $mCarbon = $nowIst->copy()->startOfMonth()->subMonths($i);
            $mKey = $mCarbon->format('Y-m');
            $mVisitors = $allDaily->where('month_ist', $mKey)->pluck('visitor_id')->unique()->count();
            $mViews = $allViews->where('month_ist', $mKey)->count();
            $monthly12[] = [
                'month' => $mKey,
                'label' => $mCarbon->format('M Y'),
                'visitors' => $mVisitors,
                'pageViews' => $mViews,
            ];
        }

        // Filtered collections for breakdowns
        $rangeDaily = $allDaily->filter(fn ($d) => $d->date_ist >= $rangeStart && $d->date_ist <= $rangeEnd);
        $rangeViews = $allViews->filter(fn ($v) => $v->date_ist >= $rangeStart && $v->date_ist <= $rangeEnd);

        $topPages = $rangeViews
            ->groupBy('path')
            ->map(function ($group, $path) {
                $first = $group->first();
                return [
                    'path' => (string) $path,
                    'title' => $first?->page_title ?: (string) $path,
                    'views' => $group->count(),
                    'uniqueVisitors' => $group->pluck('visitor_id')->unique()->count(),
                ];
            })
            ->sortByDesc('views')
            ->take(10)
            ->values();

        $topProducts = $rangeViews
            ->filter(fn ($v) => (bool) $v->is_product_page && ! empty($v->product_slug))
            ->groupBy('product_slug')
            ->map(function ($group, $slug) {
                $first = $group->first();
                return [
                    'slug' => (string) $slug,
                    'name' => $first?->product_name ?: (string) $slug,
                    'views' => $group->count(),
                    'uniqueVisitors' => $group->pluck('visitor_id')->unique()->count(),
                ];
            })
            ->sortByDesc('views')
            ->take(10)
            ->values();

        $sourceCounts = [
            'direct' => 0,
            'instagram' => 0,
            'google' => 0,
            'other' => 0,
        ];
        foreach ($rangeDaily as $d) {
            $cat = $d->source_category ?: 'direct';
            if (! array_key_exists($cat, $sourceCounts)) {
                $cat = 'other';
            }
            $sourceCounts[$cat]++;
        }
        $trafficSources = [
            ['key' => 'direct', 'label' => 'Direct', 'visitors' => $sourceCounts['direct']],
            ['key' => 'instagram', 'label' => 'Instagram', 'visitors' => $sourceCounts['instagram']],
            ['key' => 'google', 'label' => 'Google', 'visitors' => $sourceCounts['google']],
            ['key' => 'other', 'label' => 'Other Referrals', 'visitors' => $sourceCounts['other']],
        ];

        $deviceCounts = ['mobile' => 0, 'desktop' => 0, 'tablet' => 0];
        foreach ($rangeDaily as $d) {
            $dev = $d->device_category ?: 'desktop';
            if (! array_key_exists($dev, $deviceCounts)) {
                $dev = 'desktop';
            }
            $deviceCounts[$dev]++;
        }
        $deviceCategories = [
            ['key' => 'mobile', 'label' => 'Mobile', 'visitors' => $deviceCounts['mobile']],
            ['key' => 'desktop', 'label' => 'Desktop', 'visitors' => $deviceCounts['desktop']],
            ['key' => 'tablet', 'label' => 'Tablet', 'visitors' => $deviceCounts['tablet']],
        ];

        $locations = $rangeDaily
            ->filter(fn ($d) => ! empty($d->country) || ! empty($d->city))
            ->groupBy(fn ($d) => ($d->country ?: 'Unknown') . '|' . ($d->city ?: ''))
            ->map(function ($group) {
                $first = $group->first();
                return [
                    'country' => $first?->country ?: 'Unknown',
                    'city' => $first?->city ?: null,
                    'visitors' => $group->pluck('visitor_id')->unique()->count(),
                ];
            })
            ->sortByDesc('visitors')
            ->take(10)
            ->values();

        return [
            'timezone' => self::IST_TZ,
            'generatedAtIst' => $nowIst->toIso8601String(),
            'dateRange' => [
                'startDate' => $rangeStart,
                'endDate' => $rangeEnd,
            ],
            'summary' => [
                'totalUniqueVisitors' => $totalUniqueVisitors,
                'todayUniqueVisitors' => $todayUniqueVisitors,
                'yesterdayVisitors' => $yesterdayVisitors,
                'thisWeekVisitors' => $thisWeekVisitors,
                'thisMonthVisitors' => $thisMonthVisitors,
                'totalPageViews' => $totalPageViews,
                'onlineVisitors' => $onlineVisitors,
                'avgPagesPerVisitor' => $avgPagesPerVisitor,
            ],
            'charts' => [
                'daily7' => $daily7,
                'daily30' => $daily30,
                'monthly12' => $monthly12,
                'dateRangeSeries' => $dateRangeSeries,
            ],
            'breakdowns' => [
                'topPages' => $topPages,
                'topProducts' => $topProducts,
                'trafficSources' => $trafficSources,
                'deviceCategories' => $deviceCategories,
                'locations' => $locations,
            ],
        ];
    }

    private function buildDailySeries($allDaily, $allViews, Carbon $start, Carbon $end): array
    {
        $dailyGrouped = $allDaily->groupBy('date_ist');
        $viewsGrouped = $allViews->groupBy('date_ist');
        $series = [];
        $cursor = $start->copy()->startOfDay();
        $endDay = $end->copy()->startOfDay();

        while ($cursor->lessThanOrEqualTo($endDay)) {
            $key = $cursor->format('Y-m-d');
            $dGroup = $dailyGrouped->get($key);
            $vGroup = $viewsGrouped->get($key);
            $series[] = [
                'date' => $key,
                'label' => $cursor->format('d M'),
                'visitors' => $dGroup ? $dGroup->pluck('visitor_id')->unique()->count() : 0,
                'pageViews' => $vGroup ? $vGroup->count() : 0,
            ];
            $cursor->addDay();
        }

        return $series;
    }

    private function parseDateOrDefault(?string $raw, Carbon $fallback): Carbon
    {
        if (! $raw) {
            return $fallback;
        }
        try {
            return Carbon::createFromFormat('Y-m-d', trim($raw), self::IST_TZ);
        } catch (\Throwable) {
            return $fallback;
        }
    }

    private function cleanNullable(mixed $value, int $maxLen): ?string
    {
        if (! is_string($value)) {
            return null;
        }
        $trimmed = trim($value);
        return $trimmed === '' ? null : substr($trimmed, 0, $maxLen);
    }
}
