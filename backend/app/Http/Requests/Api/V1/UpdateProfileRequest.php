<?php

namespace App\Http\Requests\Api\V1;

use App\Models\User;
use App\Support\IdentifierNormalizer;
use Closure;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'email' => IdentifierNormalizer::normalizeEmail((string) $this->input('email', '')),
            'mobile_number' => $this->filled('mobile_number')
                ? IdentifierNormalizer::normalizeMobile((string) $this->input('mobile_number'))
                : null,
        ]);
    }

    public function rules(): array
    {
        $userId = $this->user()?->id;

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                function (string $attribute, mixed $value, Closure $fail) use ($userId): void {
                    $exists = User::query()
                        ->where('email', (string) $value)
                        ->where('is_active', '!=', false)
                        ->when($userId, fn ($q) => $q->where('_id', '!=', $userId))
                        ->exists();
                    if ($exists) {
                        $fail('An active account with this email already exists.');
                    }
                },
            ],
            'mobile_number' => [
                'nullable',
                'string',
                'max:20',
                function (string $attribute, mixed $value, Closure $fail) use ($userId): void {
                    if ($value === null || $value === '') {
                        return;
                    }
                    $exists = User::query()
                        ->where('mobile_number', (string) $value)
                        ->where('is_active', '!=', false)
                        ->when($userId, fn ($q) => $q->where('_id', '!=', $userId))
                        ->exists();
                    if ($exists) {
                        $fail('An active account with this mobile number already exists.');
                    }
                },
            ],
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Please check your profile details.',
            'errors' => $validator->errors(),
        ], 422));
    }
}
