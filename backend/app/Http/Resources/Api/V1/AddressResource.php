<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AddressResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'full_name' => $this->full_name,
            'mobile_number' => $this->mobile_number,
            'house_flat' => $this->house_flat,
            'street' => $this->street,
            'area' => $this->area,
            'city' => $this->city,
            'state' => $this->state,
            'pin_code' => $this->pin_code,
            'country' => $this->country,
            'landmark' => $this->landmark,
            'is_default' => (bool) $this->is_default,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
