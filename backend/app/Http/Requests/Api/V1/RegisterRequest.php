<?php

namespace App\Http\Requests\Api\V1;

use App\Models\User;
use App\Support\IdentifierNormalizer;
use Closure;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class RegisterRequest extends FormRequest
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
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                function (string $attribute, mixed $value, Closure $fail): void {
                    $exists = User::query()
                        ->where('email', (string) $value)
                        ->where('is_active', '!=', false)
                        ->exists();
                    if ($exists) {
                        $fail('An account with this email already exists. Please sign in.');
                    }
                },
            ],
            'mobile_number' => [
                'required',
                'string',
                'regex:/^\+91[6-9]\d{9}$/',
                function (string $attribute, mixed $value, Closure $fail): void {
                    $exists = User::query()
                        ->where('mobile_number', (string) $value)
                        ->where('is_active', '!=', false)
                        ->exists();
                    if ($exists) {
                        $fail('An account with this mobile number already exists. Please sign in.');
                    }
                },
            ],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ];
    }

    public function messages(): array
    {
        return [
            'mobile_number.required' => 'Please enter your 10-digit Indian mobile number.',
            'mobile_number.regex' => 'Please enter a valid 10-digit Indian mobile number.',
            'mobile_number.unique' => 'An account with this mobile number already exists. Please sign in.',
            'email.unique' => 'An account with this email already exists. Please sign in.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        $firstError = $validator->errors()->first() ?: 'Please check your registration details.';

        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => $firstError,
            'errors' => $validator->errors(),
        ], 422));
    }
}
