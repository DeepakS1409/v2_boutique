<?php

namespace Tests\Feature\Api\V1;

use App\Models\User;
use App\Models\VisitorDaily;
use App\Models\VisitorPageView;
use App\Services\VisitorAnalyticsService;
use Illuminate\Http\Request;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class VisitorAnalyticsTest extends TestCase
{
    public function test_bot_and_admin_paths_are_excluded(): void
    {
        $service = new VisitorAnalyticsService();

        $botReq = Request::create('/api/v1/analytics/track', 'POST', [], [], [], [
            'HTTP_USER_AGENT' => 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        ]);
        $this->assertTrue($service->isBotOrExcluded($botReq, '/'));

        $curlReq = Request::create('/api/v1/analytics/track', 'POST', [], [], [], [
            'HTTP_USER_AGENT' => 'curl/8.4.0',
        ]);
        $this->assertTrue($service->isBotOrExcluded($curlReq, '/'));

        $browserReq = Request::create('/api/v1/analytics/track', 'POST', [], [], [], [
            'HTTP_USER_AGENT' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
        ]);
        $this->assertTrue($service->isBotOrExcluded($browserReq, '/admin/analytics'));
        $this->assertTrue($service->isBotOrExcluded($browserReq, '/dev-admin'));
        $this->assertFalse($service->isBotOrExcluded($browserReq, '/product/banarasi-silk-saree'));
    }

    public function test_device_and_source_classification(): void
    {
        $service = new VisitorAnalyticsService();

        $this->assertSame('mobile', $service->classifyDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148'));
        $this->assertSame('tablet', $service->classifyDevice('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15'));
        $this->assertSame('desktop', $service->classifyDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0'));

        $ig = $service->classifySource('instagram', '');
        $this->assertSame('instagram', $ig['source_category']);

        $igRef = $service->classifySource(null, 'https://l.instagram.com/?u=https%3A%2F%2Fv2-boutique.vercel.app');
        $this->assertSame('instagram', $igRef['source_category']);

        $google = $service->classifySource(null, 'https://www.google.co.in/');
        $this->assertSame('google', $google['source_category']);

        $direct = $service->classifySource(null, '');
        $this->assertSame('direct', $direct['source_category']);

        $other = $service->classifySource(null, 'https://pinterest.com/pin/123');
        $this->assertSame('other', $other['source_category']);
    }

    public function test_location_headers_and_path_sanitization(): void
    {
        $service = new VisitorAnalyticsService();

        $this->assertSame('/product/silk-saree', $service->sanitizePath('/product/silk-saree/?utm_source=instagram'));
        $this->assertSame('/', $service->sanitizePath('/'));

        $noGeoReq = Request::create('/api/v1/analytics/track', 'POST');
        $this->assertSame(['country' => null, 'city' => null], $service->extractApproxLocation($noGeoReq));

        $geoReq = Request::create('/api/v1/analytics/track', 'POST', [], [], [], [
            'HTTP_X_VERCEL_IP_COUNTRY' => 'in',
            'HTTP_X_VERCEL_IP_CITY' => 'Coimbatore',
        ]);
        $this->assertSame(['country' => 'IN', 'city' => 'Coimbatore'], $service->extractApproxLocation($geoReq));
    }

    public function test_admin_visitor_analytics_requires_authentication(): void
    {
        $response = $this->getJson('/api/v1/admin/visitor-analytics');
        $response->assertStatus(401);
    }

    public function test_track_validates_visitor_id(): void
    {
        $response = $this->postJson('/api/v1/analytics/track', [
            'visitor_id' => 'bad',
            'path' => '/',
        ]);
        $response->assertStatus(422);
    }

    public function test_end_to_end_mongodb_tracking_dedupe_heartbeat_and_admin_auth(): void
    {
        $testVisitorId = 'test-vis-' . uniqid();
        $adminEmail = 'test-analytics-admin-' . uniqid() . '@v2boutique.test';
        $custEmail = 'test-analytics-cust-' . uniqid() . '@v2boutique.test';

        $admin = new User([
            'name' => 'Analytics Admin',
            'email' => $adminEmail,
        ]);
        $admin->role = 'super_admin';
        $admin->is_active = true;

        $customer = new User([
            'name' => 'Regular Customer',
            'email' => $custEmail,
        ]);
        $customer->role = 'customer';

        try {
            // 1. Track home page with Instagram UTM on mobile UA
            $r1 = $this->withHeaders([
                'User-Agent' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148',
            ])->postJson('/api/v1/analytics/track', [
                'visitor_id' => $testVisitorId,
                'path' => '/',
                'page_title' => 'V2 BOUTIQUE',
                'utm_source' => 'instagram',
            ]);
            $r1->assertStatus(200)->assertJson(['tracked' => true, 'deduplicated' => false]);

            // 2. Track product detail page for same visitor (different path)
            $r2 = $this->withHeaders([
                'User-Agent' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148',
            ])->postJson('/api/v1/analytics/track', [
                'visitor_id' => $testVisitorId,
                'path' => '/product/banarasi-silk-saree',
                'page_title' => 'Banarasi Silk Saree',
                'is_product_page' => true,
                'product_slug' => 'banarasi-silk-saree',
                'product_name' => 'Banarasi Silk Saree',
            ]);
            $r2->assertStatus(200)->assertJson(['tracked' => true, 'deduplicated' => false]);

            // 3. Heartbeat updates online status
            $hb = $this->withHeaders([
                'User-Agent' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148',
            ])->postJson('/api/v1/analytics/heartbeat', [
                'visitor_id' => $testVisitorId,
                'path' => '/product/banarasi-silk-saree',
            ]);
            $hb->assertStatus(200)->assertJson(['active' => true]);

            // Verify only 1 daily unique visitor row created for this visitor today
            $dailyCount = VisitorDaily::query()->where('visitor_id', $testVisitorId)->count();
            $this->assertSame(1, $dailyCount);

            $viewsCount = VisitorPageView::query()->where('visitor_id', $testVisitorId)->count();
            $this->assertSame(2, $viewsCount);

            // 4. Customer role is forbidden from admin analytics dashboard
            Sanctum::actingAs($customer);
            $custRes = $this->getJson('/api/v1/admin/visitor-analytics');
            $custRes->assertStatus(403);

            // 5. Super Admin gets real aggregated report
            Sanctum::actingAs($admin);
            $adminRes = $this->getJson('/api/v1/admin/visitor-analytics');
            $adminRes->assertStatus(200);
            $data = $adminRes->json();
            $this->assertSame('Asia/Kolkata', $data['timezone']);
            $this->assertGreaterThanOrEqual(1, $data['summary']['todayUniqueVisitors']);
            $this->assertGreaterThanOrEqual(1, $data['summary']['onlineVisitors']);
            $this->assertGreaterThanOrEqual(2, $data['summary']['totalPageViews']);
        } finally {
            VisitorDaily::query()->where('visitor_id', $testVisitorId)->delete();
            VisitorPageView::query()->where('visitor_id', $testVisitorId)->delete();
        }
    }
}
