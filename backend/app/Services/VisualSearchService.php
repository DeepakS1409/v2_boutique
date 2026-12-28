<?php

namespace App\Services;

use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class VisualSearchService
{
    private const CACHE_TTL_SECONDS = 604800; // 7 days
    private const MIN_THRESHOLD_PERCENT = 42;

    /**
     * Compare a raw query image binary against the SECOND image of every product.
     *
     * @return array{matches: array<int, array<string, mixed>>, comparedCount: int, thresholdPercent: int}
     */
    public function searchByBinary(string $queryBinary, int $limit = 10): array
    {
        if (! function_exists('imagecreatefromstring')) {
            throw new \RuntimeException('PHP GD extension is required for visual product search.');
        }

        $queryFeatures = $this->extractFeaturesFromBinary($queryBinary);
        if ($queryFeatures === null) {
            throw new \InvalidArgumentException('Could not decode the uploaded query image. Please use JPG, PNG, or WebP.');
        }

        $products = Product::query()
            ->with(['category', 'images', 'variants'])
            ->get();

        $matches = [];
        $comparedCount = 0;

        foreach ($products as $product) {
            $secondImageUrl = $this->resolveSecondImageUrl($product);
            if ($secondImageUrl === null) {
                continue;
            }

            $productFeatures = $this->getCachedProductFeatures((string) $product->id, $secondImageUrl);
            if ($productFeatures === null) {
                continue;
            }

            $comparedCount++;
            $similarityPercent = $this->computeSimilarityPercent($queryFeatures, $productFeatures);

            if ($similarityPercent < self::MIN_THRESHOLD_PERCENT) {
                continue;
            }

            $activeVariants = $product->variants
                ->filter(fn (ProductVariant $v) => (bool) $v->is_available)
                ->values();

            $sizeStocks = $activeVariants->map(fn (ProductVariant $v) => [
                'size' => (string) $v->size,
                'stock' => max(0, (int) $v->stock_quantity),
            ])->values()->all();

            $totalStock = count($sizeStocks) > 0
                ? array_sum(array_column($sizeStocks, 'stock'))
                : max(0, (int) $product->stock_quantity);

            $availabilityStatus = $totalStock <= 0
                ? 'Out of Stock'
                : ($totalStock <= 3 ? 'Low Stock' : 'In Stock');

            $matches[] = [
                'id' => (string) $product->id,
                'name' => (string) $product->name,
                'slug' => (string) $product->slug,
                'category' => (string) ($product->category?->name ?? 'Catalogue'),
                'sellingPrice' => (float) $product->selling_price,
                'stock' => $totalStock,
                'status' => $product->status === 'draft' ? 'draft' : 'active',
                'availabilityStatus' => $availabilityStatus,
                'secondImage' => $secondImageUrl,
                'similarityPercent' => $similarityPercent,
                'sizeStocks' => $sizeStocks,
            ];
        }

        usort($matches, fn (array $a, array $b) => $b['similarityPercent'] <=> $a['similarityPercent']);

        return [
            'matches' => array_slice($matches, 0, max(1, $limit)),
            'comparedCount' => $comparedCount,
            'thresholdPercent' => self::MIN_THRESHOLD_PERCENT,
        ];
    }

    private function resolveSecondImageUrl(Product $product): ?string
    {
        $ordered = $product->images->sortBy('image_position')->values();
        $second = $ordered->firstWhere('image_position', 2) ?? $ordered->get(1);
        $url = trim((string) ($second?->image_url ?? ''));

        return $url !== '' ? $url : null;
    }

    /**
     * @return array{hsv: array<int, float>, dhashes: array<int, string>, moments: array<int, float>}|null
     */
    private function getCachedProductFeatures(string $productId, string $imageUrl): ?array
    {
        $cacheKey = 'visual_feature_v1_'.$productId.'_'.sha1($imageUrl);

        $cached = Cache::get($cacheKey);
        if (is_array($cached) && isset($cached['hsv'], $cached['dhashes'], $cached['moments'])) {
            return $cached;
        }

        $binary = $this->loadImageBinary($imageUrl);
        if ($binary === null) {
            return null;
        }

        $features = $this->extractFeaturesFromBinary($binary);
        if ($features !== null) {
            Cache::put($cacheKey, $features, self::CACHE_TTL_SECONDS);
        }

        return $features;
    }

    private function loadImageBinary(string $imageUrl): ?string
    {
        if (str_starts_with($imageUrl, 'data:image/')) {
            $commaPos = strpos($imageUrl, ',');
            if ($commaPos === false) {
                return null;
            }
            $decoded = base64_decode(substr($imageUrl, $commaPos + 1), true);
            return $decoded !== false ? $decoded : null;
        }

        if (str_starts_with($imageUrl, 'http://') || str_starts_with($imageUrl, 'https://')) {
            try {
                $response = Http::timeout(10)->get($imageUrl);
                if ($response->successful()) {
                    return $response->body();
                }
            } catch (\Throwable) {
                return null;
            }
        }

        return null;
    }

    /**
     * @return array{hsv: array<int, float>, dhashes: array<int, string>, moments: array<int, float>}|null
     */
    private function extractFeaturesFromBinary(string $binary): ?array
    {
        $src = @imagecreatefromstring($binary);
        if (! $src) {
            return null;
        }

        try {
            $srcW = imagesx($src);
            $srcH = imagesy($src);
            if ($srcW <= 0 || $srcH <= 0) {
                return null;
            }

            // Resize to compact 64x64 working canvas for fast, memory-safe processing
            $size = 64;
            $canvas = imagecreatetruecolor($size, $size);
            imagealphablending($canvas, true);
            $white = imagecolorallocate($canvas, 255, 255, 255);
            imagefill($canvas, 0, 0, $white);
            imagecopyresampled($canvas, $src, 0, 0, 0, 0, $size, $size, $srcW, $srcH);

            $hsv = $this->computeHsvHistogram($canvas, $size);
            $moments = $this->computeCenterMoments($canvas, $size);
            $dhashes = [
                $this->computeDHash($canvas),
                $this->computeDHashRotated($canvas, 90),
                $this->computeDHashRotated($canvas, 180),
                $this->computeDHashRotated($canvas, 270),
            ];

            imagedestroy($canvas);

            return [
                'hsv' => $hsv,
                'dhashes' => $dhashes,
                'moments' => $moments,
            ];
        } finally {
            imagedestroy($src);
        }
    }

    /**
     * 12 Hue x 3 Saturation x 3 Value = 108-bin weighted HSV histogram (center-weighted).
     *
     * @return array<int, float>
     */
    private function computeHsvHistogram(\GdImage $img, int $size): array
    {
        $bins = array_fill(0, 108, 0.0);
        $centerMin = (int) ($size * 0.2);
        $centerMax = (int) ($size * 0.8);

        for ($y = 0; $y < $size; $y++) {
            for ($x = 0; $x < $size; $x++) {
                $rgb = imagecolorat($img, $x, $y);
                $r = (($rgb >> 16) & 0xFF) / 255.0;
                $g = (($rgb >> 8) & 0xFF) / 255.0;
                $b = ($rgb & 0xFF) / 255.0;

                [$h, $s, $v] = $this->rgbToHsv($r, $g, $b);

                $hBin = min(11, (int) floor($h * 12));
                $sBin = min(2, (int) floor($s * 3));
                $vBin = min(2, (int) floor($v * 3));

                $isCenter = ($x >= $centerMin && $x < $centerMax && $y >= $centerMin && $y < $centerMax);
                $weight = $isCenter ? 2.0 : 0.75;

                $idx = ($hBin * 9) + ($sBin * 3) + $vBin;
                $bins[$idx] += $weight;
            }
        }

        return $this->normalizeVector($bins);
    }

    /**
     * @return array<int, float>
     */
    private function computeCenterMoments(\GdImage $img, int $size): array
    {
        $start = (int) ($size * 0.25);
        $end = (int) ($size * 0.75);
        $count = 0;
        $sumR = 0.0;
        $sumG = 0.0;
        $sumB = 0.0;

        for ($y = $start; $y < $end; $y++) {
            for ($x = $start; $x < $end; $x++) {
                $rgb = imagecolorat($img, $x, $y);
                $sumR += (($rgb >> 16) & 0xFF) / 255.0;
                $sumG += (($rgb >> 8) & 0xFF) / 255.0;
                $sumB += ($rgb & 0xFF) / 255.0;
                $count++;
            }
        }

        $count = max(1, $count);
        return $this->normalizeVector([$sumR / $count, $sumG / $count, $sumB / $count]);
    }

    private function computeDHashRotated(\GdImage $img, int $angle): string
    {
        $rotated = imagerotate($img, $angle, 0);
        if (! $rotated) {
            return str_repeat('0', 64);
        }
        try {
            return $this->computeDHash($rotated);
        } finally {
            imagedestroy($rotated);
        }
    }

    /**
     * 64-bit difference hash (9x8 grayscale grid).
     */
    private function computeDHash(\GdImage $img): string
    {
        $w = 9;
        $h = 8;
        $small = imagecreatetruecolor($w, $h);
        imagecopyresampled($small, $img, 0, 0, 0, 0, $w, $h, imagesx($img), imagesy($img));

        $bits = '';
        for ($y = 0; $y < $h; $y++) {
            for ($x = 0; $x < $w - 1; $x++) {
                $l1 = $this->luminance(imagecolorat($small, $x, $y));
                $l2 = $this->luminance(imagecolorat($small, $x + 1, $y));
                $bits .= ($l1 > $l2) ? '1' : '0';
            }
        }

        imagedestroy($small);
        return $bits;
    }

    private function luminance(int $rgb): float
    {
        $r = ($rgb >> 16) & 0xFF;
        $g = ($rgb >> 8) & 0xFF;
        $b = $rgb & 0xFF;
        return (0.299 * $r) + (0.587 * $g) + (0.114 * $b);
    }

    /**
     * @return array{0: float, 1: float, 2: float}
     */
    private function rgbToHsv(float $r, float $g, float $b): array
    {
        $max = max($r, $g, $b);
        $min = min($r, $g, $b);
        $delta = $max - $min;

        $h = 0.0;
        if ($delta > 0.00001) {
            if ($max === $r) {
                $h = fmod((($g - $b) / $delta), 6.0);
                if ($h < 0) {
                    $h += 6.0;
                }
            } elseif ($max === $g) {
                $h = (($b - $r) / $delta) + 2.0;
            } else {
                $h = (($r - $g) / $delta) + 4.0;
            }
            $h /= 6.0;
        }

        $s = $max > 0.00001 ? ($delta / $max) : 0.0;
        $v = $max;

        return [$h, $s, $v];
    }

    /**
     * @param array<int, float> $vec
     * @return array<int, float>
     */
    private function normalizeVector(array $vec): array
    {
        $sumSq = 0.0;
        foreach ($vec as $v) {
            $sumSq += $v * $v;
        }
        $norm = sqrt($sumSq);
        if ($norm <= 0.00001) {
            return $vec;
        }
        return array_map(fn (float $v) => $v / $norm, $vec);
    }

    /**
     * @param array<int, float> $a
     * @param array<int, float> $b
     */
    private function cosineSimilarity(array $a, array $b): float
    {
        $dot = 0.0;
        $len = min(count($a), count($b));
        for ($i = 0; $i < $len; $i++) {
            $dot += $a[$i] * $b[$i];
        }
        return max(0.0, min(1.0, $dot));
    }

    /**
     * @param array{hsv: array<int, float>, dhashes: array<int, string>, moments: array<int, float>} $query
     * @param array{hsv: array<int, float>, dhashes: array<int, string>, moments: array<int, float>} $target
     */
    private function computeSimilarityPercent(array $query, array $target): int
    {
        $hsvSim = $this->cosineSimilarity($query['hsv'], $target['hsv']);
        $momentSim = $this->cosineSimilarity($query['moments'], $target['moments']);

        $queryHash = $query['dhashes'][0];
        $bestHashSim = 0.0;
        foreach ($target['dhashes'] as $candidateHash) {
            $sameBits = 0;
            for ($i = 0; $i < 64; $i++) {
                if ($queryHash[$i] === $candidateHash[$i]) {
                    $sameBits++;
                }
            }
            $bestHashSim = max($bestHashSim, $sameBits / 64.0);
        }

        $combined = (0.60 * $hsvSim) + (0.25 * $bestHashSim) + (0.15 * $momentSim);
        return (int) round(max(0.0, min(100.0, $combined * 100.0)));
    }
}
