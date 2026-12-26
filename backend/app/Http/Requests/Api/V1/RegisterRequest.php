<?php

namespace App\Http\Requests\Api\V1;

use App\Support\IdentifierNormalizer;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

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
                Rule::unique('mongodb.users', 'email'),
            ],
            'mobile_number' => [
                'required',
                'string',
                'regex:/^\+91[6-9]\d{9}$/',
                Rule::unique('mongodb.users', 'mobile_number'),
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
